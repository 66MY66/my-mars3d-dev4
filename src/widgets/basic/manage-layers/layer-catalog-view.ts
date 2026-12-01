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
  if (id === "90" || id === "4110" || /热红外|地温|气象遥感|亮温|OLR/i.test(name)) { return "thermal" }
  if (id === "70" || id === "7060" || id === "50" || /异常|宏观异常|热异常/i.test(name)) { return "anomaly" }
  if (id === "60" || /风险监测|地表形变风险|地质灾害风险/i.test(name)) { return "risk" }
  if (id === "80" || id === "103" || /灾害评估|损毁|脆弱性/i.test(name)) { return "loss" }
  if (id === "101" || id === "102" || id === "1020" || id === "7070" || /基础地理|行政区划|活动断层/i.test(name)) { return "geo" }
  if (id === "91" || /卫星地面站|基础影像产品/i.test(name)) { return "satellite" }
  if (id === "41" || id === "4120" || /人口|GDP|基础数据/i.test(name)) { return "geo" }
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

function addCategory(target: Map<string, CatalogLayerNode[]>, category: string, node: CatalogLayerNode) {
  const list = target.get(category) || []
  list.push(node)
  target.set(category, list)
}

function addSystemNode(target: Map<string, CatalogLayerNode[]>, source: CatalogLayerNode) {
  const id = String(source?.id ?? "")
  if (id === "70") {
    const children = Array.isArray(source.children) ? source.children : []
    if (children.length) {
      children.forEach((child) => addCategory(target, classify(child), renameKnownNode(child)))
      return
    }
  }
  if (id === "100") {
    const children = Array.isArray(source.children) ? source.children : []
    children.forEach((child) => addSystemNode(target, child))
    return
  }
  if (id === "41") {
    const children = Array.isArray(source.children) ? source.children : []
    if (!children.length) {
      addCategory(target, "geo", renameKnownNode(source))
      return
    }
    children.forEach((child) => addCategory(target, classify(child), renameKnownNode(child)))
    return
  }
  addCategory(target, classify(source), renameKnownNode(source))
}

export function buildLayerCatalogTree(nodes: CatalogLayerNode[]): CatalogLayerNode[] {
  const imports: CatalogLayerNode[] = []
  const results: CatalogLayerNode[] = []
  const system: CatalogLayerNode[] = []

  nodes.forEach((node) => {
    const id = String(node?.id ?? "")
    const title = text(node)
    if (id === "__import_root__" || id.startsWith("eoapi_group_") || title.startsWith("导入:")) {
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
  system.forEach((node) => addSystemNode(grouped, node))
  const output: CatalogLayerNode[] = []
  CATALOGS.forEach(([id, title]) => {
    const children = grouped.get(id) || []
    if (children.length) { output.push(virtualNode(id, title, children)) }
  })

  if (results.length) { output.push(virtualNode("results", "成果图层", results)) }
  if (imports.length) { output.push(virtualNode("imports", "导入图层", imports)) }
  return output
}
