export type CatalogLayerNode = Record<string, any> & {
  id: string | number
  key?: string | number
  title?: string
  name?: string
  children?: CatalogLayerNode[]
}

const CATALOGS = [
  ["satellite", "卫星遥感基础产品"],
  ["thermal", "热红外遥感数据"],
  ["anomaly", "卫星遥感异常监测产品"],
  ["geo", "基础地理信息"],
  ["risk", "地震风险区域监测产品"],
  ["loss", "地震灾害损失评估产品"],
  ["external", "其他遥感影像"],
  ["other", "其他系统图层"]
] as const

const GEO_SECTIONS = [
  ["population", "人口分布"],
  ["economy", "经济分布"],
  ["seismic-capacity", "房屋抗震能力"],
  ["roads", "道路中心线"],
  ["faults", "中国活动断层线分布"],
  ["admin", "行政区划"],
  ["geo-other", "其他基础地理信息"]
] as const

const LOSS_SECTIONS = [
  ["events", "地震事件与震中"],
  ["impact", "地震影响范围"],
  ["building-damage", "房屋损毁"],
  ["casualties", "人口伤亡"],
  ["economic-loss", "经济损失"],
  ["road-damage", "道路损毁"],
  ["secondary", "次生灾害"]
] as const

const DISSOLVE_IDS = new Set(["100", "70", "41", "101", "102", "103", "90", "4120", "1020", "7070"])

const SHEET_LEAF_ORDER = ["居民地注记", "居民地点", "居民地面", "水系线", "水系面", "铁路", "公路", "行政区界线", "行政区面"]

const VIRTUAL_PREFIX = "__catalog_"

export function isVirtualCatalogNode(node: any): boolean {
  return node?.virtualCatalog === true
}

function text(node: any): string {
  return String(node?.title || node?.name || "")
}

function cloneNode(node: CatalogLayerNode, overrides: Partial<CatalogLayerNode> = {}): CatalogLayerNode {
  const children = Array.isArray(node.children) ? node.children.map((child) => cloneNode(child)) : []
  const { _getParent, ...rest } = node as any
  return { ...rest, children, ...overrides }
}

function virtualNode(id: string, title: string, children: CatalogLayerNode[]): CatalogLayerNode {
  return {
    id: `${VIRTUAL_PREFIX}${id}`,
    key: `${VIRTUAL_PREFIX}${id}`,
    title,
    name: title,
    group: true,
    open: true,
    disabled: true,
    disableCheckbox: true,
    virtualCatalog: true,
    children
  }
}

function classify(node: CatalogLayerNode): string {
  const id = String(node?.id ?? "")
  const name = text(node)
  if (id === "90" || id === "4110" || /热红外|地温|气象遥感|亮温|OLR|向外长波/i.test(name)) { return "thermal" }
  if (id === "70" || id === "7060" || id === "50" || /异常|宏观异常|热异常/i.test(name)) { return "anomaly" }
  if (id === "60" || /风险监测|地表形变|地质灾害风险|隐患区域|准三维形变/i.test(name)) { return "risk" }
  if (id === "80" || id === "103" || /灾害评估|损毁|脆弱性|烈度|震中/i.test(name)) { return "loss" }
  if (id === "101" || id === "102" || id === "1020" || id === "7070" || /基础地理|行政区划|活动断层|图幅|道路中心线|人口|GDP|经济分布/i.test(name)) { return "geo" }
  if (id === "91" || /卫星地面站|基础影像产品|高精度光学/i.test(name)) { return "satellite" }
  if (id === "41" || id === "4120") { return "geo" }
  if (id === "4130" || id === "4140" || id === "4150" || /光学|SAR|Maxar|OpenAerial/i.test(name)) { return "external" }
  return "other"
}

function renameKnownNode(node: CatalogLayerNode): CatalogLayerNode {
  const id = String(node?.id ?? "")
  if (id === "7060" || /热异常时空演化|宏观异常时空演化趋势/i.test(text(node))) {
    return cloneNode(node, { title: "中短期宏观异常分析时空演化趋势", name: "中短期宏观异常分析时空演化趋势" })
  }
  return cloneNode(node)
}

function isEvolutionNode(node: CatalogLayerNode): boolean {
  const id = String(node?.id ?? "")
  return id === "7060" || /热异常时空演化|宏观异常时空演化|中短期宏观异常/.test(text(node))
}

