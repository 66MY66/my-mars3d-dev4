import type { Dayjs } from "dayjs"

export function isThermalDateRangeValid(start: Dayjs, end: Dayjs): boolean {
  return !start.isAfter(end, "day")
}

export function isThermalDateDisabled(value: Dayjs, min?: string, max?: string, opposite?: Dayjs): boolean {
  if (min && value.isBefore(min, "day")) { return true }
  if (max && value.isAfter(max, "day")) { return true }
  return !!opposite && value.isAfter(opposite, "day")
}
