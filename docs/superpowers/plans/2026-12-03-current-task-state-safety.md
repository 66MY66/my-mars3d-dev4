# Current Task State Safety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent current-task lock bypasses, cross-dataset state mixing, and stale asynchronous responses.

**Architecture:** Introduce focused state-policy helpers for active task context and mutation permissions, then integrate them into the existing Vue component. Keep remote data in the component, but guard every response with a context generation token.

**Tech Stack:** Vue 3, TypeScript, Vitest, Mars3D

**Spec:** `docs/superpowers/specs/2026-12-03-current-task-state-safety-design.md`

## Global Constraints

- Do not add dependencies.
- Keep changes inside the current-task subsystem and its tests unless a shared type is strictly required.
- Preserve existing tabs and recent-import behavior.
- Use TDD for each behavior change.

## Review Focus

- Alert-confirmed locks survive session changes.
- Every map or repository mutation is rejected while locked.
- External dataset changes cannot retain another dataset's group.
- Late responses from the previous dataset are ignored.
- Lock API failures never produce an unlocked or falsely successful UI.

---

### Task 1: Extract task context and operation policy

**Files:**
- Create: `src/widgets/basic/current-task/task-state.ts`
- Create: `src/widgets/basic/current-task/task-state.test.ts`

**Interfaces:**
- Produces: `resolveTaskContext`, `canMutateTask`, `isTaskContextCurrent`, and the related types.

- [ ] Write failing unit tests for dataset/group matching, no-match clearing, lock-unknown denial, and context generation checks.
- [ ] Run the new unit test and confirm the expected failures.
- [ ] Implement the minimal pure helpers.
- [ ] Run the unit test and confirm it passes.

### Task 2: Integrate atomic context switching and async generation guards

**Files:**
- Modify: `src/widgets/basic/current-task/index.vue`
- Modify: `src/widgets/basic/current-task/index.test.ts`

**Interfaces:**
- Consumes: helpers from Task 1.
- Produces: component behavior where dataset and selected group remain consistent and old responses are ignored.

- [ ] Add failing component tests for external dataset changes and a late artifacts response.
- [ ] Run the focused component tests and confirm failure for the intended reasons.
- [ ] Integrate atomic session selection, clear context-specific UI state, and guard asynchronous assignments.
- [ ] Run the focused tests and confirm they pass.

### Task 3: Close lock bypasses and make lock loading fail-safe

**Files:**
- Modify: `src/widgets/basic/current-task/index.vue`
- Modify: `src/widgets/basic/current-task/index.test.ts`

**Interfaces:**
- Consumes: `canMutateTask` from Task 1.
- Produces: one mutation guard used by all modifying actions and fail-safe directory lock behavior.

- [ ] Add failing tests for alert-lock persistence, title editing, undo/redo and thematic-layer blocking, plus directory-lock request failure.
- [ ] Run the focused tests and confirm failure.
- [ ] Route mutation handlers through the centralized guard, remove automatic alert-lock clearing, and keep lock state safe on request failure.
- [ ] Run the focused tests and confirm they pass.

### Task 4: Regression verification

**Files:**
- Modify only if verification exposes a regression.

- [ ] Run all current-task and widget-rule unit tests.
- [ ] Run the full Vitest suite.
- [ ] Run `vue-tsc --noEmit --skipLibCheck`.
- [ ] Inspect `git diff --check` and `git status --short`.
