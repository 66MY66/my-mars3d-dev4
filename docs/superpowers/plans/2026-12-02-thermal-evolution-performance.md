# 热异常时空演化演示性能优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 消除范围外瓦片风暴和逐帧白屏，保证热异常时空演化图层稳定演示。

**Architecture:** 扩展时间轴数据契约并在地图模块缓存；由地图模块根据数据空间元信息创建受约束的双缓冲式 XYZ 图层；Vue 组件只管理筛选、播放和状态反馈。

**Tech Stack:** Vue 3、TypeScript、Mars3D、Vitest。

**Spec:** `docs/superpowers/specs/2026-12-02-thermal-evolution-performance-design.md`

## Global Constraints

- 保留 `layer-thermal-evolution` 入口。
- 不引入依赖。
- 不触碰现有未提交的图层目录改动。

## Review Focus

- 时间轴缺少或包含非法 bbox 时必须安全回退默认范围。
- 日期筛选无帧时必须移除旧图层。
- 快速切帧不能先移除当前可见帧。
- 重复日期筛选不能重复获取时间轴。
- 组件卸载后播放定时器必须停止。

---

### Task 1: 时间轴空间元数据契约

**Files:**
- Modify: `src/widgets/basic/manage-layers/assessment-api.ts`
- Test: `src/widgets/basic/manage-layers/assessment-api.test.ts`

**Interfaces:**
- Produces: `ThermalTimeline.bbox`、`ThermalTimeline.center`、`ThermalTimeline.totalFrames`。

- [x] 写失败测试，验证合法元数据解析和非法元数据回退。
- [x] 运行定向测试并确认因字段缺失而失败。
- [x] 实现最小解析逻辑。
- [x] 运行定向测试并确认通过。

### Task 2: 有界图层、缓存与顺序切帧

**Files:**
- Modify: `src/widgets/basic/manage-layers/thermal-map.ts`
- Create: `src/widgets/basic/manage-layers/thermal-map.test.ts`

**Interfaces:**
- Consumes: Task 1 的空间元数据。
- Produces: 缓存时间轴、受 bbox/层级约束的图层和稳定切帧行为。

- [x] 写失败测试覆盖缓存、图层参数、添加/移除顺序、空结果清理和定位。
- [x] 运行定向测试并确认失败原因正确。
- [x] 实现最小地图逻辑。
- [x] 运行定向测试并确认通过。

### Task 3: 演示状态与节奏

**Files:**
- Modify: `src/widgets/basic/manage-layers/thermal-evolution.vue`
- Create: `src/widgets/basic/manage-layers/thermal-evolution.test.ts`

**Interfaces:**
- Consumes: Task 2 的加载结果和定位方法。
- Produces: 加载、空数据、错误反馈及不短于 1 秒的播放节奏。

- [x] 写失败组件测试覆盖加载状态、错误状态和播放保护。
- [x] 运行测试并确认失败原因正确。
- [x] 实现最小 UI 行为。
- [x] 运行定向测试并确认通过。

### Task 4: 综合验证

**Files:**
- Verify only.

**Interfaces:**
- Consumes: Tasks 1–3。

- [x] 运行三个定向测试文件。
- [x] 运行 TypeScript 检查和相关既有测试（项目级检查被既有 `index.vue:1763` 类型错误阻断，定向 ESLint 与 33 项测试通过）。
- [x] 检查 Git diff，确认未覆盖用户改动。