function sheetLeafRank(node: CatalogLayerNode): number {
  const index = SHEET_LEAF_ORDER.indexOf(text(node))
  return index === -1 ? SHEET_LEAF_ORDER.length : index
}

function reorderSheetLeaves(node: CatalogLayerNode): CatalogLayerNode {
  const copy = cloneNode(node)
  if (Array.isArray(copy.children) && copy.children.length > 1) {
    copy.children = copy.children
      .map((child, index) => ({ child, index }))
      .sort((a, b) => {
        const rank = sheetLeafRank(a.child) - sheetLeafRank(b.child)
        return rank === 0 ? a.index - b.index : rank
      })
      .map((item) => item.child)
  }
  return copy
}

function thermalRank(node: CatalogLayerNode): number {
  const name = text(node)
  if (/气象/.test(name)) { return 0 }
  if (/地温|地表温度/.test(name)) { return 1 }
  if (/亮温/.test(name)) { return 2 }
  if (/OLR|向外长波/.test(name)) { return 3 }
  return 9
}

function sectionsOf(prefix: string, defs: ReadonlyArray<readonly [string, string]>, buckets: Map<string, CatalogLayerNode[]>): CatalogLayerNode[] {
  return defs.flatMap(([id, title]) => {
    const children = buckets.get(id) || []
    if (!children.length) {
      return []
    }
    // A single leaf that already uses the section title stays in place, so the row is not repeated.
    if (children.length === 1 && text(children[0]) === title) {
      return children
    }
    return [virtualNode(`${prefix}_${id}`, title, children)]
  })
}

function pushBucket(buckets: Map<string, CatalogLayerNode[]>, key: string, node: CatalogLayerNode) {
  const list = buckets.get(key) || []
  list.push(node)
  buckets.set(key, list)
}

