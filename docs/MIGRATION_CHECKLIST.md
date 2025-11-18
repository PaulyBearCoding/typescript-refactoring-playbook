# Migration Checklist

Use this checklist to track your TypeScript refactoring progress.

## Phase 1: Foundation (Week 1)

### Setup Type Generation

- [ ] Install necessary tools
  - [ ] Supabase CLI: `npm install -D supabase`
  - [ ] OR Prisma: `npm install -D prisma @prisma/client`
  - [ ] Zod: `npm install zod`

- [ ] Configure type generation
  - [ ] Add scripts to package.json
  - [ ] Test type generation manually
  - [ ] Verify generated types are correct

- [ ] Set up project structure
  - [ ] Create `types/` directory
  - [ ] Add `types/database.generated.ts` to .gitignore (or commit it)
  - [ ] Create type helper file (`types/database.ts`)

### Documentation

- [ ] Document type generation process in README
- [ ] Create runbook for common operations
- [ ] Document schema → type mapping

### Initial Audit

- [ ] Run `npm run typecheck` and record error count: ____
- [ ] Categorize errors by type
  - [ ] Schema mismatches: ____
  - [ ] Enum mismatches: ____
  - [ ] Test file errors: ____
  - [ ] Other: ____

## Phase 2: Quick Wins (Week 1-2)

### Fix Build Blockers

- [ ] Exclude test files from build
  - [ ] Update tsconfig.json exclude array
  - [ ] OR configure Next.js pageExtensions
  - [ ] Verify build succeeds

- [ ] Fix obvious type errors
  - [ ] Wrong enum values
  - [ ] Incorrect property names
  - [ ] Missing null checks

### Error Count After Quick Wins: ____

## Phase 3: Migration Layer (Week 2-3)

### Create Adapters

- [ ] Identify types that need adapters
- [ ] Create `lib/adapters/` directory
- [ ] Write adapter functions for each type
- [ ] Test adapters with existing code

### Dual Client Setup

- [ ] Create new type-safe database client
- [ ] Keep legacy client for old code
- [ ] Document when to use each

## Phase 4: Incremental Migration (Week 3-8)

### Module Selection

List modules to migrate (start with leaf nodes):

1. [ ] _________________________ (Target date: _____)
2. [ ] _________________________ (Target date: _____)
3. [ ] _________________________ (Target date: _____)
4. [ ] _________________________ (Target date: _____)
5. [ ] _________________________ (Target date: _____)

### Per-Module Checklist

For each module, complete these steps:

#### Module: _________________________

- [ ] Read existing code and understand data flow
- [ ] Identify all database queries
- [ ] Create list of types used
- [ ] Write migration plan

**Data Access Layer:**
- [ ] Update database queries to use generated types
- [ ] Add proper error handling
- [ ] Test queries in isolation

**API Routes / Server Actions:**
- [ ] Update to use new types
- [ ] Add runtime validation with Zod
- [ ] Update API contracts/documentation
- [ ] Test API endpoints

**UI Components:**
- [ ] Update props to use new types
- [ ] Fix type errors
- [ ] Update tests
- [ ] Test UI manually

**Cleanup:**
- [ ] Remove adapter usage (if possible)
- [ ] Remove old type definitions
- [ ] Run typecheck: `npm run typecheck`
- [ ] Run tests: `npm test`

**Error Count After Module Migration: ____**

## Phase 5: Add Runtime Validation (Week 6-8)

### Zod Schemas

- [ ] Create Zod schemas for critical types
  - [ ] User input validation (forms, APIs)
  - [ ] External data (API responses)
  - [ ] Database inserts/updates

- [ ] Add validation to:
  - [ ] API route handlers
  - [ ] Form submissions
  - [ ] External API calls
  - [ ] Database operations

### Error Handling

- [ ] Standardize validation error responses
- [ ] Add user-friendly error messages
- [ ] Log validation failures for monitoring

## Phase 6: Advanced Features (Week 7-9)

### Query Optimization

- [ ] Review all database queries
- [ ] Identify N+1 query problems
- [ ] Add proper indexing
- [ ] Use query builder features (joins, includes, etc.)

### Type Safety Improvements

- [ ] Add branded types for IDs
- [ ] Create discriminated unions for polymorphic data
- [ ] Use const assertions for config objects
- [ ] Add JSDoc comments to complex types

## Phase 7: Automation (Week 8-9)

### CI/CD Integration

- [ ] Add type generation to CI pipeline
- [ ] Fail builds on type errors
- [ ] Add pre-commit hooks
  - [ ] Run typecheck
  - [ ] Run lint
  - [ ] Format code

### Scripts

Add these to package.json:

```json
{
  "scripts": {
    "db:generate-types": "supabase gen types typescript --project-id <id> > types/database.generated.ts",
    "db:push": "supabase db push && npm run db:generate-types",
    "typecheck": "tsc --noEmit",
    "typecheck:watch": "tsc --noEmit --watch",
    "lint": "eslint . --ext .ts,.tsx",
    "format": "prettier --write ."
  }
}
```

- [ ] `db:generate-types` works
- [ ] `db:push` works
- [ ] `typecheck` works
- [ ] Added to CI/CD

## Phase 8: Cleanup (Week 9-10)

### Remove Legacy Code

- [ ] Delete all adapter functions
- [ ] Remove old type definitions
- [ ] Remove legacy database client
- [ ] Clean up commented-out code

### Documentation

- [ ] Update README with new patterns
- [ ] Document type generation workflow
- [ ] Add examples for common queries
- [ ] Create troubleshooting guide

### Final Verification

- [ ] Run full type check: `npm run typecheck`
  - [ ] Final error count: ____ (Goal: 0)
- [ ] Run all tests: `npm test`
  - [ ] All tests pass
- [ ] Build production bundle: `npm run build`
  - [ ] Build succeeds
- [ ] Manual testing of critical paths
  - [ ] User authentication
  - [ ] Data creation
  - [ ] Data fetching
  - [ ] Data updates
  - [ ] Error handling

## Success Metrics

Track these throughout migration:

| Week | TS Errors | Test Coverage | Build Time | Notes |
|------|-----------|---------------|------------|-------|
| 0    |           |               |            | Baseline |
| 1    |           |               |            |       |
| 2    |           |               |            |       |
| 3    |           |               |            |       |
| 4    |           |               |            |       |
| 5    |           |               |            |       |
| 6    |           |               |            |       |
| 7    |           |               |            |       |
| 8    |           |               |            |       |
| 9    |           |               |            | Final |

### Goals

- [ ] 0 TypeScript errors
- [ ] 90%+ test coverage
- [ ] Build time under ___ seconds
- [ ] 0 schema drift incidents
- [ ] Team confident with new patterns

## Team Onboarding

- [ ] Present migration approach to team
- [ ] Share this playbook
- [ ] Conduct code review of migrated modules
- [ ] Answer questions and gather feedback
- [ ] Update conventions document

## Retrospective

After completing migration, document:

### What Went Well

1.
2.
3.

### What Could Be Improved

1.
2.
3.

### Lessons Learned

1.
2.
3.

### Recommendations for Future Projects

1.
2.
3.
