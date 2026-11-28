export const ASSESSMENT_API = {
  damageTiles: "/api/tipg/collections/public.rs_bd_20261124_1700/tiles/WebMercatorQuad/{z}/{x}/{y}?f=mvt",
  vulnerabilityItems: "/api/tipg/collections/public.rs_sv_8cdd3e3825d0/items",
  thermalTimeline: "/api/rs-products/rs-products/results/thermal_classed/2026-07-21/timeline.json"
} as const

export interface ThermalTimelineFrame {
  date: string
  itemId: string
  tileUrl: string
  previewUrl?: string
  tifUrl?: string
}

export interface ThermalTimeline {
  frames: ThermalTimelineFrame[]
  startDate: string
  endDate: string
}

export function parseThermalTimeline(payload: unknown): ThermalTimeline {
  const source = payload && typeof payload === "object" ? payload as Record<string, unknown> : {}
  const rawFrames = Array.isArray(source.frames) ? source.frames : []
  const frames = rawFrames.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return []
    }
    const row = item as Record<string, unknown>
    const date = String(row.date || "")
    const itemId = String(row.itemId || "")
    const tileUrl = String(row.tileUrl || "")
    if (!date || !itemId || !tileUrl) {
      return []
    }
    return [{
      date,
      itemId,
      tileUrl,
      previewUrl: row.previewUrl ? String(row.previewUrl) : undefined,
      tifUrl: row.tifUrl ? String(row.tifUrl) : undefined
    }]
  })
  return {
    frames,
    startDate: String(source.startDate || frames[0]?.date || ""),
    endDate: String(source.endDate || frames[frames.length - 1]?.date || "")
  }
}

export async function fetchThermalTimeline(fetcher: typeof fetch = fetch): Promise<ThermalTimeline> {
  const response = await fetcher(ASSESSMENT_API.thermalTimeline)
  if (!response.ok) {
    throw new Error(`加载热异常时间轴失败: HTTP ${response.status}`)
  }
  return parseThermalTimeline(await response.json())
}
