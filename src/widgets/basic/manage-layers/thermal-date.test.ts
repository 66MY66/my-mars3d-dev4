import dayjs from "dayjs"
import { describe, expect, it } from "vitest"
import { isThermalDateRangeValid, isThermalDateDisabled } from "./thermal-date"

describe("thermal date constraints", () => {
  it("rejects a start date after the end date", () => {
    expect(isThermalDateRangeValid(dayjs("2026-08-01"), dayjs("2026-07-01"))).toBe(false)
  })

  it("disables dates outside the data range and the opposite bound", () => {
    expect(isThermalDateDisabled(dayjs("2020-12-31"), "2021-01-01", "2026-12-31")).toBe(true)
    expect(isThermalDateDisabled(dayjs("2026-01-01"), "2021-01-01", "2025-12-31")).toBe(true)
    expect(isThermalDateDisabled(dayjs("2024-01-01"), "2021-01-01", "2026-12-31")).toBe(false)
  })
})
