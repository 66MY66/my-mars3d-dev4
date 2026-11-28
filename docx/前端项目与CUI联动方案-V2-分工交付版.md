# 前端项目与 CUI 联动接入方案（V2：分工与交付版）

> 用途：本文件用于三方直接对齐、拆分任务和验收交付。
>
> 参与方：
> - **skill 同学**：后端数据、业务意图与工具调用
> - **球所同学**：前端宿主、Vue/Mars3D 操作与桥接层
> - **CUI 同学**：Hermes/CUI 界面、对话交互与 iframe 通信

## 1. 先确定一条统一原则

三方只共享一条对外命令协议：

```text
用户意图 → CUI → skill → CUI 生成命令 → postMessage → 前端宿主 commandBus
→ Vue/Mars3D 执行 → cmd.result → CUI 向用户反馈
```

职责边界如下：

| 角色 | 负责什么 | 不负责什么 |
| --- | --- | --- |
| skill | 识别意图、查询业务数据、决定 command、填充 arguments | 不操作 Vue、Widget、Mars3D；不写 postMessage |
| CUI | 对话、调用 skill、原样发送命令、展示回执、追问缺失参数 | 不实现地图飞行、面板打开、路由跳转 |
| 球所前端 | 校验消息、维护白名单、执行 command、返回标准回执 | 不负责自然语言理解和业务数据查询 |

禁止三方各自维护一套命令名、参数名或错误码。

## 2. 本期目标与范围

### 2.1 本期目标

完成整个项目级 GUI/CUI 联动，使 CUI 能通过对话控制：

1. 进入地图、卫星数据池、元数据、目录、查询、共享页面；
2. 打开或关闭图层、底图、分屏、时间轴、数据集仓库、我的仓库、保存成果、成果回放、告警确认等面板；
3. 地图按中心点、bbox 或 geometry 定位并高亮；
4. 打开指定告警的研判面板，并携带研判上下文；
5. 打开或关闭专题制图工作台本身。

### 2.2 本期不做

- skill 直接操作前端页面或地图；
- CUI 直接调用 Vue 组件或 Mars3D API；
- CUI 自己拼接业务查询接口；
- 专题制图工作台内部模板、样式、出图、导出和内部对话；
- 主题切换、侧栏折叠、任意 widget 刷新等内部调试命令对 CUI 开放。

## 3. 统一通信协议

### 3.1 CUI → 前端宿主：执行命令

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cmd.execute",
  "requestId": "唯一请求 ID",
  "payload": {
    "command": "route.navigate",
    "arguments": {
      "route": "satellite.dataPool"
    }
  }
}
```

字段约束：

- `channel` 固定为 `satellite-cui`；
- `version` 固定为 `1.0`；
- `instanceId` 由 CUI 生成并在同一 iframe 会话中保持稳定；
- `requestId` 每条命令唯一，回执必须原样返回；
- 对外字段只能使用 `command` 和 `arguments`，不得使用 `cmd`、`args`；
- `arguments` 缺失时按空对象处理，不得擅自补业务参数。

### 3.2 前端宿主 → CUI：初始化

CUI iframe 加载后先发送：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cui.ready",
  "payload": {}
}
```

宿主回复：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "host.init",
  "payload": {
    "theme": "light",
    "projectName": "项目名称",
    "route": "map",
    "capabilities": [
      "route.navigate",
      "ui.panel.open",
      "ui.panel.close",
      "map.locate",
      "panel.open"
    ],
    "context": null
  }
}
```

`capabilities` 是 CUI 唯一可用命令目录。CUI 不得发送目录外命令。

### 3.3 前端宿主 → CUI：执行回执

成功：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cmd.result",
  "requestId": "与请求相同",
  "payload": {
    "command": "route.navigate",
    "success": true,
    "data": {
      "route": "satellite.dataPool"
    }
  }
}
```

