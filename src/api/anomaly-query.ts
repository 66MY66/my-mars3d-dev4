import axios from "axios"

export type LonLat = [number, number]
export type AnomalyQueryPoint = { lon: number; lat: number; date: string; diff_max: number; consec_days: number; durationDays: number; area_km2: number; areaM2: number; idx: number }
export type AnomalyQueryGeoJSON = { type: "FeatureCollection"; features: Array<{ type: "Feature"; geometry: { type: "Point"; coordinates: LonLat }; properties: AnomalyQueryPoint }> }

export function buildAnomalyQueryPayload(ring: LonLat[]) {
  const longitudes = ring.map(([lon]) => lon).filter(Number.isFinite)
  const latitudes = ring.map(([, lat]) => lat).filter(Number.isFinite)
  if (!longitudes.length || !latitudes.length) { throw new Error("分析区域坐标无效") }
  return { max_lon: Math.max(...longitudes), max_lat: Math.max(...latitudes), min_lon: Math.min(...longitudes), min_lat: Math.min(...latitudes) }
}

function numeric(value: unknown, field: string) {
  const n = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(n)) { throw new Error(`${field}必须是数字`) }
  return n
}

export function mapAnomalyQueryResponse(raw: unknown): AnomalyQueryGeoJSON {
  const body = raw as { count?: unknown; points?: unknown }
  if (!body || !Array.isArray(body.points)) { throw new Error("异常点查询响应格式无效") }
  const features = body.points.map((value: any, index) => {
    if (!value || typeof value.date !== "string") { throw new Error("异常点日期无效") }
    const lon = numeric(value.lon_c, "lon_c")
    const lat = numeric(value.lat_c, "lat_c")
    return {
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [lon, lat] as LonLat },
      properties: { idx: index + 1, title: `异常点${index + 1}`, time: value.date, diff_max: numeric(value.diff_max, "diff_max"), tempDiff: numeric(value.diff_max, "diff_max"), area_km2: numeric(value.area_km2, "area_km2"), areaM2: numeric(value.area_km2, "area_km2") * 1_000_000, consec_days: numeric(value.consec_days, "consec_days"), durationDays: numeric(value.consec_days, "consec_days"), lon, lat, date: value.date }
    }
  })
  return { type: "FeatureCollection", features }
}

export async function queryAnomalyPoints(ring: LonLat[]) {
  const response = await axios.post("/api/r/anomaly_query", buildAnomalyQueryPayload(ring), { timeout: 300_000 })
  return mapAnomalyQueryResponse(response.data)
}

function pointInRing(point: { lon: number; lat: number }, ring: LonLat[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    const intersects = (yi > point.lat) !== (yj > point.lat) && point.lon < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi
    if (intersects) { inside = !inside }
  }
  return inside
}

export function filterAnomalyPointsByRing(points: Array<{ lon: number; lat: number }>, ring: LonLat[]) {
  if (ring.length < 3) { return points }
  return points.filter((point) => pointInRing(point, ring))
}

export function filterAnomalyGeoJSONByRing(result: AnomalyQueryGeoJSON, ring: LonLat[]): AnomalyQueryGeoJSON {
  if (ring.length < 3) { return result }
  return { ...result, features: result.features.filter((feature) => pointInRing({ lon: feature.geometry.coordinates[0], lat: feature.geometry.coordinates[1] }, ring)) }
}