export function buildLayerCatalogTree(nodes: CatalogLayerNode[]): CatalogLayerNode[] {
  const imports: CatalogLayerNode[] = []
  const results: CatalogLayerNode[] = []
  const system: CatalogLayerNode[] = []

  nodes.forEach((node) => {
    const id = String(node?.id ?? "")
    const title = text(node)
    if (id === "__import_root__" || id.startsWith("eoapi_group_") || title.startsWith("导入:") || title.startsWith("导入 /")) {
      if (id === "__import_root__") {
        imports.push(...(node.children || []).map((child) => cloneNode(child)))
      } else {
        imports.push(cloneNode(node))
      }
    } else if (id === "__result_root__" || id.startsWith("myrepo_group_") || title.startsWith("我的仓库") || title.startsWith("数据集成果")) {
      if (id === "__result_root__") {
        results.push(...(node.children || []).map((child) => cloneNode(child)))
      } else {
        results.push(cloneNode(node))
      }
    } else if (id === "__system_root__") {
      ;(node.children || []).forEach((child) => system.push(child))
    } else {
      system.push(node)
    }
  })

  const grouped = new Map<string, CatalogLayerNode[]>()
  const geo = new Map<string, CatalogLayerNode[]>()
  const loss = new Map<string, CatalogLayerNode[]>()
  const thermal: CatalogLayerNode[] = []
  const evolution: CatalogLayerNode[] = []
  const anomalyResults: CatalogLayerNode[] = []
  const sheets: CatalogLayerNode[] = []
  const geoOtherRest: CatalogLayerNode[] = []

  const addCategory = (category: string, node: CatalogLayerNode) => pushBucket(grouped, category, node)

  const placeKnown = (node: CatalogLayerNode): boolean => {
    const id = String(node?.id ?? "")
    const name = text(node)
    const copy = cloneNode(node)
    if (id === "412002" || /人口分布|人口格网|全国人口/.test(name)) {
      pushBucket(geo, "population", copy)
      return true
    }
    if (id === "412001" || /经济分布|GDP格网|全国GDP/.test(name)) {
      pushBucket(geo, "economy", copy)
      return true
    }
    if (id === "802002" || id === "802006" || /房屋抗震|抗震能力|抗震脆弱性/.test(name)) {
      pushBucket(geo, "seismic-capacity", copy)
      return true
    }
    if (id === "1023" || name === "道路中心线") {
      pushBucket(geo, "roads", copy)
      return true
    }
    if (id === "101001" || /活动断层/.test(name)) {
      pushBucket(geo, "faults", copy)
      return true
    }
    if (id === "707001" || /国界|省级行政区划界线/.test(name)) {
      pushBucket(geo, "admin", copy)
      return true
    }
    if (id === "1021" || id === "1022" || /图幅/.test(name)) {
      sheets.push(reorderSheetLeaves(node))
      return true
    }
    if (id === "802004" || /观测台站|地震台站/.test(name)) {
      geoOtherRest.push(copy)
      return true
    }
    if (id === "801001" || /历史地震|近期地震|地震目录|震中/.test(name)) {
      pushBucket(loss, "events", copy)
      return true
    }
    if (id === "8050" || /烈度|影响范围/.test(name)) {
      pushBucket(loss, "impact", copy)
      return true
    }
    if (id === "802001" || id === "802005" || /房屋损毁/.test(name)) {
      pushBucket(loss, "building-damage", copy)
      return true
    }
    if (id === "802003" || /道路损毁/.test(name)) {
      pushBucket(loss, "road-damage", copy)
      return true
    }
    if (/人口伤亡/.test(name)) {
      pushBucket(loss, "casualties", copy)
      return true
    }
    if (/经济损失/.test(name)) {
      pushBucket(loss, "economic-loss", copy)
      return true
    }
    if (/次生灾害/.test(name)) {
      pushBucket(loss, "secondary", copy)
      return true
    }
    if (isEvolutionNode(node)) {
      evolution.push(renameKnownNode(node))
      return true
    }
    if (/气象|地温|地表温度|亮温|向外长波|^OLR$/i.test(name)) {
      thermal.push(copy)
      return true
    }
    return false
  }

  const placeByCatalog = (node: CatalogLayerNode) => {
    const category = classify(node)
    if (category === "geo") {
      geoOtherRest.push(cloneNode(node))
      return
    }
    if (category === "loss") {
      pushBucket(loss, "impact", cloneNode(node))
      return
    }
    if (category === "thermal") {
      thermal.push(cloneNode(node))
      return
    }
    if (category === "anomaly") {
      anomalyResults.push(cloneNode(node))
      return
    }
    addCategory(category, cloneNode(node))
  }

  const placeSystemNode = (node: CatalogLayerNode) => {
    const id = String(node?.id ?? "")
    if (DISSOLVE_IDS.has(id)) {
      ;(node.children || []).forEach((child) => placeSystemNode(child))
      return
    }
    if (placeKnown(node)) {
      return
    }
    placeByCatalog(node)
  }

  system.forEach((node) => placeSystemNode(node))

  sheets.sort((a, b) => text(a).localeCompare(text(b), "zh"))
  ;[...sheets, ...geoOtherRest].forEach((node) => pushBucket(geo, "geo-other", node))
  thermal.sort((a, b) => thermalRank(a) - thermalRank(b))

  const catalogs = new Map<string, CatalogLayerNode[]>()
  const geoNodes = sectionsOf("geo", GEO_SECTIONS, geo)
  const lossNodes = sectionsOf("loss", LOSS_SECTIONS, loss)
  if (geoNodes.length) { catalogs.set("geo", geoNodes) }
  if (lossNodes.length) { catalogs.set("loss", lossNodes) }
  if (thermal.length) { catalogs.set("thermal", thermal) }
  const anomalyNodes: CatalogLayerNode[] = []
  if (anomalyResults.length) { anomalyNodes.push(virtualNode("anomaly_results", "异常监测结果", anomalyResults)) }
  anomalyNodes.push(...evolution)
  if (anomalyNodes.length) { catalogs.set("anomaly", anomalyNodes) }
  grouped.forEach((children, id) => catalogs.set(id, children))

  const systemChildren: CatalogLayerNode[] = []
  CATALOGS.forEach(([id, title]) => {
    const children = catalogs.get(id) || []
    if (children.length) { systemChildren.push(virtualNode(id, title, children)) }
  })

  const output: CatalogLayerNode[] = []
  if (imports.length) { output.push(virtualNode("imports", "导入图层", imports)) }
  if (results.length) { output.push(virtualNode("results", "成果图层", results)) }
  if (systemChildren.length) { output.push(virtualNode("system", "系统图层", systemChildren)) }
  return output
}
