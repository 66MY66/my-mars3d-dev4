# Project Repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Restore a passing, reproducible project baseline in four verified stages.

**Architecture:** Preserve existing Vue/Mars3D interfaces; repair fixtures and contracts at their current boundaries, then centralize deployment-specific endpoints in environment configuration.

**Tech Stack:** Vue 3, TypeScript, Vite, Vitest, ESLint, Mars3D.

**Spec:** `docs/superpowers/specs/2026-11-29-project-repair-design.md`

## Global Constraints

- Do not change business semantics or backend API contracts.
- Use test-first changes for production code.
- Verify each stage before starting the next.

## Review Focus

- Missing public fixture paths must fail clearly and be restored.
- Draft persistence must support save/load/clear symmetrically.
- Test-only component registration must match production component names.
- Deployment endpoints and tokens must not be hardcoded in production modules.

### Task 1: Restore baseline fixtures and dataset contracts

**Files:** Existing fixture consumers under `src/widgets/basic/thematic-workbench` and dataset repository services; missing files under `public/data` as required by tests.

- [ ] Identify each missing fixture from failing tests.
- [ ] Add the smallest valid fixture matching existing schema/tests.
- [ ] Run focused tests and then the full unit suite.

### Task 2: Repair draft persistence and static errors

**Files:** `src/widgets/basic/thematic-workbench/thematic-job-draft.ts`, `src/widgets/basic/current-task/index.vue`, `src/utils/grid-density-statistics.test.ts`.

- [ ] Add/verify failing regression assertions.
- [ ] Implement clear operation, explicit style typing, and import cleanup.
- [ ] Run focused tests, type check, and ESLint.

### Task 3: Align Vue test component registration

**Files:** Vitest setup/configuration and affected component tests.

- [ ] Reproduce unresolved Mars component failures.
- [ ] Register the existing Mars test stubs consistently.
- [ ] Run affected component tests and full Vitest.

### Task 4: Externalize deployment configuration

**Files:** `.env.example`, Vite/config modules and affected service modules.

- [ ] Add environment keys and regression checks for endpoint selection.
- [ ] Replace hardcoded runtime endpoints/tokens with environment reads.
- [ ] Run lint, type check, unit tests, and build.
