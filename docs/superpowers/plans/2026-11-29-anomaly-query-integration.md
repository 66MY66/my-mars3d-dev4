# 异常识别接口接入实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 按接口文档接入 `/api/r/anomaly_query`，让前兆异常结果在异常识别弹窗、地图和统计区域正常展示。

**Architecture:** 前端发送绘制区域 bbox，代理转发到 `192.168.10.15:6080`；响应 `points[]` 转换为 GeoJSON 点，再按绘制多边形过滤并交给现有识别渲染逻辑。

**Tech Stack:** Vue 3、TypeScript、Axios、Vite proxy、Vitest。

**Spec:** `C:\Users\meiyan\Documents\WeChat Files\wxid_ce5xa2l2ypv522\FileStorage\File\2026-11\接口文档.md`

## Global Constraints

- 接口为 `POST /api/r/anomaly_query`，请求必须包含 `min_lon/min_lat/max_lon/max_lat`。
- 响应点字段为 `date/lon_c/lat_c/diff_max/consec_days/area_km2`，数值字段允许字符串形式。
- 不修改后端接口，不把该接口改造成任务轮询接口。

## Review Focus

- bbox 经度或纬度反向时应被拦截。
- 数值字段为字符串时仍应正常显示。
- 外接矩形返回但点在不规则多边形外时，列表应过滤掉。
- 空 `points` 应显示 0 和“暂无结果”，而不是报错。

### Task 1: 接口适配与前端渲染

**Files:**
- Modify: `src/api/anomaly-query.ts`
- Modify: `src/components/mars-work/mars-map.vue`
- Modify: `vite.config.ts`
- Test: `src/api/anomaly-query.test.ts`

- [x] 验证请求构造、响应转换、空间过滤测试通过。
- [x] 验证前兆异常分支调用接口并更新 `identify.summary/geojson/items`。
- [x] 验证开发代理保留完整 `/api/r/anomaly_query` 路径。
- [x] 直接调用真实接口确认文档示例范围返回 6 条数据；浏览器页面确认识别流程可完成。
