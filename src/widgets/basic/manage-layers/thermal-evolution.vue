<template>
  <div v-show="visible !== false" class="thermal-evolution-panel">
    <div class="panel-header">
      <span class="title">热异常时空演化分析</span>
    </div>
    <div class="panel-content">
      <div class="control-item">
        <span class="label">开始日期:</span>
        <mars-date-picker v-model:value="startTime" format="YYYY-MM-DD" :allowClear="false" :disabled-date="disableStartDate" />
      </div>
      <div class="control-item">
        <span class="label">结束日期:</span>
        <mars-date-picker v-model:value="endTime" format="YYYY-MM-DD" :allowClear="false" :disabled-date="disableEndDate" />
      </div>
      <div v-if="isLoading" class="status-text">Loading thermal timeline…</div>
      <div v-else-if="loadError" class="status-text error-text">{{ loadError }}</div>
      <div class="control-item">
        <span class="label">演化进度:</span>
        <div class="timeline-wrapper">
          <mars-icon
            :icon="isPlaying ? 'pause-one' : 'play'"
            class="play-btn"
            width="20"
            color="#fff"
            @click="togglePlay"
          />
          <mars-slider
            v-model:value="progress"
            :min="0"
            :max="maxFrameIndex"
            :step="1"
            class="timeline-slider"
          />
          <span class="progress-text">{{ currentDate || "无观测数据" }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onUnmounted, watch } from "vue"
import dayjs from "dayjs"
import * as mapWork from "./thermal-map"
import { isThermalDateDisabled, isThermalDateRangeValid } from "./thermal-date"
import useLifecycle from "@mars/common/uses/use-lifecycle"

useLifecycle(mapWork)

const props = defineProps<{ visible?: boolean }>()
const startTime = ref(dayjs("2021-05-01"))
const endTime = ref(dayjs("2026-12-31"))
const progress = ref(0)
const dates = ref<string[]>([])
const isPlaying = ref(false)
const isLoading = ref(false)
const loadError = ref("")
const dataStart = ref("")
const dataEnd = ref("")
let timer: any = null

const maxFrameIndex = computed(() => Math.max(0, dates.value.length - 1))

watch(
  [startTime, endTime],
  async () => {
    if (!isThermalDateRangeValid(startTime.value, endTime.value)) {
      dates.value = []
      loadError.value = "开始日期不能晚于结束日期"
      mapWork.clearThermalLayer()
      return
    }
    isLoading.value = true
    loadError.value = ""
    try {
      const result = await mapWork.loadRealThermalData(
        dayjs(startTime.value).format("YYYY-MM-DD"),
        dayjs(endTime.value).format("YYYY-MM-DD")
      )
      dataStart.value = result.startDate
      dataEnd.value = result.endDate
      dates.value = mapWork.getThermalDates()
      progress.value = 0
      if (!dates.value.length) {
        loadError.value = "所选日期范围内暂无观测数据"
        mapWork.clearThermalLayer()
      } else {
        mapWork.updateThermalLayer(0)
      }
    } catch (err) {
      dates.value = []
      mapWork.clearThermalLayer()
      loadError.value = "热异常时间轴加载失败，请稍后重试"
      console.error("Failed to load real thermal evolution data", err)
    } finally {
      isLoading.value = false
    }
  },
  { immediate: true }
)

watch(() => props.visible, (visible) => {
  if (visible === false) {
    stopAnimation()
    mapWork.clearThermalLayer()
  } else if (visible && dates.value.length) {
    mapWork.updateThermalLayer(progress.value)
  }
})

const disableStartDate = (value: any) => value && isThermalDateDisabled(value, dataStart.value, dataEnd.value, endTime.value)
const disableEndDate = (value: any) => Boolean(value && (isThermalDateDisabled(value, dataStart.value, dataEnd.value, undefined) || value.isBefore(startTime.value, "day")))

const currentDate = computed(() => {
  if (!dates.value.length) {
    return ""
  }
  const idx = Math.max(0, Math.min(Math.floor(progress.value), dates.value.length - 1))
  return dates.value[idx] || ""
})

watch(progress, (val) => {
  mapWork.updateThermalLayer(Math.floor(val))
})

const togglePlay = () => {
  isPlaying.value = !isPlaying.value
  if (isPlaying.value) {
    startAnimation()
  } else {
    stopAnimation()
  }
}

const startAnimation = () => {
  stopAnimation()
  const step = () => {
    if (!isPlaying.value) {
      return
    }
    if (progress.value >= maxFrameIndex.value) {
      progress.value = 0
    } else {
      progress.value = progress.value + 1
    }
    timer = setTimeout(step, 500)
  }
  timer = setTimeout(step, 500)
}

const stopAnimation = () => {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

onUnmounted(() => {
  stopAnimation()
})
</script>

<style lang="less" scoped>
.thermal-evolution-panel {
  position: absolute;
  bottom: 50px;
  left: 20%;
  right: 20%;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  padding: 10px 20px;
  color: #fff;
  z-index: 999;
}

.panel-header {
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 5px;
  .title {
    font-size: 16px;
    font-weight: bold;
  }
}

.panel-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-item {
  display: flex;
  align-items: center;
  gap: 10px;

  .label {
    min-width: 70px;
  }
}

.timeline-wrapper {
  display: flex;
  align-items: center;
  flex: 1;
  gap: 10px;

  .play-btn {
    cursor: pointer;
    &:hover {
      opacity: 0.8;
    }
  }

  .timeline-slider {
    flex: 1;
  }

  .progress-text {
    min-width: 100px;
    text-align: right;
    font-family: monospace;
  }
}

.status-text {
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  padding-left: 80px;
}

.error-text {
  color: #ffb3b3;
}
</style>
