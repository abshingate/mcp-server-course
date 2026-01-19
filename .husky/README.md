# Git Hooks Configuration

This project uses [Husky](https://typicode.github.io/husky/) to manage Git hooks and ensure code quality.

## Hooks Overview

### commit-msg
**When**: Before commit message is finalized

**What it does**:
- Validates commit messages using [commitlint](https://commitlint.js.org/)
- Enforces [Conventional Commits](https://www.conventionalcommits.org/) standard
- Ensures commit messages follow the format: `type(scope): subject`

**Example valid commits**:
```
feat(module-02): add hello world server example
fix(examples): correct file path validation
docs(readme): update getting started guide
```

### pre-commit
**When**: Before commit is created

**What it does**:
- Runs TypeScript type checking (`npm run typecheck`)
- Builds the project to ensure it compiles (`npm run build`)
- Prevents commits with type errors or build failures

**Note**: This ensures all committed code is type-safe and compiles correctly.

### pre-push
**When**: Before code is pushed to remote

**What it does**:
- Runs TypeScript type checking
- Builds the project
- Runs tests (if available)
- Prevents pushing broken code

**Note**: This is your last line of defense before code reaches the remote repository.

## Configuration Files

- **commitlint.config.js**: Defines commit message rules and allowed scopes
- **package.json**: Contains scripts used by hooks (`typecheck`, `build`, `test`)

## Commit Message Format

Follow the Conventional Commits format:

```
type(scope): subject

[optional body]

[optional footer]
```

### Types
- `feat`: New feature or module
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Formatting, whitespace
- `refactor`: Code restructuring
- `perf`: Performance improvement
- `test`: Adding/updating tests
- `build`: Build system/dependencies
- `ci`: CI/CD changes
- `chore`: Maintenance tasks
- `example`: Example code updates
- `exercise`: Exercise updates

### Scopes
See `commitlint.config.js` for the full list. Common scopes include:
- `module-01` through `module-07`: Training modules
- `hello-world`, `file-system-server`, etc.: Examples
- `docs`, `readme`, `getting-started`: Documentation
- `config`, `package`, `typescript`: Configuration

### Examples

```
feat(module-02): add basic server example
fix(file-system-server): prevent path traversal
docs(readme): add installation instructions
example(api-integration): add rate limiting
chore(deps): update typescript to 5.3.0
```

## Bypassing Hooks (Not Recommended)

If you absolutely need to bypass hooks (not recommended):

```bash
# Skip pre-commit and commit-msg
git commit --no-verify -m "message"

# Skip pre-push
git push --no-verify
```

**Warning**: Only use this in emergencies. Hooks exist to maintain code quality.

## Troubleshooting

### Hook not running
```bash
# Reinstall husky
npm run prepare
```

### Commitlint errors
Check `commitlint.config.js` for allowed types and scopes.

### TypeScript errors
Fix type errors before committing. The hook will show you what's wrong.

### Build failures
Ensure all code compiles before committing. Run `npm run build` manually to see errors.

## Setup

Hooks are automatically installed when you run:
```bash
npm install
```

The `prepare` script in `package.json` runs `husky install` automatically.

---

**Remember**: These hooks help maintain code quality. Embrace them! 🎯
