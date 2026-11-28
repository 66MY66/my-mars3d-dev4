import { describe, expect, it, vi } from "vitest"
import { ASSESSMENT_API, fetchThermalTimeline, parseThermalTimeline } from "./assessment-api"

describe("assessment api", () => {
  it("parses the documented thermal timeline", () => {
    const result = parseThermalTimeline({ frames: [{ date: "2026-06-17", itemId: "TC-1", tileUrl: "/tiles/{z}/{x}/{y}.png" }] })
    expect(result.frames[0].itemId).toBe("TC-1")
    expect(result.startDate).toBe("2026-06-17")
  })

  it("fetches the timeline from the backend endpoint", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ frames: [] }) })
    await fetchThermalTimeline(fetcher as any)
    expect(fetcher).toHaveBeenCalledWith(ASSESSMENT_API.thermalTimeline)
  })
})
