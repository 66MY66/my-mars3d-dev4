<template>
  <div class="satellite-catalog-page">
    <div class="content-header">
      <div class="header-text">
        <div class="page-label">卫星遥感数据管理子系统 · 数据目录管理</div>
      </div>
      <div class="header-actions">
        <a-button type="primary" @click="showCreateDialog">
          <FolderAddOutlined />
          创建目录
        </a-button>
        <a-button @click="showAssociateDialog">
          <LinkOutlined />
          关联元数据
        </a-button>
        <a-button @click="refreshData">
          <ReloadOutlined />
          刷新
        </a-button>
      </div>
    </div>

    <!-- 统计信息 -->
    <a-row :gutter="16" style="margin-bottom: 16px">
      <a-col :span="6">
        <a-card>
          <a-statistic title="目录总数" :value="statistics.totalCatalogs">
            <template #prefix>📁</template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="关联元数据" :value="statistics.totalMetadata">
            <template #prefix>📄</template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="关联率" :value="statistics.associationRate" suffix="%">
            <template #prefix>✅</template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic
            title="未关联数据"
            :value="statistics.unassociatedCount"
            :value-style="{ color: '#faad14' }"
          >
            <template #prefix>⚠️</template>
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <!-- 主内容区 -->
    <a-row class="catalog-main-row" :gutter="16">
      <!-- 左侧：三级目录树 -->
      <a-col :span="9">
        <a-card title="📂 目录结构" class="catalog-tree-card" :bordered="false">
          <template #extra>
            <a-button size="small" type="link" @click="toggleExpandAll">
              {{ allExpanded ? "收起全部" : "展开全部" }}
            </a-button>
          </template>
          <div class="catalog-tree-scroll">
            <a-tree
              v-model:expanded-keys="expandedKeys"
              :tree-data="catalogTree"
              :selected-keys="selectedKeys"
              @select="handleNodeSelect"
            >
              <template #title="node">
                <span class="tree-node-title">
                  <FolderOpenOutlined
                    v-if="node.level === 1"
                    :style="{ color: getCategoryColor(node), marginRight: '6px' }"
                  />
                  <FolderOutlined
                    v-else-if="node.level === 2"
                    :style="{ color: getCategoryColor(node), marginRight: '6px' }"
                  />
                  <DatabaseOutlined
                    v-else
                    style="color: #8c8c8c; margin-right: 6px"
                  />
                  <span :class="{ 'tree-root-label': node.level === 1 }">{{ node.title }}</span>
                  <span v-if="node.isCategory" class="tree-sub-count">
                    ({{ node.childCatalogCount || 0 }}类)
                  </span>
                  <a-tag :color="getNodeTagColor(node)" style="margin-left: 6px">
                    {{ node.count || 0 }}
                  </a-tag>
                </span>
              </template>
            </a-tree>
          </div>
        </a-card>
      </a-col>

      <!-- 右侧：目录详情与关联数据 -->
      <a-col :span="15">
        <a-card v-if="currentCatalog" class="catalog-panel-card" :bordered="false">
          <template #title>
            <InfoCircleOutlined /> 目录详情
          </template>

          <a-descriptions :column="2" bordered>
            <a-descriptions-item label="目录ID">{{ currentCatalog.key }}</a-descriptions-item>
            <a-descriptions-item label="目录名称">{{ currentCatalog.title }}</a-descriptions-item>
            <a-descriptions-item label="层级">{{ getLevelName(currentCatalog.level) }}</a-descriptions-item>
            <a-descriptions-item label="关联元数据数">{{ currentCatalog.count || 0 }}</a-descriptions-item>
            <a-descriptions-item v-if="currentCatalog.isCategory" label="包含数据目录">
              {{ currentCatalog.childCatalogCount || 0 }} 个
            </a-descriptions-item>
            <a-descriptions-item v-if="currentCatalog.isCategory" label="分类路径">
              {{ currentCatalog.categoryPath || currentCatalog.title }}
            </a-descriptions-item>
            <a-descriptions-item v-if="!currentCatalog.isCategory" label="所属分类">
              {{ currentCatalog.categoryPath || "—" }}
            </a-descriptions-item>
            <a-descriptions-item v-if="!currentCatalog.isCategory" label="目录说明">
              {{ currentCatalog.description || "—" }}
            </a-descriptions-item>
          </a-descriptions>

          <!-- 关联的元数据列表 -->
          <div class="metadata-section">
            <div style="margin-bottom: 16px; display: flex; justify-content: space-between">
              <h3>📄 关联元数据列表</h3>
              <a-button size="small" type="primary" @click="showAssociateDialog">添加关联</a-button>
            </div>

            <div class="metadata-table-scroll">
              <a-table
                :columns="metadataColumns"
                :data-source="associatedMetadata"
                :pagination="paginationConfig"
                :loading="loading"
                row-key="metadataId"
                size="small"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'dataName'">
                    <span class="metadata-ellipsis">{{ metadataDisplayName(record) }}</span>
                  </template>
                  <template v-else-if="column.key === 'dataType'">
                    <a-tag :color="record.dataType === '光学' ? 'green' : 'orange'">
                      {{ record.dataType }}
                    </a-tag>
                  </template>
                  <template v-else-if="column.key === 'description'">
                    <a-tooltip v-if="metadataDescription(record)" placement="topLeft" :title="metadataDescription(record)">
                      <span class="metadata-description">{{ metadataDescription(record) }}</span>
                    </a-tooltip>
                    <span v-else class="metadata-description-empty">—</span>
                  </template>
                  <template v-else-if="column.key === 'operation'">
                    <a @click="viewMetadataDetail(record)">查看</a>
                    <a-divider type="vertical" />
                    <a style="color: #f5222d" @click="removeAssociation(record)">解除关联</a>
                  </template>
                </template>
              </a-table>
            </div>
          </div>
        </a-card>

        <a-empty v-else description="请从左侧选择一个目录查看详情" />
      </a-col>
    </a-row>

    <!-- 创建目录对话框 -->
    <a-modal
      title="创建目录"
      :open="dialogVisible"
      :confirm-loading="confirmLoading"
      @ok="handleSaveCatalog"
      @cancel="dialogVisible = false"
    >
      <a-form
        ref="catalogFormRef"
        :model="catalogForm"
        :rules="catalogRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-item label="目录名称" name="name">
          <a-input v-model:value="catalogForm.name" placeholder="请输入目录名称" />
        </a-form-item>
        <a-form-item label="分类维度" name="dimension">
          <a-select v-model:value="catalogForm.dimension" placeholder="请选择分类维度">
            <a-select-option value="satellite">按卫星</a-select-option>
            <a-select-option value="sensor">按传感器</a-select-option>
            <a-select-option value="time">按时间</a-select-option>
            <a-select-option value="region">按区域</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="catalogForm.description" :rows="3" placeholder="请输入目录描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 关联元数据对话框 -->
    <a-modal
      title="关联元数据"
      :open="associateDialogVisible"
      :confirm-loading="confirmLoading"
      width="900px"
      @ok="handleAssociateMetadata"
      @cancel="associateDialogVisible = false"
    >
      <a-table
        :columns="availableMetadataColumns"
        :data-source="availableMetadata"
        :row-selection="rowSelection"
        row-key="metadataId"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'satellite'">
            <a-tag>{{ record.satellite }}</a-tag>
          </template>
          <template v-else-if="column.key === 'dataType'">
            <a-tag :color="record.dataType === '光学' ? 'green' : 'orange'">
              {{ record.dataType }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'associated'">
            <a-tag :color="record.associated ? 'default' : 'success'">
              {{ record.associated ? "已关联" : "未关联" }}
            </a-tag>
          </template>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script>
import { h } from "vue"
import { message, Modal, Statistic, Descriptions } from "ant-design-vue"
import {
  DatabaseOutlined,
  FolderAddOutlined,
  FolderOpenOutlined,
  FolderOutlined,
  LinkOutlined,
  ReloadOutlined,
  InfoCircleOutlined
} from "@ant-design/icons-vue"
import { buildCatalogTree, fromCatalog, fromMetadata, toCatalogPayload } from "../api/adapters"
import { catalogApi, metadataApi } from "../api/services"

const DEFAULT_ROOT_KEYS = []

export default {
  name: "SatelliteDataCatalogLayout",
  components: {
    DatabaseOutlined,
    FolderAddOutlined,
    FolderOpenOutlined,
    FolderOutlined,
    LinkOutlined,
    ReloadOutlined,
    InfoCircleOutlined,
    AStatistic: Statistic,
    ADescriptions: Descriptions,
    ADescriptionsItem: Descriptions.Item
  },
  data() {
    return {
      loading: false,
      confirmLoading: false,

      statistics: {
        totalCatalogs: 0,
        totalMetadata: 0,
        associationRate: 0,
        unassociatedCount: 0
      },

      catalogTree: [],
      expandedKeys: [...DEFAULT_ROOT_KEYS],
      selectedKeys: [],
      currentCatalog: null,

      associatedMetadata: [],
      metadataColumns: [
        { title: "元数据ID", dataIndex: "metadataId", key: "metadataId", width: 170 },
        { title: "数据名称", dataIndex: "title", key: "dataName", width: 170 },
        { title: "所属目录", dataIndex: "collectionId", key: "collectionId", width: 150 },
        { title: "数据类型", dataIndex: "dataType", key: "dataType", width: 90 },
        { title: "数据介绍", key: "description", width: 200 },
        { title: "关联时间", dataIndex: "associateTime", key: "associateTime", width: 160 },
        { title: "操作", key: "operation", width: 140 }
      ],

      paginationConfig: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        showQuickJumper: true,
        pageSizeOptions: ["10", "20", "50"]
      },

      dialogVisible: false,
      catalogForm: {
        name: "",
        dimension: "",
        description: ""
      },
      catalogRules: {
        name: [{ required: true, message: "请输入目录名称", trigger: "blur" }],
        dimension: [{ required: true, message: "请选择分类维度", trigger: "change" }]
      },

      associateDialogVisible: false,
      availableMetadata: [],
      selectedMetadataKeys: [],
      availableMetadataColumns: [
        { title: "元数据ID", dataIndex: "metadataId", key: "metadataId", width: 180 },
        { title: "卫星型号", dataIndex: "satellite", key: "satellite", width: 100 },
        { title: "传感器", dataIndex: "sensor", key: "sensor", width: 100 },
        { title: "数据类型", dataIndex: "dataType", key: "dataType", width: 100 },
        { title: "获取时间", dataIndex: "acquisitionTime", key: "acquisitionTime", width: 180 },
        { title: "关联状态", dataIndex: "associated", key: "associated", width: 100 }
      ]
    }
  },
  computed: {
    rowSelection() {
      return {
        selectedRowKeys: this.selectedMetadataKeys,
        onChange: this.onSelectChange
      }
    },
    allExpanded() {
      return this.expandedKeys.length > 0
    }
  },
  mounted() {
    this.loadCatalogs()
  },
  methods: {
    async loadCatalogs(showSuccess = false) {
      this.loading = true
      try {
        const page = await catalogApi.list({ pageNo: 1, pageSize: 1000 })
        const nodes = page.records.map(fromCatalog)
        this.catalogTree = buildCatalogTree(nodes)
        const rootNodes = nodes.filter((n) => n.level === 1)
        const uniqueItems = new Set()
        rootNodes.forEach((n) => (Array.isArray(n.itemIds) ? n.itemIds : []).forEach((id) => uniqueItems.add(id)))
        this.statistics.totalCatalogs = nodes.length
        this.statistics.totalMetadata = uniqueItems.size
        this.statistics.associationRate = this.statistics.totalMetadata > 0 ? 100 : 0
        this.statistics.unassociatedCount = 0

        const prevKey = this.currentCatalog?.key
        const nextNode = (prevKey && this.findNodeByKey(this.catalogTree, prevKey)) || this.findNodeByKey(this.catalogTree, "dir-sub-macro") || this.catalogTree[0]
        if (nextNode) {
          this.currentCatalog = nextNode
          this.selectedKeys = [nextNode.key]
          await this.loadAssociatedMetadata(nextNode)
        }
        if (showSuccess) { message.success("数据已刷新") }
      } catch (error) {
        message.error(error instanceof Error ? error.message : "目录数据加载失败")
      } finally {
        this.loading = false
      }
    },

    refreshData() {
      this.loadCatalogs(true)
    },

    toggleExpandAll() {
      if (this.allExpanded) {
        this.expandedKeys = [...DEFAULT_ROOT_KEYS]
        return
      }
      const keys = []
      const walk = (nodes) => {
        for (const n of nodes) {
          if (n.children && n.children.length > 0) {
            keys.push(n.key)
            walk(n.children)
          }
        }
      }
      walk(this.catalogTree)
      this.expandedKeys = keys
    },

    getCategoryColor(node) {
      const cat = String(node?.categoryKey || node?.key || "")
      if (cat.endsWith("-input")) { return "#1890ff" }
      if (cat === "dir-sub-bigdata") { return "#722ed1" }
      return "#52c41a"
    },

    getNodeTagColor(node) {
      if (node?.level === 1) {
        const cat = String(node?.categoryKey || node?.key || "")
        if (cat.endsWith("-input")) { return "blue" }
        if (cat === "dir-sub-bigdata") { return "purple" }
        return "green"
      }
      return Number(node?.count || 0) > 0 ? "cyan" : "default"
    },

    getLevelName(level) {
      const levelMap = {
        0: "根目录",
        1: "一级目录",
        2: "二级目录",
        3: "三级目录",
        4: "四级目录",
        5: "五级目录",
        6: "六级目录"
      }
      return levelMap[level] || `${level}级目录`
    },

    findNodeByKey(nodes, key) {
      for (const node of nodes) {
        if (node.key === key) {
          return node
        }
        if (node.children) {
          const found = this.findNodeByKey(node.children, key)
          if (found) {
            return found
          }
        }
      }
      return null
    },

    handleNodeSelect(selectedKeys) {
      if (selectedKeys.length > 0 && selectedKeys[0] !== "root") {
        const key = selectedKeys[0]
        const node = this.findNodeByKey(this.catalogTree, key)
        if (!node) {
          return
        }
        this.selectedKeys = selectedKeys
        this.currentCatalog = node
        this.loadAssociatedMetadata(node)
      }
    },

    async loadAssociatedMetadata(node = this.currentCatalog) {
      this.associatedMetadata = []
      this.paginationConfig.total = 0
      this.paginationConfig.current = 1
      if (!node) {
        return
      }
      this.loading = true
      try {
        const query = Array.isArray(node.itemIds)
          ? { itemIds: node.itemIds, collectionIds: node.collectionIds || [], pageNo: 1, pageSize: 1000 }
          : { collectionIds: node.collectionIds || [], pageNo: 1, pageSize: 1000 }
        const page = await metadataApi.list(query)
        this.associatedMetadata = page.records
        this.paginationConfig.total = page.total
        if (this.currentCatalog && this.currentCatalog.key === node.key && !node.isCategory) {
          this.currentCatalog.count = page.total
        }
      } catch (error) {
        message.error(error instanceof Error ? error.message : "关联元数据加载失败")
      } finally {
        this.loading = false
      }
    },

    showCreateDialog() {
      this.dialogVisible = true
    },

    async handleSaveCatalog() {
      try {
        await this.$refs.catalogFormRef.validate()
        this.confirmLoading = true
        const parent = this.currentCatalog?.isCategory ? null : this.currentCatalog
        await catalogApi.add(toCatalogPayload({
          ...this.catalogForm,
          parentId: parent?.id || "",
          level: Number(parent?.level ?? -1) + 1,
          dataCount: 0,
          status: "正常",
          isLeaf: true
        }))
        message.success("目录创建成功")
        this.dialogVisible = false
        this.$refs.catalogFormRef.resetFields()
        await this.loadCatalogs()
      } catch (error) {
        if (error instanceof Error) { message.error(error.message) }
      } finally {
        this.confirmLoading = false
      }
    },

    showAssociateDialog() {
      if (!this.currentCatalog) {
        message.warning("请先选择一个目录")
        return
      }
      if (this.currentCatalog.isCategory) {
        message.info("请选择具体的三级数据目录后再关联元数据")
        return
      }
      this.loadAvailableMetadata()
      this.associateDialogVisible = true
    },

    async loadAvailableMetadata() {
      try {
        const page = await metadataApi.list({ pageNo: 1, pageSize: 1000 })
        this.availableMetadata = page.records.map((record) => ({ ...fromMetadata(record), associated: false }))
      } catch (error) {
        message.error(error instanceof Error ? error.message : "元数据加载失败")
      }
    },

    onSelectChange(selectedRowKeys) {
      this.selectedMetadataKeys = selectedRowKeys
    },

    handleAssociateMetadata() {
      if (this.selectedMetadataKeys.length === 0) {
        message.warning("请选择要关联的元数据")
        return
      }
      message.info("项目一当前后端未提供目录与元数据关联接口")
    },

    metadataDisplayName(record) {
      const name = String(record?.title || record?.name || "").trim()
      return name || record?.metadataId || "—"
    },

    metadataDescription(record) {
      const raw = record?._raw?.properties?.description ?? record?.description
      return String(raw ?? "").trim()
    },

    viewMetadataDetail(record) {
      Modal.info({
        title: "元数据详情",
        content: () =>
          h("div", [
            h("p", [h("strong", "元数据ID："), record.metadataId]),
            h("p", [h("strong", "所属目录："), record.collectionId || "—"]),
            h("p", [h("strong", "卫星型号："), record.satellite]),
            h("p", [h("strong", "传感器："), record.sensor]),
            h("p", [h("strong", "数据类型："), record.dataType]),
            h("p", [h("strong", "关联时间："), record.associateTime || "—"])
          ]),
        okText: "关闭"
      })
    },

    removeAssociation() {
      Modal.confirm({
        title: "确定要解除该元数据的关联吗？",
        okText: "确定",
        okType: "danger",
        cancelText: "取消",
        onOk: () => message.info("项目一当前后端未提供解除关联接口")
      })
    }
  }
}
</script>

