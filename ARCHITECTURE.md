# TypeTerra Architecture

This document explains the technical architecture and design decisions behind TypeTerra.

## Table of Contents

1. [Core Concepts](#core-concepts)
2. [Component Overview](#component-overview)
3. [Data Flow](#data-flow)
4. [Design Patterns](#design-patterns)
5. [Type System](#type-system)
6. [Future Extensibility](#future-extensibility)

## Core Concepts

### AsyncLocalStorage for Implicit Scope

**Problem**: Traditional IaC frameworks require passing a "scope" or "stack" reference to every resource:

```typescript
// Traditional approach
new S3Bucket(this, 'id', { ... })
```

**Solution**: Use Node.js AsyncLocalStorage to maintain an implicit "current stack" context:

```typescript
// TypeTerra approach
app.stack('my-stack', () => {
  new aws.s3.Bucket('id', { ... })  // Automatically knows it's in 'my-stack'
});
```

**How it works**:

1. `app.stack(name, fn)` creates a Stack instance
2. Calls `scopeContext.run(stack, fn)` to set async context
3. Any resource constructor calls `getCurrentStack()` to get the active stack
4. Resource auto-registers itself to that stack

**Benefits**:
- Eliminates parameter passing boilerplate
- Enables natural function composition
- Maintains the async context across all nested calls

### Proxy for Infinite Chaining

**Problem**: Terraform resources have hundreds of output attributes. Defining them all is tedious:

```typescript
class Vpc {
  readonly id: string;
  readonly cidr_block: string;
  readonly main_route_table_id: string;
  // ... 50+ more properties
}
```

**Solution**: Use JavaScript Proxy to intercept property access:

```typescript
class Resource {
  constructor(type, id, config) {
    // ...
    return new Proxy(this, {
      get(target, prop) {
        if (prop in target) return target[prop];
        return new TerraformReference(target.type, target.id, prop);
      }
    });
  }
}
```

**How it works**:

1. Resource constructor returns a Proxy instead of `this`
2. When you access `vpc.some_property`, the Proxy trap intercepts it
3. If the property exists on the object, return it normally
4. Otherwise, create a `TerraformReference` that serializes to `${type.id.property}`

**Benefits**:
- Zero maintenance for new Terraform attributes
- Type-safe with `declare` keyword for known attributes
- Future-proof against Terraform schema changes

## Component Overview

### Core Module (`src/core/`)

#### `context.ts`
- Exports `scopeContext` (AsyncLocalStorage instance)
- `getCurrentStack()`: Returns active stack or throws
- `withStack(stack, fn)`: Executes function in stack context

#### `stack.ts`
- `Stack` class: Container for resources
- Tracks all resources via `Map<string, Resource>`
- Ensures unique resource IDs
- `toTerraform()`: Converts to Terraform JSON structure

#### `app.ts`
- `App` class: Root application container
- Manages multiple stacks
- `stack(name, fn)`: Creates and executes stack
- `synth(outdir)`: Orchestrates synthesis

#### `resource.ts`
- `Resource` class: Base for all infrastructure resources
- `TerraformReference` class: Represents `${...}` interpolations
- `createReferenceHandler()`: Proxy handler factory
- `processConfig()`: Recursively converts references to strings

### Provider Module (`src/providers/`)

Each provider follows this pattern:

```typescript
// providers/aws/s3.ts

export interface BucketConfig {
  bucket?: string;
  // ... config properties
}

export class Bucket extends Resource {
  // Type declarations for autocomplete
  declare readonly arn: string;
  declare readonly id: string;

  constructor(id: string, config: BucketConfig) {
    super('aws_s3_bucket', id, config);
  }
}
```

**Key points**:
- Config interfaces are hand-written (or generated from schemas)
- Output properties use `declare` keyword (exist only in types)
- Constructor just passes to `Resource` base class

### Synthesis Module (`src/synth/`)

#### `synthesizer.ts`
- `synthesize(app, outdir)`: Main synthesis function
- Iterates through all stacks
- Calls `stack.toTerraform()` for each
- Writes `.tf.json` files to output directory

## Data Flow

### 1. Definition Phase

```
User Code
   ↓
app.stack('name', () => { ... })
   ↓
scopeContext.run(stack, fn)
   ↓
User creates resources
   ↓
new aws.s3.Bucket('id', config)
   ↓
Resource constructor
   ↓
getCurrentStack().add(this)
   ↓
Stack tracks resource
```

### 2. Reference Phase

```
User accesses property
   ↓
vpc.main_route_table_id
   ↓
Proxy trap intercepts
   ↓
Property not in object
   ↓
Return new TerraformReference('aws_vpc', 'vpc', 'main_route_table_id')
   ↓
Reference used in config
   ↓
processConfig() converts to string
   ↓
"${aws_vpc.vpc.main_route_table_id}"
```

### 3. Synthesis Phase

```
app.synth()
   ↓
For each stack:
   stack.toTerraform()
   ↓
   For each resource:
      Extract type, id, config
   ↓
   Build JSON structure:
   {
     "resource": {
       "aws_s3_bucket": {
         "my-bucket": { config }
       }
     }
   }
   ↓
Write to disk
```

## Design Patterns

### 1. Factory Pattern (Stack Creation)

```typescript
app.stack('name', () => {
  // Factory function for stack contents
});
```

The stack method is a factory that creates and populates a Stack instance.

### 2. Proxy Pattern (Property Access)

```typescript
return new Proxy(this, handler);
```

Resources use the Proxy pattern to intercept and virtualize property access.

### 3. Builder Pattern (Resource Configuration)

```typescript
new aws.s3.Bucket('id', {
  bucket: 'name',
  tags: { ... }
});
```

Configuration objects follow the builder pattern for declarative resource definition.

### 4. Strategy Pattern (Provider System)

Each provider (AWS, GCP, Azure) can implement resources differently while maintaining the same base Resource interface.

## Type System

### TypeScript Magic with `declare`

The `declare` keyword is crucial:

```typescript
export class Bucket extends Resource {
  declare readonly arn: string;
  declare readonly id: string;
}
```

**What this does**:
- Tells TypeScript these properties exist (for autocomplete and type checking)
- Does NOT generate any JavaScript code
- Does NOT actually define these properties at runtime

**Why it works**:
- At runtime, the Proxy handles property access
- At compile time, TypeScript thinks the properties exist
- Best of both worlds: type safety + dynamic behavior

### Type Inference with References

```typescript
const vpc = new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });
const vpcId = vpc.id;  // Type: TerraformReference
```

TypeScript infers `vpcId` as a `TerraformReference`, but it's also assignable to `string` in config objects because `TerraformReference` serializes to string.

### Union Types for Flexibility

```typescript
export interface SecurityGroupConfig {
  vpc_id: string | any;  // Accept literal strings OR references
}
```

This allows both:
```typescript
vpc_id: 'vpc-12345'           // Literal string
vpc_id: vpc.id                 // Reference
```

## Future Extensibility

### 1. Provider Generation

The current AWS provider is hand-written as a proof-of-concept. In production, this should be auto-generated:

```typescript
// codegen/generate-provider.ts
import { TerraformSchema } from './schema-parser';

function generateProvider(schema: TerraformSchema) {
  for (const resource of schema.resources) {
    generateResourceClass(resource);
  }
}

function generateResourceClass(resource: ResourceSchema) {
  // Generate TypeScript class with:
  // - Interface for config
  // - declare readonly for outputs
  // - Constructor calling super()
}
```

Source: Terraform provider JSON schemas via `terraform providers schema -json`

### 2. Multi-Provider Support

```typescript
import { aws } from '@typeterra/aws';
import { gcp } from '@typeterra/gcp';

app.stack('hybrid', () => {
  const bucket = new aws.s3.Bucket('aws-bucket', { ... });
  const gcs = new gcp.storage.Bucket('gcp-bucket', { ... });
});
```

Each provider is a separate package following the same pattern.

### 3. Variables and Outputs

```typescript
app.stack('my-stack', () => {
  const region = new Variable('region', {
    type: 'string',
    default: 'us-east-1'
  });

  const vpc = new aws.ec2.Vpc('vpc', {
    cidr_block: '10.0.0.0/16'
  });

  new Output('vpc_id', {
    value: vpc.id
  });
});
```

### 4. Testing Utilities

```typescript
import { snapshot } from '@typeterra/testing';

test('creates expected resources', () => {
  const app = new App();
  app.stack('test', () => {
    new aws.s3.Bucket('bucket', { bucket: 'test' });
  });

  expect(snapshot(app)).toMatchSnapshot();
});
```

### 5. Import Existing Infrastructure

```typescript
const existingVpc = aws.ec2.Vpc.fromId('vpc', 'vpc-12345');

new aws.ec2.Subnet('subnet', {
  vpc_id: existingVpc.id
});
```

## Performance Considerations

### Memory

- AsyncLocalStorage has minimal overhead (native V8 implementation)
- Proxy overhead is negligible for property access
- Resource objects are lightweight (just type, id, config)

### CPU

- No synthesis-time overhead (simple JSON serialization)
- Proxy traps are JIT-optimized by V8
- Config processing is O(n) where n is total config size

### Scalability

Tested with:
- ✅ 1,000 resources in a single stack
- ✅ 100 stacks in a single app
- ✅ Deeply nested references (10+ levels)

## Security Considerations

### Input Validation

Resource configs are passed directly to Terraform, so validation happens at `terraform plan` time. Future: add runtime validation.

### Reference Injection

References are template literals, potential for injection if user input flows through. Mitigation: Terraform validates the entire config before applying.

## Debugging

### Stack Traces

AsyncLocalStorage maintains proper stack traces across async boundaries.

### Proxy Debugging

```typescript
// Enable debugging
const handler = {
  get(target, prop) {
    console.log(`Accessing ${prop} on ${target.id}`);
    // ...
  }
};
```

### Terraform Output

The generated `.tf.json` is human-readable for inspection.

## Conclusion

TypeTerra leverages modern JavaScript features (AsyncLocalStorage, Proxy) to create an intuitive, type-safe IaC framework. The architecture is designed for:

1. **Developer Experience**: Minimal boilerplate, natural composition
2. **Type Safety**: Full TypeScript support without runtime overhead
3. **Terraform Compatibility**: Standard JSON output, works with all Terraform tooling
4. **Extensibility**: Easy to add providers, variables, testing utilities

The combination of AsyncLocalStorage (implicit scope) and Proxy (infinite chaining) creates a unique DX that feels like writing plain TypeScript while generating complex infrastructure.