失败：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cmd.result",
  "requestId": "与请求相同",
  "payload": {
    "command": "map.locate",
    "success": false,
    "error": "EXTENT_MISMATCH"
  }
}
```

CUI 只能根据 `cmd.result` 回复用户，不得猜测默认位置、默认面板或默认参数。

## 4. 命令目录

### 4.1 页面跳转：`route.navigate`

参数：`{ "route": "..." }`

| route | 目标页面 |
| --- | --- |
| `map` | 地图首页 |
| `satellite.dataPool` | 卫星数据池 |
| `satellite.metadata` | 元数据 |
| `satellite.catalog` | 目录 |
| `satellite.query` | 查询 |
| `satellite.share` | 共享 |

错误：`INVALID_ARGUMENT: unsupported route`

### 4.2 面板开关：`ui.panel.open` / `ui.panel.close`

参数：`{ "panel": "别名" }`

| panel | 对应前端能力 |
| --- | --- |
| `layer` | 图层 |
| `basemap` | 底图 |
| `split` | 分屏对比 |
| `timeline` | 时间轴演化 |
| `dataset` | 数据集仓库 |
| `repository` | 我的仓库 |
| `save` | 保存成果 |
| `playback` | 成果回放 |
| `alert` | 告警确认空面板 |
| `cartography` | 专题制图工作台开关 |

错误：`INVALID_ARGUMENT`、`TARGET_NOT_FOUND`。

### 4.3 地图定位：`map.locate`

参数可包含：

```json
{
  "target": "目标 ID",
  "center": [经度, 纬度],
  "bbox": [west, south, east, north],
  "geometry": { "type": "Polygon", "coordinates": [] },
  "crs": "EPSG:4326",
  "highlight": true
}
```

约束：

- 坐标系只接受 `EPSG:4326`；
- 没有 `center`、`bbox`、`geometry` 时返回成功但 `locateStatus: missing_coords`；
- bbox 非法返回 `EXTENT_MISMATCH`；
- 地图未就绪或执行失败返回 `LOCATE_FAILED`；
- 不允许 CUI 自行补默认坐标。

### 4.4 告警研判：`panel.open`

本期只允许：

```json
{
  "name": "judgment",
  "target": "告警 ID",
  "title": "告警标题",
  "task_id": "任务 ID",
  "panel_instance_id": "面板实例 ID",
  "machine_judgment": {},
  "saved_reviews": [],
  "allowed_actions": ["confirm_publish"]
}
```

规则：

- `target` 必填，缺失返回 `INVALID_ARGUMENT`；
- 宿主将字段写入告警面板 `cuiLink`；
- `allowed_actions` 不包含 `confirm_publish` 时，前端发布按钮必须保持禁用；
- `name=cartography` 不属于本命令，专题工作台只能通过 `ui.panel.open` 的 `cartography` 别名开关；
- 其他 `name` 返回 `PANEL_UNSUPPORTED`。

## 5. 三方分工与交付物

## 5.1 skill 同学

### 负责内容

1. 根据用户意图选择命令；
2. 查询后端业务数据；
3. 按命令目录生成完整参数；
4. 对告警、任务、空间范围等业务字段做映射；
5. 在缺少必要信息时返回缺参状态，不编造默认值。

### 必须交付

1. **工具清单**：每行包含命令名、必填参数、选填参数、参数来源、成功回执和错误码；
2. **字段映射表**：至少覆盖告警 ID、标题、任务 ID、机器研判、历史研判、允许动作；
3. **参数约束说明**：路线枚举、面板枚举、EPSG:4326、bbox 格式；
4. **验收话术表**：至少覆盖五条主流程，每条包含用户话术、command、arguments 全文；
5. **缺参策略**：明确何时追问位置、告警 ID、面板或任务信息；
6. **错误处理说明**：收到每个错误码后 CUI 应如何追问或停止。

### 不得交付

- Vue 组件代码；
- Mars3D 操作代码；
- `postMessage` 代码；
- 组件文件名、Widget 内部实现名；
- 另一套 `cmd/args` 协议。

## 5.2 CUI 同学

### 负责内容

1. Hermes iframe 对话界面；
2. 调用 skill 并接收 `command + arguments`；
3. 发送 `cui.ready`、`cmd.execute`；
4. 接收并匹配 `cmd.result`；
5. 按回执向用户反馈或追问；
6. 处理 `host.init`、主题、路由和告警上下文。

### 必须交付

1. CUI iframe 端协议实现；
2. `cui.ready`、`cmd.execute`、`cmd.result` 联调日志；
3. 基于 `host.init.capabilities` 的动态命令选择，不硬编码宿主未声明的命令；
4. 五条主流程的真实对话验收记录；
5. 失败回执展示和追问文案；
6. CUI 端 origin 配置，禁止使用 `postMessage("*")`；
7. 不改写 skill 返回的命令名和参数字段。

### 不得交付

- 地图飞行、图层开关、Vue 面板操作实现；
- 直接操作父页面 Vue 状态；
- 自己补默认坐标、默认告警或默认面板；
- 将 `command/arguments` 改写成 `cmd/args`。

## 5.3 球所同学（前端宿主）

### 负责内容

1. 维护统一协议和命令白名单；
2. 在宿主页面校验 `source`、`origin`、`channel`、`version`；
3. 将命令分发到 `commandBus`；
4. 执行路由跳转、Widget 控制、Mars3D 定位和告警面板打开；
5. 返回标准 `cmd.result`；
6. 同步 `host.init` 的 `route`、`theme`、`context`、`capabilities`；
7. 保证 CUI 与前端实现解耦。

### 必须交付

1. 一份协议定义和能力目录；
2. 一个统一宿主桥接入口；
3. 一份与能力目录完全一致的白名单；
4. 五条主流程对应的 command handler；
5. 错误码和回执实现；
6. origin/source 安全校验；
7. 固定 JSON 消息联调脚本或测试；
8. 前端验收记录，包含成功、缺参、非法 origin、未知命令、面板不存在等场景。

### 不得交付

- 自然语言意图识别；
- skill 业务查询；
- CUI 对话文案；
- 要求 CUI 同时维护两套协议；
- 通过第二套错误弹窗替代 `cmd.result`。

## 6. 基本操作流程

### 6.1 初始化流程

1. 宿主加载 Hermes iframe；
2. CUI 发送 `cui.ready`；
3. 宿主校验 iframe 来源；
4. 宿主发送 `host.init`；
5. CUI 保存 `capabilities`、`route`、`theme`、`context`；
6. 后续命令只能从 `capabilities` 中选择。

### 6.2 用户执行一条命令

1. 用户在 CUI 中表达意图；
2. CUI 将意图交给 skill；
3. skill 查询业务数据并返回 `command + arguments`；
4. CUI 原样包装为 `cmd.execute`；
5. 宿主校验并调用 `commandBus`；
6. 前端执行路由、面板或地图操作；
7. 宿主返回 `cmd.result`；
8. CUI 根据回执告诉用户结果；
9. 失败时按错误码追问或停止，不自行猜测。

### 6.3 三阶段联调顺序

#### 阶段一：宿主自测

不依赖对话模型，使用固定 JSON 验证：

- 合法 `route.navigate`；
- 合法 `ui.panel.open`；
- 合法 `map.locate`；
- 合法 `panel.open`；
- 非法 origin；
- 非法 source；
- 未知 command；
- 缺少必填参数。

#### 阶段二：CUI 手工命令联调

CUI 使用固定命令，不接 skill，先验证：

1. 打开数据池；
2. 打开图层；
3. 关闭图层；
4. 定位 bbox；
5. 打开告警研判。

#### 阶段三：接入 skill

只有阶段一、二通过后，CUI 才把固定命令替换为 skill 的真实输出。

## 7. 验收标准

### 7.1 功能验收

- “打开卫星数据池”能进入 `satellite.dataPool`；
- “打开图层”后图层面板出现；
- “关闭图层”后图层面板关闭；
- 合法 bbox 能定位并高亮；
- 没有坐标时返回 `missing_coords`，CUI 追问位置；
- 打开指定告警时研判面板带有 `cuiLink`；
- `allowed_actions` 不含 `confirm_publish` 时发布按钮禁用；
- 打开专题制图工作台时只传面板别名，不传项目、版本、bbox。

### 7.2 安全验收

- 错误 origin 的消息不执行；
- 非当前 iframe source 的消息不执行；
- 未声明命令返回 `UNSUPPORTED_COMMAND`；
- CUI 不使用 `postMessage("*")`；
- 所有请求均可通过 `requestId` 与回执一一对应。

### 7.3 交付验收资料

三方最终共同提交：

1. 协议版本和能力目录；
2. 命令工具清单；
3. 字段映射表；
4. 固定 JSON 消息样例；
5. 五条主流程联调记录；
6. 错误码处理记录；
7. 未完成项和后续工作清单。

## 8. 版本与变更规则

- 新增命令必须先更新能力目录，再改前端 handler、CUI 和 skill；
- 修改参数字段必须同步更新三方文档和验收样例；
- 不允许仅在某一方仓库私自增加命令；
- 协议变更采用新版本号，不在同一版本中兼容无限旧字段；
- 旧的 `cmd/args` 仅允许作为宿主内部兼容适配，不得作为新的 CUI 对外协议。

## 9. 一句话分工

```text
skill 决定“做什么”；CUI 负责“怎么说、怎么发、怎么反馈”；
球所前端负责“怎么在页面上执行并返回结果”。
```
