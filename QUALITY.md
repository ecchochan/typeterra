# Code Quality Guide

This document explains the code quality tools and processes used in TypeTerra.

## Tools

### Package Manager

You can use either **npm** or **pnpm** (recommended for faster installs):

**Using npm:**
```bash
npm install
npm run build
npm test
```

**Using pnpm** (faster, more efficient):
```bash
# Install pnpm globally
npm install -g pnpm

# Use pnpm instead of npm
pnpm install
pnpm run build
pnpm test
```

Benefits of pnpm:
- Faster installation (symlinks instead of copying)
- Saves disk space (shared node_modules)
- Stricter dependency resolution
- Compatible with npm scripts

### TypeScript

Strict type checking is enabled in `tsconfig.json`:

```bash
npm run typecheck       # Check types without building
npm run build           # Compile TypeScript to dist/
npm run dev             # Watch mode for development
```

### ESLint

Linting rules are defined in `.eslintrc.json`:

```bash
npm run lint            # Check for linting errors
npm run lint:fix        # Auto-fix linting issues
```

Key rules:
- TypeScript recommended rules
- Consistent code style
- No unused variables (with `_` prefix exception)
- Console.log allowed (for framework output)

### Prettier

Code formatting is handled by Prettier (`.prettierrc.json`):

```bash
npm run format          # Format all code
npm run format:check    # Verify formatting (CI)
```

Formatting rules:
- Single quotes
- 2 space indentation
- 100 character line width
- Semicolons required
- No trailing commas

### Testing

Jest is used for unit and integration tests:

```bash
npm test                # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Generate coverage report
```

Coverage targets:
- Core framework: >90%
- Providers: >80%
- Overall: >85%

### EditorConfig

`.editorconfig` ensures consistent editor settings across IDEs:
- UTF-8 encoding
- LF line endings
- 2 space indentation
- Trim trailing whitespace

## Quality Scripts

### Full Quality Check

Run all quality checks before committing:

```bash
npm run quality
```

This runs:
1. Type checking (`tsc --noEmit`)
2. Linting (`eslint`)
3. Format checking (`prettier`)
4. Tests (`jest`)

### Pre-publish

Before publishing to npm, this runs automatically:

```bash
npm run prepublishOnly
```

This runs:
1. Clean build artifacts
2. Full quality check
3. Build for distribution

## Continuous Integration

GitHub Actions runs on every push/PR (`.github/workflows/ci.yml`):

### Quality Job
- Tests on Node.js 18.x and 20.x
- Type checking
- Linting
- Format verification
- Test coverage (uploaded to Codecov)
- Build verification

### Examples Job
- Runs all example files
- Verifies Terraform JSON generation
- Ensures examples stay up-to-date

## IDE Setup

### VS Code

Recommended extensions:
- ESLint (`dbaeumer.vscode-eslint`)
- Prettier (`esbenp.prettier-vscode`)
- EditorConfig (`editorconfig.editorconfig`)

Settings (`.vscode/settings.json`):
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

### IntelliJ IDEA / WebStorm

1. Enable ESLint: Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint
2. Enable Prettier: Settings → Languages & Frameworks → JavaScript → Prettier
3. Enable format on save: Settings → Tools → Actions on Save

## Code Review Checklist

Before submitting a PR:

- [ ] `npm run quality` passes
- [ ] All tests pass with good coverage
- [ ] Code is properly formatted
- [ ] No TypeScript errors
- [ ] Examples still work
- [ ] Documentation updated (if needed)
- [ ] Commit messages follow convention

## Commit Message Convention

We use Conventional Commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting, no code change
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance

Examples:
```
feat(aws): add Lambda function resource
fix(proxy): handle symbol properties correctly
docs(readme): add installation instructions
test(core): add AsyncLocalStorage tests
```

## Performance Considerations

### Build Performance

- Use `npm run dev` for watch mode during development
- Production builds are optimized for size
- Source maps included for debugging

### Test Performance

- Tests run in parallel by default
- Use `--runInBand` for debugging
- Coverage adds ~30% overhead

### Runtime Performance

The framework is designed for minimal overhead:
- Proxy traps are JIT-optimized
- AsyncLocalStorage is native V8
- No runtime type checking
- Lazy resource evaluation

## Security

### Dependency Scanning

Run security audits regularly:

```bash
npm audit                 # Check for vulnerabilities
npm audit fix             # Auto-fix if possible
```

### Type Safety

TypeScript strict mode prevents common security issues:
- No implicit any
- Strict null checks
- No unused variables

### Code Review

All PRs require:
- Review from maintainer
- Passing CI checks
- No security warnings

## Release Process

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Run `npm run quality`
4. Commit changes
5. Create git tag: `git tag -a v0.2.0 -m "Release 0.2.0"`
6. Push with tags: `git push origin main --tags`
7. Publish to npm: `npm publish`

## Troubleshooting

### Type Errors After Pull

```bash
npm run clean
npm install
npm run build
```

### Linting Errors

```bash
npm run lint:fix  # Auto-fix what's possible
# Then manually fix remaining issues
```

### Test Failures

```bash
npm run test:watch  # Debug specific tests
npm run clean && npm test  # Clean rebuild
```

### Format Conflicts

```bash
npm run format  # Let Prettier fix it
```

## Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [ESLint Rules](https://eslint.org/docs/rules/)
- [Prettier Options](https://prettier.io/docs/en/options.html)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

Questions? Open an issue or discussion on GitHub.
