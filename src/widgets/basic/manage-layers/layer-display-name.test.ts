import { describe, expect, it } from "vitest"
import { getLayerDisplayName } from "./layer-display-name"

describe("layer display names", () => {
  it("optimizes names of existing products without changing unknown names", () => {
    expect(getLayerDisplayName("全国人口格网（2020）", 412002)).toBe("人口分布｜2020年")
    expect(getLayerDisplayName("全国GDP格网（2020）", 412001)).toBe("经济分布｜2020年")
    expect(getLayerDisplayName("地温数据")).toBe("地温数据")
    expect(getLayerDisplayName("未来接入图层")).toBe("未来接入图层")
  })

  it("uses the document naming style for existing earthquake and anomaly data", () => {
    expect(getLayerDisplayName("地震目录历史事件 (真实 26 条)", 801001)).toBe("历史地震震中（26条）")
    expect(getLayerDisplayName("地震热异常监测区域 (真实 5 处)", 801002)).toBe("热异常监测区域（5处）")
    expect(getLayerDisplayName("热异常监测点位 (真实 199 点)", 801003)).toBe("热异常监测点位（199点）")
  })
})
