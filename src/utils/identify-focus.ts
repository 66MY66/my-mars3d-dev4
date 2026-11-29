export type IdentifyFocusAction = "focus" | "restore"

export function getIdentifyFocusAction(category: string, currentIdx: number | null, nextIdx: number, source: "map" | "list" = "map"): IdentifyFocusAction {
  return source === "map" && category === "precursor" && currentIdx === nextIdx ? "restore" : "focus"
}
