# CUI 联调接入资料（V2）

## 1. 接入地址与安全要求

- CUI 运行在 Hermes iframe 中。
- 前端只接受当前 iframe 的 `source`。
- 前端只接受 `VITE_HERMES_WEB_UI_URL` 对应的 origin。
- CUI 发送 `postMessage` 时必须填写前端宿主 origin，禁止使用 `"*"`。

## 2. 初始化消息

CUI 加载后发送：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cui.ready",
  "payload": {}
}
```

前端返回：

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

CUI 后续只能发送 `capabilities` 中声明的命令。

## 3. 命令消息模板

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cmd.execute",
  "requestId": "REQ-唯一编号",
  "payload": {
    "command": "ui.panel.open",
    "arguments": {
      "panel": "layer"
    }
  }
}
```

注意：只能使用 `command` / `arguments`，不能使用 `cmd` / `args`。

## 4. 五条固定联调命令

### 4.1 进入数据池

```json
{
  "command": "route.navigate",
  "arguments": { "route": "satellite.dataPool" }
}
```

期望成功回执：`data.route = satellite.dataPool`。

### 4.2 打开图层面板

```json
{
  "command": "ui.panel.open",
  "arguments": { "panel": "layer" }
}
```

期望：前端出现图层面板，回执 `state = open`。

### 4.3 关闭图层面板

```json
{
  "command": "ui.panel.close",
  "arguments": { "panel": "layer" }
}
```

期望：前端关闭图层面板，回执 `state = closed`。

### 4.4 地图定位并高亮

```json
{
  "command": "map.locate",
  "arguments": {
    "target": "ALT-SC-001",
    "bbox": [103.4, 32.8, 104.3, 33.7],
    "crs": "EPSG:4326",
    "highlight": true
  }
}
```

期望：地图飞行到 bbox 并显示高亮，回执 `locateStatus = succeeded`。

### 4.5 打开告警研判面板

```json
{
  "command": "panel.open",
  "arguments": {
    "name": "judgment",
    "target": "ALT-SC-001",
    "title": "测试告警",
    "task_id": "TSK-001",
    "machine_judgment": { "level": "high" },
    "saved_reviews": [],
    "allowed_actions": ["save_review"]
  }
}
```

期望：前端打开告警研判面板，并将告警信息写入 `cuiLink`。

## 5. 回执模板

成功：

```json
{
  "channel": "satellite-cui",
  "version": "1.0",
  "instanceId": "cui-main",
  "type": "cmd.result",
  "requestId": "REQ-唯一编号",
  "payload": {
    "command": "ui.panel.open",
    "success": true,
    "data": { "panel": "layer", "state": "open" }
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
  "requestId": "REQ-唯一编号",
  "payload": {
    "command": "map.locate",
    "success": false,
    "error": "EXTENT_MISMATCH"
  }
}
```

## 6. 错误处理约定

| 错误 | CUI 处理 |
| --- | --- |
| `UNSUPPORTED_COMMAND` | 告知当前能力不支持，不重复发送同一命令 |
| `INVALID_ARGUMENT` | 追问缺少或错误参数 |
| `TARGET_NOT_FOUND` | 告知目标页面或面板暂不可用 |
| `PANEL_NOT_FOUND` | 告知研判面板暂不可用 |
| `PANEL_UNSUPPORTED` | 告知当前操作不在本期范围 |
| `EXTENT_MISMATCH` | 重新询问 EPSG:4326 的坐标或 bbox |
| `LOCATE_FAILED` | 建议用户进入地图后重试 |
| `missing_coords` | 追问具体位置，不补默认坐标 |

## 7. 联调顺序

1. CUI 发送 `cui.ready`，确认收到 `host.init`；
2. 使用本文件的五条固定命令逐条发送；
3. 确认每条 `requestId` 与回执一致；
4. 确认页面、面板、地图真实发生变化；
5. 测试非法 origin 和未知命令；
6. 固定命令全部通过后，再替换为 skill 的真实输出；
7. 最后用自然语言完成五条验收话术。

## 8. 交付记录格式

每条命令记录以下内容：

```text
用户话术：
skill 输出：
实际发送 JSON：
前端回执 JSON：
CUI 最终回复：
结果：通过 / 不通过
```