<style scoped lang="less">
.satellite-catalog-page {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  padding: 20px;
  background: #f0f2f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .content-header {
    flex: 0 0 auto;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    padding: 20px;
    background: white;
    border-radius: 4px;

    .header-text {
      .page-label {
        font-size: 20px;
        font-weight: 600;
        color: #1890ff;
      }
    }

    .header-actions {
      button {
        margin-left: 8px;
      }
    }
  }
}

.satellite-catalog-page > .ant-row:not(.catalog-main-row) {
  flex: 0 0 auto;
}

.catalog-main-row {
  flex: 1 1 0;
  min-height: 0;
  align-items: stretch;
  overflow: hidden;

  > .ant-col {
    display: flex;
    min-height: 0;
    height: 100%;
  }

  :deep(.ant-card) {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  :deep(.ant-card-head) {
    flex: 0 0 auto;
  }

  :deep(.ant-card-body) {
    min-height: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}

.catalog-tree-card {
  :deep(.ant-card-head-title) {
    overflow: visible;
    flex-shrink: 0;
  }
}

.catalog-tree-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow-x: auto;
  overflow-y: auto;
  padding-right: 4px;
}

.tree-node-title {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}

.tree-root-label {
  font-weight: 600;
}

.tree-sub-count {
  margin-left: 4px;
  font-size: 12px;
  color: #8c8c8c;
}

.catalog-panel-card {
  :deep(.ant-descriptions) {
    flex: 0 0 auto;
  }
}

.metadata-section {
  flex: 1 1 0;
  min-height: 0;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.metadata-table-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
}

.metadata-ellipsis {
  display: inline-block;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metadata-description {
  display: inline-block;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metadata-description-empty {
  color: #bfbfbf;
}
</style>
