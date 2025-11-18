# Contributing to TypeScript Refactoring Playbook

Thank you for your interest in contributing! This guide will help you get started.

## How to Contribute

### 1. Report Issues

If you find errors, outdated information, or have suggestions:

1. Check existing [issues](../../issues) first
2. Create a new issue with:
   - Clear title describing the problem
   - Steps to reproduce (if applicable)
   - Expected vs actual behavior
   - Your environment (TypeScript version, database, etc.)

### 2. Submit Pull Requests

We welcome contributions! Here's how:

#### Before You Start

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Make sure your contribution follows our guidelines

#### Guidelines

**Documentation:**
- Use clear, concise language
- Include code examples for new patterns
- Provide both "before" and "after" code when showing fixes
- Test all code examples
- Add to table of contents if creating new sections

**Code Examples:**
- Should be production-ready
- Include TypeScript types
- Add comments explaining complex logic
- Follow the existing code style

**Structure:**
```markdown
## Pattern Name

### Problem
Describe the issue this pattern solves

### Solution
Provide the fix with code examples

### Example
Show real-world usage

### When to Use
Explain when this pattern is appropriate
```

#### Commit Messages

Follow conventional commits:

```
feat: add Drizzle ORM example
fix: correct Kysely query builder syntax
docs: update Prisma migration guide
refactor: reorganize validation section
```

#### Pull Request Process

1. Update README.md table of contents if needed
2. Add your changes to the appropriate section
3. Test all code examples
4. Update related documentation
5. Submit PR with clear description:
   - What problem does this solve?
   - What changes did you make?
   - Are there any breaking changes?
   - Screenshots (if UI-related)

### 3. Add Examples

We especially welcome:

- Real-world migration case studies
- Tool-specific examples (Prisma, Kysely, Drizzle, etc.)
- Database-specific patterns (PostgreSQL, MySQL, etc.)
- Framework integrations (Next.js, Remix, etc.)
- CI/CD automation examples

#### Example Template

Create a new file in `examples/` directory:

```typescript
/**
 * Example: Migrating User Authentication Module
 *
 * Context: Legacy auth system using manual types
 * Goal: Migrate to Prisma with type-safe queries
 * Database: PostgreSQL
 * Framework: Next.js 14
 */

// BEFORE: Manual types
type User = {
  id: string
  email: string
  password_hash: string
}

async function getUser(email: string): Promise<User | null> {
  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single()

  return data
}

// AFTER: Generated types + Prisma
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function getUser(email: string) {
  return await prisma.user.findUnique({
    where: { email }
  })
  // Return type is automatically inferred!
}
```

### 4. Improve Existing Content

You can also help by:

- Fixing typos and grammar
- Improving code examples
- Adding missing information
- Updating outdated content
- Clarifying confusing sections

## Code of Conduct

### Our Standards

- Be respectful and inclusive
- Provide constructive feedback
- Focus on what's best for the community
- Show empathy towards others

### Unacceptable Behavior

- Harassment or discrimination
- Trolling or inflammatory comments
- Personal attacks
- Spam or self-promotion without value

## Questions?

- Open a [discussion](../../discussions)
- Comment on related issues
- Reach out to maintainers

## Recognition

Contributors will be:
- Listed in the README
- Credited in release notes
- Appreciated by the community!

Thank you for helping make TypeScript development better for everyone! 🎉
