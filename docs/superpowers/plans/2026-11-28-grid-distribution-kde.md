# Grid Distribution KDE Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make population and economy statistics use distinct raster sources while sharing the same clipping, chart, and map-overlay workflow; replace the economy histogram with a spatial scatter/KDE view.

**Architecture:** Keep `loadGridDensityStatistics` as the shared raster-window and polygon-coverage pipeline. Select `population` or `gdp` at the card boundary, pass `selectedCells` to the chart model, and render both cards with the same grid overlay path while preserving source-specific units and colors.

**Tech Stack:** Vue 3, TypeScript, ECharts, GeoTIFF, Vitest.

**Spec:** User request: population and economy use different backend grids, but identical extraction and “上图展示” behavior; economy chart becomes a 2D scatter/KDE visualization.

## Global Constraints

- Population uses `GRID_DENSITY_SOURCES.population` / `pop2020_people_cog.tif`.
- Economy uses `GRID_DENSITY_SOURCES.gdp` / `gdp2020_value_cog.tif`.
- Both cards use the same drawn-ring coverage threshold and selected-cell pipeline.
- “上图展示” must use the selected cells from the same source as the card.
- No backend API or dependency change unless required by implementation evidence.

## Review Focus

- Population never reads GDP raster data.
- Economy never reads population raster data.
- Empty/no-data selections produce an empty chart and do not create an overlay.
- KDE remains bounded for large selections and does not perform unbounded pairwise work.
- Toggling either card on/off clears and rebuilds the same style of grid overlay.

### Task 1: Source selection and shared selected-cell contract

**Files:** `src/components/mars-work/mars-map.vue`, `src/utils/grid-density-statistics.test.ts`

- Add a failing test proving the card key maps to the correct dataset.
- Replace the hard-coded GDP dataset selection with card-specific selection.
- Keep both cards on the same `loadGridDensityStatistics` and `renderGridStatsOnMap` pipeline.

### Task 2: Economy spatial scatter/KDE chart model

**Files:** `src/utils/stats-chart-model.ts`, `src/utils/stats-chart-model.test.ts`

- Add a failing test for an economy option built from selected cells: scatter series, spatial value axes, and bounded KDE/heatmap data.
- Implement a bounded aggregation/KDE helper using selected-cell longitude/latitude/value data.
- Preserve tooltip access to GDP value, area, total, and cell coordinates.
- Leave population and other card chart behavior unchanged except for source correctness.

### Task 3: Wire chart input and consistent “上图展示” behavior

**Files:** `src/components/mars-work/mars-map.vue`, relevant tests if available.

- Pass `gridStatsResults.get(key)?.selectedCells` to the economy chart builder.
- Ensure population and economy both use their own selected cells for chart and overlay.
- Verify loading, empty, toggle-on, toggle-off, and ring-change paths.

### Task 4: Verification

- Run focused utility and component tests.
- Run `vue-tsc --noEmit --skipLibCheck`.
- Review the diff to ensure no unrelated files are changed.
