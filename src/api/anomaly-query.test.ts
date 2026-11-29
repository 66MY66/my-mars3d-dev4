import { describe, expect, it } from "vitest"
import { buildAnomalyQueryPayload, mapAnomalyQueryResponse, filterAnomalyPointsByRing } from "./anomaly-query"

describe("anomaly query adapter", () => {
  it("builds a bbox payload from a drawn ring", () => {
    expect(buildAnomalyQueryPayload([[102, 24], [101, 23], [103, 23]])).toEqual({
      max_lon: 103,
      max_lat: 24,
      min_lon: 101,
      min_lat: 23
    })
  })

  it("maps string numeric fields into point features", () => {
    const result = mapAnomalyQueryResponse({ count: 1, points: [{ date: "2026-06-18", lon_c: "102.2", lat_c: "23.2", diff_max: "3.8", consec_days: 2, area_km2: "1.131" }] })
    expect(result.features[0]).toMatchObject({ geometry: { coordinates: [102.2, 23.2] }, properties: { date: "2026-06-18", diff_max: 3.8, tempDiff: 3.8, area_km2: 1.131, areaM2: 1131000, consec_days: 2, durationDays: 2, idx: 1 } })
  })

  it("filters bbox results back to an irregular drawn polygon", () => {
    const points = [{ lon: 1, lat: 1 }, { lon: 9, lat: 9 }]
    const ring: [number, number][] = [[0, 0], [10, 0], [0, 10], [0, 0]]
    expect(filterAnomalyPointsByRing(points, ring)).toEqual([{ lon: 1, lat: 1 }])
  })
})
