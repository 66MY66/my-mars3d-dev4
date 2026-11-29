import type { Dayjs } from "dayjs"

export function isThermalDateRangeValid(start: Dayjs, end: Dayjs): boolean {
  return !start.isAfter(end, "day")
}

export function getThermalDateBounds(dates: string[]): { start: string; end: string } {
  const normalized = dates.map((date) => String(date || "").slice(0, 10)).filter(Boolean).sort()
  return { start: normalized[0] || "", end: normalized.at(-1) || "" }
}

export function isThermalDateDisabled(value: Dayjs, min?: string, max?: string, opposite?: Dayjs): boolean {
  if (min && value.isBefore(min, "day")) { return true }
  if (max && value.isAfter(max, "day")) { return true }
  return !!opposite && value.isAfter(opposite, "day")
}
