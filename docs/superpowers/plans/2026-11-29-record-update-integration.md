# Pipeline 人工修正接口接入实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 接入 `record_update` 通用记录修正能力，并为后续房屋抗震与热辐射 Pipeline 结果接入提供稳定的数据适配边界。

**Architecture:** 新增独立的 `record-update` API 模块，负责请求校验、响应解析和 422 错误转换；通过 `/api/r` 同源代理访问 Windmill。第一阶段将现有告警确认写回链路改造成可复用的单记录更新能力，同时保留现有接口作为兼容回退；统计卡片的新读取接口等待后端提供明确响应契约后接入。

**Tech Stack:** Vue 3、TypeScript、fetch、Vitest、Vite proxy。

**Spec:** `record_update_接口文档.md`（用户提供的接口文档）

## Global Constraints

- 请求必须使用 `POST /api/r/record_update`，JSON body 包含 `table`、`record_id`、非空 `updates`。
- `updates` 只包含发生变化且在后端白名单内的字段，不允许修改主键。
- HTTP 422 的 `error.message` 必须向上层暴露，不能静默吞掉。
- 不删除现有卡片旧数据接口；新 Pipeline 读取接口明确前不改变其展示结果。

## Review Focus

- 空 updates 或非法 record_id 必须在请求前失败：由 `record-update.test.ts` 覆盖。
- 422 响应中的中文字段错误必须保留：由 `record-update.test.ts` 覆盖。
- 成功响应必须校验 `ok` 和 `rows_affected`：由 `record-update.test.ts` 覆盖。
- 告警整组确认的多条记录不能误报为一次原子更新：由告警 API 回归测试覆盖。
- 新代理路径不能改变已有 `/api/thematic`、`/api/tipg` 路由：由 `imports-proxy.test.ts` 增加路由断言。

---

### Task 1: 通用 record_update 客户端

**Files:**
- Create: `src/api/record-update.ts`
- Test: `src/api/record-update.test.ts`

**Interfaces:**
- Produces `updateRecord(input, fetcher?) -> Promise<RecordUpdateResponse>`。
- Exposes typed `RecordUpdateError` with HTTP status and backend message.

- [ ] Write failing tests for request body, empty updates rejection, success parsing, and 422 parsing.
- [ ] Run `vitest` and verify the new tests fail because the module is absent.
- [ ] Implement strict input validation and `fetch` POST behavior.
- [ ] Run the focused tests and lint.

### Task 2: `/api/r` development proxy

**Files:**
- Modify: `vite.config.ts`
- Test: `src/config/imports-proxy.test.ts`

- [ ] Add a proxy from `/api/r` to `http://192.168.10.15:6080` with prefix rewrite.
- [ ] Add a regression assertion without altering existing proxy order.
- [ ] Run the proxy test.

### Task 3: 告警确认写回适配

**Files:**
- Modify: `src/widgets/basic/alert-confirm/alert-api.ts`
- Modify: `src/widgets/basic/alert-confirm/index.vue`
- Test: `src/widgets/basic/alert-confirm/alert-api.test.ts`

- [ ] Add a single-record confirmation helper using `geo_anomaly.geo_anomaly_points` and `confirmed`.
- [ ] Keep the existing bulk endpoint as fallback for deployments where record_update is unavailable.
- [ ] Ensure partial failures are reported instead of claiming the whole group succeeded.
- [ ] Run alert API tests and existing alert component tests.

### Task 4: Verification and handoff boundary for cards

**Files:**
- No production changes until backend supplies the new card-result URL and response schema.

- [ ] Run focused tests, lint, and JSON/config validation.
- [ ] Document the exact missing backend contract for replacing the old card readers.

