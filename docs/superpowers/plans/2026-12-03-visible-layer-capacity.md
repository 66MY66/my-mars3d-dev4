# Visible Layer Capacity Implementation Plan

**Goal:** 按用户已确认的方案，将15层限制统一为同时有效勾选的业务图层数。

**Architecture:** 复用 layer-constraints 服务计算叶子图层及父级显隐。导入按待显示数量预检；图层管理和当前任务按整次显隐变更预检，拒绝时不产生部分操作。隐藏不删除数据，不改变专题图业务。

**Tech Stack:** Vue 3, TypeScript, Mars3D, Vitest.

## Constraints and boundaries

- 上限仍为15；排除分组、底图、绘制辅助图层。
- 父分组隐藏时子图层不计入；同一ID不重复计数。
- 取消勾选始终允许；已经超限的旧状态允许减少数量。
- 导入成果包只计算实际将显示的叶子层，遥感每个待显示条目计一层。
- 批量勾选、分组显示、历史勾选恢复与定位自动开启使用同一预检。

## Steps

- [x] 添加隐藏图层、父级隐藏、批量开启超限及关闭释放额度的失败测试。
- [x] 实现统一可见计数与显隐变更预检，调整导入错误文案。
- [x] 接入图层管理及当前任务开启路径、工作区恢复校验，并同步计数展示。
- [x] 运行相关测试、完整单元测试与改动文件 ESLint；记录实际结果。

## Verification

- 完整 Vitest：255个文件通过，1483项通过、1项跳过。
- 随后补充服务开启错误反馈测试，current-task/index.test.ts 12项通过。
- 所有本次改动的代码文件 ESLint 通过。
- vue-tsc --noEmit --skipLibCheck 通过；将原有 expandKeys 数字/字符串混合数组归一化为字符串。
- 未进行浏览器实测，未提交或推送。
