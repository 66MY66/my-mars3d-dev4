import * as mars3d from "mars3d"
import { fetchThermalTimeline, type ThermalTimelineFrame } from "./assessment-api"

let map: mars3d.Map | null = null
let thermalLayer: mars3d.layer.XyzLayer | null = null

type ThermalFrame = ThermalTimelineFrame

const frames: ThermalFrame[] = []
let lastFrameIndex = -1

export function onMounted(mapInstance: mars3d.Map): void {
  map = mapInstance
  if (frames.length > 0) {
    updateThermalLayer(0)
  }
}

export function onUnmounted(): void {
  clearThermalLayer()
  map = null
}

export function clearThermalLayer(): void {
  if (map && thermalLayer) {
    map.removeLayer(thermalLayer, true)
  }
  thermalLayer = null
  lastFrameIndex = -1
}

export function updateThermalLayer(frameIndex: number): void {
  if (!map || frames.length === 0) {
    return
  }
  const safeIndex = Math.max(0, Math.min(Math.floor(frameIndex), frames.length - 1))
  if (safeIndex === lastFrameIndex && thermalLayer) {
    return
  }
  lastFrameIndex = safeIndex
  const frame = frames[safeIndex]
  if (thermalLayer) {
    map.removeLayer(thermalLayer, true)
  }
  thermalLayer = new mars3d.layer.XyzLayer({
    name: `热异常时空演化 ${frame.date}`,
    url: frame.tileUrl,
    show: true,
    opacity: 0.85
  })
  map.addLayer(thermalLayer)
}

export function getThermalDates(): string[] {
  return frames.map((f) => f.date)
}

export async function loadRealThermalData(startDate?: string, endDate?: string) {
  const data = await fetchThermalTimeline()
  frames.length = 0
  lastFrameIndex = -1
  data.frames.filter((f) => (!startDate || f.date >= startDate) && (!endDate || f.date <= endDate)).forEach((f) => frames.push(f))
  if (frames.length > 0) {
    updateThermalLayer(0)
  }
  return { startDate: data.startDate, endDate: data.endDate, totalFrames: frames.length, totalPoints: 0 }
}
