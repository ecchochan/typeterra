# TypeTerra

**Type-safe Infrastructure as Code** using TypeScript Proxies and AsyncLocalStorage.

TypeTerra is a modern Infrastructure as Code framework that eliminates boilerplate and manual scope passing while maintaining full type safety. It combines two powerful JavaScript features to create an intuitive developer experience:

1. **AsyncLocalStorage** - Implicit scope management (no more passing `this` or `scope` everywhere)
2. **Proxy** - Infinite typed chaining without runtime overhead

## Why TypeTerra?

### Traditional CDK/Pulumi Approach
```typescript
// Must pass scope everywhere 😫
const bucket = new s3.Bucket(this, 'MyBucket', { /* ... */ });
const vpc = new ec2.Vpc(this, 'MyVpc', { /* ... */ });

// References require explicit methods
const subnet = new ec2.Subnet(this, 'Subnet', {
  vpcId: vpc.vpcId  // Must know the exact property name
});
```

### TypeTerra Approach
```typescript
// No scope passing! ✨
const bucket = new aws.s3.Bucket('my-bucket', { /* ... */ });
const vpc = new aws.ec2.Vpc('my-vpc', { /* ... */ });

// References work naturally via Proxy
const subnet = new aws.ec2.Subnet('subnet', {
  vpc_id: vpc.id  // Any property, fully typed, returns Terraform reference
});
```

## Core Concepts

### 1. Invisible Scope (AsyncLocalStorage)

Resources automatically register to the currently active stack without explicit scope passing:

```typescript
const app = new App();

app.stack('my-stack', () => {
  // Everything here is automatically part of 'my-stack'
  new aws.s3.Bucket('bucket', { bucket: 'my-bucket' });
  new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });
});
```

### 2. Infinite Proxy Chaining

Access any Terraform output attribute without defining them manually:

```typescript
const vpc = new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });

// All of these work via Proxy, returning Terraform interpolation strings:
vpc.id                      // ${aws_vpc.vpc.id}
vpc.cidr_block              // ${aws_vpc.vpc.cidr_block}
vpc.main_route_table_id     // ${aws_vpc.vpc.main_route_table_id}
vpc.any_future_attribute    // ${aws_vpc.vpc.any_future_attribute}
```

TypeScript still knows the types for autocomplete, but at runtime, it's a generic Proxy trap.

### 3. Composability

Build reusable infrastructure components as plain functions:

```typescript
function createDatabase(vpcId: any) {
  const sg = new aws.ec2.SecurityGroup('db-sg', {
    vpc_id: vpcId,
    ingress: [{ protocol: 'tcp', from_port: 5432, to_port: 5432 }]
  });

  return new aws.rds.DbInstance('db', {
    engine: 'postgres',
    instance_class: 'db.t3.micro',
    vpc_security_group_ids: [sg.id]
  });
}

app.stack('prod', () => {
  const vpc = new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });
  const db = createDatabase(vpc.id);  // Just works!
});
```

## Quick Start

### Installation

```bash
npm install
npm run build
```

### Your First Stack

Create a file `my-infra.ts`:

```typescript
import { App } from '@typeterra/core';
import { aws } from '@typeterra/aws';

const app = new App();

app.stack('production', () => {
  // Create an S3 bucket
  const bucket = new aws.s3.Bucket('assets', {
    bucket: 'my-app-assets',
    tags: { Environment: 'Production' }
  });

  // Enable versioning (using bucket.id reference)
  new aws.s3.BucketVersioning('assets-versioning', {
    bucket: bucket.id,
    versioning_configuration: { status: 'Enabled' }
  });
});

// Generate Terraform JSON
app.synth();
```

Run it:

```bash
npx tsx my-infra.ts
```

This generates `./output/production.tf.json`:

```json
{
  "resource": {
    "aws_s3_bucket": {
      "assets": {
        "bucket": "my-app-assets",
        "tags": { "Environment": "Production" }
      }
    },
    "aws_s3_bucket_versioning": {
      "assets-versioning": {
        "bucket": "${aws_s3_bucket.assets.id}",
        "versioning_configuration": { "status": "Enabled" }
      }
    }
  }
}
```

Apply with Terraform:

```bash
cd output
terraform init
terraform plan
terraform apply
```

## Examples

### Simple S3 Bucket

```typescript
import { App } from '@typeterra/core';
import { aws } from '@typeterra/aws';

const app = new App();

app.stack('simple', () => {
  new aws.s3.Bucket('my-bucket', {
    bucket: 'my-unique-bucket-name'
  });
});

app.synth();
```

### VPC with Subnets

```typescript
app.stack('network', () => {
  const vpc = new aws.ec2.Vpc('main', {
    cidr_block: '10.0.0.0/16',
    enable_dns_hostnames: true
  });

  const subnet = new aws.ec2.Subnet('public', {
    vpc_id: vpc.id,  // Proxy reference!
    cidr_block: '10.0.1.0/24',
    availability_zone: 'us-east-1a'
  });
});
```

### Full Application Stack

