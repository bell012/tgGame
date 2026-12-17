<template>
  <!-- 订单表格容器 -->
  <div class="overflow-hidden rounded-lg lg:rounded-[10px]">
    <!-- 表格表头 -->
    <div
      class="bg-bg-3 text-[14px] max-lg:leading-5 font-bold text-text-1 max-lg:min-h-12 max-lg:rounded-lg lg:h-[58px] lg:bg-bg-4 lg:px-6"
      :class="WALLET_TABLE_GRID_CLASS"
    >
      <!-- 类型表头 -->
      <div class="flex items-center">{{ t('wallet.myOrdersPage.table.type') }}</div>
      <!-- 时间表头 -->
      <div class="flex items-center max-lg:justify-center max-lg:text-center">
        {{ t('wallet.myOrdersPage.table.time') }}
      </div>
      <!-- 金额表头 -->
      <div class="flex items-center max-lg:justify-center max-lg:text-center">
        {{ t('wallet.myOrdersPage.table.amount') }}
      </div>
      <!-- 状态表头 -->
      <div class="flex items-center justify-end">{{ t('wallet.myOrdersPage.table.status') }}</div>
    </div>

    <!-- 表格数据区域 -->
    <template v-if="viewState === 'table'">
      <!-- 表格数据行 -->
      <button
        v-for="item in rows"
        :key="item.id"
        type="button"
        class="w-full border-b border-opacity-5 text-left text-[14px] max-lg:min-h-14 max-lg:py-1 lg:h-[74px] lg:px-6"
        :class="WALLET_TABLE_GRID_CLASS"
        @click="$emit('row-click', item)"
      >
        <!-- 类型单元格 -->
        <div class="flex items-center font-[700] text-text-1">{{ item.type }}</div>
        <!-- 时间单元格 -->
        <div
          class="flex items-center text-text-2 max-lg:justify-center max-lg:text-center max-lg:font-bold"
        >
          {{ item.time }}
        </div>
        <!-- 金额单元格 -->
        <div
          class="flex items-center font-[700] text-text-1 max-lg:justify-center max-lg:text-center"
        >
          {{ item.amount }}
        </div>
        <!-- 状态单元格 -->
        <div class="flex items-center justify-end font-[700]">
          <span :class="item.statusClass">{{ item.status }}</span>
          <span class="ml-2 text-[14px] text-text-3">›</span>
        </div>
      </button>
    </template>

    <!-- 空状态区域 -->
    <div v-else class="flex h-[520px] flex-col items-center justify-center text-center">
      <!-- 空状态 -->
      <ThemedEmptyState
        :dark-image="defaultImgDark"
        :light-image="defaultImgLight"
        :image-alt="t('common.noData')"
        :message="t('common.noData')"
        container-class="mt-0"
        image-class="mb-2.5 h-[200px] w-auto"
        text-class="mb-5 text-text-1 text-sm font-[700]"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { WALLET_TABLE_GRID_CLASS } from '../shared'
import { useI18n } from 'vue-i18n'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'

type ViewState = 'table' | 'empty'

type OrderRow = {
  id: string
  type: string
  time: string
  amount: string
  status: string
  statusClass: string
}

defineProps<{
  viewState: ViewState
  rows: readonly OrderRow[]
  emptyImg: string
}>()

const { t } = useI18n()

defineEmits<{
  (event: 'row-click', row: OrderRow): void
}>()
</script>
