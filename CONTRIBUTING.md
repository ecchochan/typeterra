# Contributing to TypeTerra

Thank you for your interest in contributing to TypeTerra! This document provides guidelines and information for contributors.

## Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- npm or yarn
- TypeScript knowledge
- Familiarity with Terraform concepts

### Setup Development Environment

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/typeterra.git
   cd typeterra
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the project**
   ```bash
   npm run build
   ```

4. **Run tests**
   ```bash
   npm test
   ```

5. **Try the examples**
   ```bash
   npm run example
   ```

## Project Structure

```
typeterra/
├── src/
│   ├── core/          # Core framework (App, Stack, Resource, Context)
│   ├── providers/     # Provider implementations (AWS, GCP, etc.)
│   └── synth/         # Terraform JSON synthesis
├── examples/          # Example usage
├── tests/            # Test suite
└── docs/             # Documentation
```

## Development Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feature/your-feature-name
```

### 2. Make Changes

- Write code following the existing patterns
- Add tests for new functionality
- Update documentation as needed

### 3. Run Tests

```bash
npm test
```

### 4. Build and Verify

```bash
npm run build
npm run example  # Test with examples
```

### 5. Commit Changes

We use conventional commits:

```bash
git commit -m "feat: add new AWS Lambda resource"
git commit -m "fix: correct VPC reference handling"
git commit -m "docs: update README with new examples"
```

Commit types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Adding or updating tests
- `refactor`: Code refactoring
- `chore`: Maintenance tasks

### 6. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a pull request on GitHub.

## Adding New AWS Resources

### Step 1: Define the Resource

Create or update a file in `src/providers/aws/`:

```typescript
// src/providers/aws/lambda.ts
import { Resource } from '../../core/resource';

export interface FunctionConfig {
  function_name?: string;
  runtime: string;
  handler: string;
  role: string | any;
  code: {
    s3_bucket?: string;
    s3_key?: string;
    zip_file?: string;
  };
  environment?: {
    variables?: Record<string, string>;
  };
  timeout?: number;
  memory_size?: number;
  [key: string]: any;
}

export class Function extends Resource {
  // Output attributes
  declare readonly arn: string;
  declare readonly function_name: string;
  declare readonly invoke_arn: string;
  declare readonly qualified_arn: string;
  declare readonly version: string;

  constructor(id: string, config: FunctionConfig) {
    super('aws_lambda_function', id, config);
  }
}
```

### Step 2: Export from Provider

Add to `src/providers/aws/index.ts`:

```typescript
export * from './lambda';
import * as lambda from './lambda';

export const aws = {
  // ... existing
  lambda
};
```

### Step 3: Add Tests

```typescript
// tests/aws/lambda.test.ts
import { App } from '../../src/core/app';
import { aws } from '../../src/providers/aws';

describe('AWS Lambda', () => {
  test('should create Lambda function', () => {
    const app = new App();

    app.stack('test', () => {
      const fn = new aws.lambda.Function('my-function', {
        runtime: 'nodejs18.x',
        handler: 'index.handler',
        role: 'arn:aws:iam::123456789012:role/lambda-role',
        code: { zip_file: 'code.zip' }
      });

      expect(fn.arn.toString()).toBe('${aws_lambda_function.my-function.arn}');
    });
  });
});
```

### Step 4: Add Example

Create an example in `examples/`:

```typescript
// examples/lambda.ts
import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';

const app = new App();

app.stack('lambda-example', () => {
  new aws.lambda.Function('hello-world', {
    runtime: 'nodejs18.x',
    handler: 'index.handler',
    role: 'arn:aws:iam::123456789012:role/lambda-role',
    code: { zip_file: 'exports.handler = async () => "Hello!"' }
  });
});

app.synth();
```

## Where to Find Resource Schemas

To ensure accuracy when adding resources:

1. **Terraform Registry**: https://registry.terraform.io/providers/hashicorp/aws/latest/docs
2. **Terraform JSON Schemas**: Run `terraform providers schema -json`
3. **AWS Documentation**: Official AWS resource documentation

## Code Style Guidelines

### TypeScript

- Use TypeScript strict mode
- Prefer interfaces over types for configs
- Use `declare readonly` for resource outputs
- Always type function parameters and returns

### Naming Conventions

- **Classes**: PascalCase (e.g., `SecurityGroup`)
- **Interfaces**: PascalCase with suffix (e.g., `BucketConfig`)
- **Functions**: camelCase (e.g., `getCurrentStack`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_REGION`)

### File Organization

- One resource per file (e.g., `s3.ts` for S3 resources)
- Group related resources (e.g., all EC2 resources in `ec2.ts`)
- Export everything through `index.ts`

## Testing Guidelines

### Unit Tests

Test individual components in isolation:

```typescript
describe('Resource', () => {
  test('should create Terraform references', () => {
    // Test implementation
  });
});
```

### Integration Tests

Test how components work together:

```typescript
describe('Stack synthesis', () => {
  test('should generate valid Terraform JSON', () => {
    // Test implementation
  });
});
```

### Test Coverage

Aim for:
- Core framework: 90%+ coverage
- Providers: 80%+ coverage
- Examples: Should all run without errors

## Documentation Guidelines

### Code Comments

```typescript
/**
 * Creates a new VPC with the specified configuration.
 *
 * @param id - Unique identifier for this resource
 * @param config - VPC configuration options
 * @returns A VPC resource with typed output attributes
 *
 * @example
 * ```typescript
 * const vpc = new aws.ec2.Vpc('main', {
 *   cidr_block: '10.0.0.0/16'
 * });
 * ```
 */
export class Vpc extends Resource {
  // ...
}
```

### README Updates

When adding significant features:
- Update the main README.md
- Add examples to examples/
- Update ARCHITECTURE.md if changing core concepts

## Performance Considerations

When contributing, keep in mind:

1. **Memory**: Avoid storing unnecessary data in resources
2. **CPU**: Minimize work in hot paths (Proxy traps, config processing)
3. **Scalability**: Test with large numbers of resources (100+)

## Security Considerations

1. **No Secrets in Code**: Never commit credentials or secrets
2. **Input Validation**: Validate user inputs where appropriate
3. **Dependency Security**: Keep dependencies up to date

## Release Process

(For maintainers)

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Create git tag: `git tag -a v0.2.0 -m "Release 0.2.0"`
4. Push tag: `git push origin v0.2.0`
5. Publish to npm: `npm publish`

## Getting Help

- **Issues**: Open an issue on GitHub
- **Discussions**: Use GitHub Discussions for questions
- **Discord**: Join our Discord server (link in README)

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in documentation

## Code of Conduct

Be respectful and constructive in all interactions. We follow the [Contributor Covenant](https://www.contributor-covenant.org/).

## Future Contribution Areas

Looking for something to work on?

### High Priority
- [ ] Auto-generate AWS provider from Terraform schemas
- [ ] Add GCP provider
- [ ] Add Azure provider
- [ ] Implement Variables and Outputs
- [ ] Add testing utilities

### Medium Priority
- [ ] Import existing infrastructure
- [ ] State management helpers
- [ ] Terraform Cloud integration
- [ ] Visual dependency graph
- [ ] Documentation improvements

### Low Priority
- [ ] Performance optimizations
- [ ] Additional examples
- [ ] VSCode extension
- [ ] CLI tool enhancements

## Questions?

Feel free to:
- Open an issue
- Start a discussion
- Reach out to maintainers

Thank you for contributing to TypeTerra! 🚀