See [`examples/main.ts`](./examples/main.ts) for a complete example with:
- VPC and Subnets
- S3 Bucket with Versioning
- RDS Database with Security Groups
- ECS Cluster and Service
- Reusable component functions

### Reusable Components

See [`examples/composition.ts`](./examples/composition.ts) for patterns on building reusable infrastructure components.

## How It Works

### The Magic Behind the Scenes

#### 1. AsyncLocalStorage Context

```typescript
// core/context.ts
import { AsyncLocalStorage } from 'node:async_hooks';

export const scopeContext = new AsyncLocalStorage<Stack>();

export function getCurrentStack(): Stack {
  const stack = scopeContext.getStore();
  if (!stack) throw new Error('No active stack');
  return stack;
}
```

When you call `app.stack(name, fn)`, it runs your function inside `scopeContext.run(stack, fn)`. Any resource created during that function can access the current stack via `getCurrentStack()`.

#### 2. Proxy-Based References

```typescript
// core/resource.ts
export class Resource {
  constructor(type: string, id: string, config: any) {
    this.type = type;
    this.id = id;
    this.config = config;

    getCurrentStack().add(this);

    // Return a Proxy instead of 'this'
    return new Proxy(this, {
      get(target, prop) {
        if (prop in target) return target[prop];

        // Unknown properties become Terraform references
        return new TerraformReference(target.type, target.id, prop);
      }
    });
  }
}
```

When you access `vpc.main_route_table_id`, the Proxy trap intercepts it and returns `${aws_vpc.vpc.main_route_table_id}`.

#### 3. Type Definitions (Auto-Generated Pattern)

```typescript
// providers/aws/ec2.ts
export class Vpc extends Resource {
  // TypeScript-only declarations (don't exist at runtime)
  declare readonly id: string;
  declare readonly cidr_block: string;
  declare readonly main_route_table_id: string;

  constructor(id: string, config: VpcConfig) {
    super('aws_vpc', id, config);
  }
}
```

The `declare` keyword tells TypeScript these properties exist (for autocomplete), but they're not actually defined. The Proxy handles them at runtime.

## Architecture

```
typeterra/
├── src/
│   ├── core/
│   │   ├── app.ts           # App container
│   │   ├── stack.ts         # Stack management
│   │   ├── resource.ts      # Base Resource + Proxy
│   │   └── context.ts       # AsyncLocalStorage
│   ├── providers/
│   │   └── aws/
│   │       ├── s3.ts        # S3 resources
│   │       ├── ec2.ts       # EC2 resources
│   │       ├── rds.ts       # RDS resources
│   │       └── ecs.ts       # ECS resources
│   └── synth/
│       └── synthesizer.ts   # Terraform JSON generator
├── examples/
│   ├── simple.ts           # Basic examples
│   ├── main.ts             # Full-stack app
│   └── composition.ts      # Reusable components
└── tests/
    └── core.test.ts        # Unit tests
```

## Testing

```bash
npm test
```

Tests cover:
- AsyncLocalStorage context management
- Proxy-based reference generation
- Terraform JSON synthesis
- Resource composition patterns
- Error handling

## Roadmap

### Short Term
- [ ] Generate AWS provider from Terraform schemas
- [ ] Add more AWS resources
- [ ] Support provider configuration
- [ ] Add Terraform variables and outputs
- [ ] State management helpers

### Long Term
- [ ] Multi-provider support (GCP, Azure)
- [ ] Terraform Cloud integration
- [ ] Import existing infrastructure
- [ ] Visual dependency graph
- [ ] Remote state support
- [ ] Testing utilities for infrastructure code

## Design Principles

1. **Zero Boilerplate**: No manual scope passing, no explicit construct trees
2. **Type Safety**: Full TypeScript support with IDE autocomplete
3. **Terraform Native**: Generates standard Terraform JSON (use any Terraform tooling)
4. **Composability**: Build reusable components as plain functions
5. **Progressive Disclosure**: Simple things are simple, complex things are possible

## Comparison

| Feature | TypeTerra | CDK/Pulumi | Terraform HCL |
|---------|-----------|------------|---------------|
| Type Safety | ✅ Full | ✅ Full | ❌ Limited |
| Scope Passing | ✅ Implicit | ❌ Explicit | N/A |
| Property References | ✅ Proxy-based | ⚠️ Method-based | ✅ Native |
| Composability | ✅ Functions | ⚠️ Classes | ⚠️ Modules |
| IDE Support | ✅ Excellent | ✅ Excellent | ⚠️ Good |
| Learning Curve | ✅ Low | ⚠️ Medium | ⚠️ Medium |
| Terraform Compatible | ✅ 100% | ❌ No | ✅ Native |

## Contributing

This is a proof-of-concept framework. Contributions are welcome!

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Submit a pull request

## License

MIT

## Acknowledgments

Inspired by:
- AWS CDK's construct pattern
- Pulumi's resource model
- Terraform's declarative approach
- CDKTF's TypeScript bindings

Built with modern JavaScript features:
- AsyncLocalStorage (Node.js 16+)
- Proxy (ES6)
- TypeScript 5.0+

---

**TypeTerra** - Infrastructure as Code, reimagined. 🚀
