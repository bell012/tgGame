<template>
  <div>
    <!-- H5 端页面容器 -->
    <div
      v-if="isReady && isMobile"
      class="min-h-svh overflow-x-clip bg-bg-1 sm:hidden [[data-ios-browser]_&]:relative"
    >
      <!-- H5 订单详情页面 -->
      <Transition :name="mobileOrderTransitionName" @leave="freezeLeavingOrderPage">
        <div
          v-if="selectedMobileOrder"
          key="mobile-order-detail"
          class="relative z-10 min-h-dvh bg-bg-1 [[data-ios-browser]_&]:min-h-screen"
        >
          <!-- H5 详情头部 -->
          <H5Header
            :class="{ 'sticky top-0 z-10': !isIosBrowser }"
            :fixed-top="isIosBrowser"
            :title="
              activeTopTab === 'deposits'
                ? t('wallet.myOrdersPage.depositDetails')
                : t('wallet.myOrdersPage.withdrawalDetails')
            "
            showSort
            :right-icon="CustomerServiceIcon"
            :disable-default-back="true"
            @sort="handleCustomerServiceClick"
            @back="handleBackFromDetail"
          />

          <OrderDetailScrollPanel
            document-scroll
            :order="selectedMobileOrder"
            :tab="activeTopTab"
            :order-type-icon-map="orderTypeIconMap"
            @copy-order-no="handleCopyOrderNo"
          />
        </div>

        <!-- H5 订单列表页面 -->
        <div v-else key="mobile-order-list" class="min-h-dvh bg-bg-1">
          <!-- H5 列表头部 -->
          <H5Header
            :class="{ 'sticky top-0 z-10': !isIosBrowser }"
            :fixed-top="isIosBrowser"
            :title="t('wallet.myOrders')"
            :show-sort="true"
            @sort="handleOpenMobileFilter"
          />

          <!-- H5 列表滚动区域 -->
          <div>
            <!-- H5 列表内容区域 -->
            <div class="px-3.5 pb-4 pt-3.5">
              <!-- H5 顶部切换栏 -->
              <WalletMobileSegmentedTabs
                :model-value="activeTopTab"
                wrapper-class="mb-3.5"
                :tabs="myOrdersMobileTabs"
                @update:model-value="handleTopTabChange($event as OrderTab)"
              />

              <!-- H5 请求错误状态 -->
              <div
                v-if="mobileError && mobileRows.length === 0"
                class="mt-[100px] flex flex-col items-center justify-center gap-3"
              >
                <!-- H5 请求错误文案 -->
                <p class="text-xs font-[500] text-secondary-4" @click="handleRetry">
                  {{ t('common.requestError') }}
                </p>
              </div>

              <!-- H5 空状态 -->
              <div
                v-else-if="!mobileLoading && mobileRows.length === 0"
                class="mt-[100px] flex flex-col items-center justify-center"
              >
                <!-- 空状态 -->
                <ThemedEmptyState
                  :dark-image="defaultImgDark"
                  :light-image="defaultImgLight"
                  :image-alt="t('common.noData')"
                  :message="t('common.noData')"
                  container-class="mt-0"
                  image-class="mb-2.5 h-[200px] w-auto"
                  text-class="mb-5 text-xs font-[500] text-text-1"
                />

                <!-- H5 空状态按钮 -->
                <button
                  class="flex h-[40px] w-[200px] items-center justify-center rounded-lg bg-theme-primary text-sm font-[700] text-text-4"
                  @click="handleStartPlaying"
                >
                  {{ t('betHistory.startPlaying') }}
                </button>
              </div>

              <!-- H5 订单列表 -->
              <div v-else class="flex flex-col gap-2.5">
                <!-- H5 订单卡片 -->
                <button
                  v-for="item in mobileRows"
                  :key="item.orderId"
                  type="button"
                  class="overflow-hidden rounded-[10px] bg-bg-2 text-left"
                  @click="handleMobileOrderClick(item)"
                >
                  <!-- H5 订单卡片顶部 -->
                  <div
                    class="flex items-center justify-between gap-3 border-b border-opacity-5 px-3.5 py-3"
                  >
                    <!-- H5 订单卡片顶部左侧 -->
                    <div class="flex min-w-0 items-center gap-2.5">
                      <!-- H5 订单方式图标 -->
                      <div
                        class="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-bg-4"
                      >
                        <img
                          v-if="getOrderTypeIcon(item)"
                          :src="getOrderTypeIcon(item)"
                          :alt="getOrderTypeLabel(item)"
                          class="h-full w-full object-cover"
                        />
                      </div>

                      <!-- H5 订单方式名称 -->
                      <p class="truncate text-sm font-[700] leading-[17px] text-text-1">
                        {{ getOrderTypeLabel(item) }}
                      </p>
                    </div>

                    <!-- H5 订单金额区域 -->
                    <div class="flex min-w-0 items-center gap-1.5">
                      <!-- H5 订单币种标签 -->
                      <!-- <span class="text-[10px] font-[400] leading-[12px] text-text-2">
                      {{ item.currency }}
                    </span> -->

                      <!-- H5 订单金额文本 -->
                      <span class="truncate text-base font-[700] leading-[19px] text-text-1">
                        {{ formatDisplayAmount(Number(item.busiAmount ?? 0), item.currency) }}
                      </span>
                    </div>
                  </div>

                  <!-- H5 订单卡片底部 -->
                  <div class="flex items-center justify-between px-3.5 py-3">
                    <!-- H5 订单时间 -->
                    <p class="text-xs leading-[15px] text-text-2">
                      {{ formatMyOrderTime(item.createTime) }}
                    </p>

                    <!-- H5 订单状态操作区 -->
                    <div class="flex items-center gap-2.5">
                      <!-- H5 订单状态文案 -->
                      <span
                        :class="['text-xs font-[700] leading-[15px]', getOrderStatusClass(item)]"
                      >
                        {{ getOrderStatusText(item) }}
                      </span>

                      <!-- H5 订单详情按钮 -->
                      <div
                        class="flex h-5 w-5 items-center justify-center rounded-md bg-opacity-10 text-text-2"
                      >
                        <ArrowRightIcon class="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                </button>

                <!-- H5 加载中提示 -->
                <p v-if="mobileLoading" class="py-3 text-center text-xs text-text-2">
                  {{ mobileRows.length === 0 ? t('common.loading') : t('common.loadingMore') }}
                </p>

                <!-- H5 加载失败提示 -->
                <p
                  v-else-if="mobileError"
                  class="py-3 text-center text-xs text-secondary-4"
                  @click="handleRetry"
                >
                  {{ t('common.requestError') }}
                </p>

                <!-- H5 无更多数据提示 -->
                <p
                  v-else-if="mobileFinished && mobileRows.length > 0"
                  class="py-3 text-center text-xs text-text-2"
                >
                  {{ t('wallet.myOrdersPage.noMoreOrders') }}
                </p>

                <!-- H5 无限滚动哨兵 -->
                <div ref="loadMoreSentinel" class="h-px w-full"></div>
              </div>
            </div>
          </div>

          <!-- H5 筛选弹窗 -->
          <FilterPopup
            v-model:visible="showMobileFilterPopup"
            v-model="mobileFilterValues"
            :filter-groups="mobileFilterGroups"
            @apply="handleMobileFilterApply"
          />
        </div>
      </Transition>
    </div>

    <!-- PC 端页面容器 -->
    <WalletLayout v-else-if="isReady" current-tab="my-orders">
      <!-- PC 端布局组件 -->
      <PcLayout />
    </WalletLayout>
  </div>
</template>

<script setup lang="ts">
import { scrollPageTo, getPageScrollTop } from '@/utils/pageScroll'

import Api from '@/api'
import type {
  QueryMemberPayOrderPageRecord,
  QueryMemberPayOrderPageResult
} from '@/api/interface/wallet'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { isIosWebBrowser } from '@/composables/useIosFullscreenOverlay'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import ArrowRightIcon from '@/static/svg/arrow_right.svg?component'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { navigateTo } from '@/utils/router'
import { globalShowToast } from '@/utils/toast'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WalletMobileSegmentedTabs from '../components/WalletMobileSegmentedTabs.vue'
import WalletLayout from '../index.vue'
import OrderDetailScrollPanel from './OrderDetailScrollPanel.vue'
import PcLayout from './pc-layout.vue'
import {
  MY_ORDERS_PAGE_SIZE,
  buildMyOrdersQueryParams,
  copyTextWithFallback,
  createDefaultMyOrdersFilterValues,
  createMyOrdersStatusOptions,
  createMyOrdersTimeOptions,
  createMyOrdersTypeOptions,
  formatMyOrderTime,
  formatOrderAmount,
  getMyOrderStatusClass,
  getMyOrderStatusText,
  getMyOrderTypeIcon,
  getMyOrderTypeLabel,
  loadMyOrderTypeIconMap,
  loadWithdrawOrderTypeIconMap,
  matchMyOrdersTypeFilter,
  type MyOrdersFilterValues,
  type OrderTypeIconMap,
  type OrderTab,
  type OrderTimeFilter,
  type OrderTypeFilter
} from './shared'

const { t, locale } = useI18n()
const isMobile = useIsMobile()
// iOS Safari 的内部滚动回弹会带动 sticky，头部改为相对视口固定。
const isIosBrowser = computed(() => isMobile.value && isIosWebBrowser())
const route = useRoute()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const isReady = ref(false)

const activeTopTab = ref<OrderTab>('deposits')
const myOrdersMobileTabs = computed(() => [
  { value: 'deposits', label: t('wallet.deposit') },
  { value: 'withdrawals', label: t('wallet.withdraw') }
])
const selectedMobileOrder = ref<QueryMemberPayOrderPageRecord | null>(null)
const mobileOrderTransitionName = computed(() =>
  selectedMobileOrder.value ? 'order-detail-forward' : 'order-detail-back'
)
const orderTypeIconMap = ref<OrderTypeIconMap>({})

const loadMoreSentinel = ref<HTMLElement | null>(null)
const showMobileFilterPopup = ref(false)
usePageScrollLock(() => isMobile.value && showMobileFilterPopup.value, { preventTouchMove: true })

// 列表与详情共用同一路由，位置切换由页面负责；跨路由返回仍由布局处理。
let mobileListScrollTop = 0
let leavingScrollTop = 0

// iOS 退场层随文档定位，需对齐新页面恢复滚动后的位置。
const freezeLeavingOrderPage = (element: Element) => {
  if (element instanceof HTMLElement && element.closest('[data-ios-browser]')) {
    element.style.top = `${selectedMobileOrder.value ? 0 : mobileListScrollTop}px`
  }
  element.scrollTop = leavingScrollTop
}

watch(selectedMobileOrder, async (order, previousOrder, onCleanup) => {
  if (!isMobile.value) return
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  const currentPath = route.fullPath
  leavingScrollTop = Math.max(0, getPageScrollTop())
  if (order && !previousOrder) mobileListScrollTop = leavingScrollTop
  await nextTick()
  if (cancelled || !isMobile.value || route.fullPath !== currentPath) return
  scrollPageTo({ top: order ? 0 : mobileListScrollTop, behavior: 'instant' })
})
const mobileFilterValues = ref<Record<string, string | string[]>>({
  ...createDefaultMyOrdersFilterValues()
})

/**
 * 归一化筛选值。
 */
const normalizeFilterValues = (values: Record<string, string | string[]>): MyOrdersFilterValues => {
  const timeValue = Array.isArray(values.time) ? values.time[0] : values.time
  const typeValue = Array.isArray(values.type) ? values.type[0] : values.type
  const statusValue = Array.isArray(values.status) ? values.status[0] : values.status

  return {
    time: (timeValue ?? 'all') as OrderTimeFilter,
    type: (typeValue ?? 'all') as OrderTypeFilter,
    status: (statusValue ?? 'all') as MyOrdersFilterValues['status']
  }
}

const normalizedMobileFilters = computed(() => normalizeFilterValues(mobileFilterValues.value))

const mobileFilterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'time',
    title: t('wallet.myOrdersPage.filterGroups.date'),
    options: createMyOrdersTimeOptions(t)
  },
  {
    key: 'type',
    title: t('wallet.myOrdersPage.filterGroups.type'),
    options: createMyOrdersTypeOptions(t)
  },
  {
    key: 'status',
    title: t('wallet.myOrdersPage.filterGroups.status'),
    options: createMyOrdersStatusOptions(t)
  }
])

/**
 * 加载 H5 订单分页数据。
 */
const loadMobileOrders = async (page: number, pageSize: number) => {
  const response = await Api.wallet.queryMemberPayOrderPage(
    buildMyOrdersQueryParams(activeTopTab.value, normalizedMobileFilters.value, page, pageSize)
  )

  if (!response.success) {
    throw new Error(response.message || t('common.requestError'))
  }

  const result: QueryMemberPayOrderPageResult = response.result ?? {
    current: page,
    pages: 0,
    records: [],
    size: pageSize,
    total: 0
  }

  return {
    ...result,
    records: result.records.filter(record =>
      matchMyOrdersTypeFilter(
        record,
        normalizedMobileFilters.value.type,
        String(locale.value || 'eng')
      )
    )
  }
}

const {
  list: mobileRows,
  loading: mobileLoading,
  finished: mobileFinished,
  error: mobileError,
  refresh
} = useInfiniteScroll<QueryMemberPayOrderPageRecord, Awaited<ReturnType<typeof loadMobileOrders>>>({
  sentinel: loadMoreSentinel,
  enabled: () => isReady.value && isMobile.value && !selectedMobileOrder.value,
  pageSize: MY_ORDERS_PAGE_SIZE,
  load: async ({ page, pageSize }) => loadMobileOrders(page, pageSize),
  getItems: response => response.records,
  getTotal: response => response.total,
  getHasMore: (response, { page, pageSize }) => page * pageSize < response.total,
  dedupeBy: item => item.orderId,
  onError: error => {
    console.error(error)
  }
})

/**
 * 格式化页面展示金额。
 */
const formatDisplayAmount = (amount: number, currency: string) => {
  const formatted = formatOrderAmount(amount, currency)
  return currency === 'PHP' ? formatted.replace('₱', '₱ ') : formatted
}

const getOrderTypeLabel = (record: QueryMemberPayOrderPageRecord) =>
  getMyOrderTypeLabel(record, String(locale.value || 'eng'), orderTypeIconMap.value)

const getOrderTypeIcon = (record: QueryMemberPayOrderPageRecord) =>
  getMyOrderTypeIcon(record, String(locale.value || 'eng'), orderTypeIconMap.value)

const getOrderStatusText = (record: QueryMemberPayOrderPageRecord) =>
  getMyOrderStatusText(activeTopTab.value, record.status, t)

const getOrderStatusClass = (record: QueryMemberPayOrderPageRecord) =>
  getMyOrderStatusClass(activeTopTab.value, record.status)

/**
 * 处理顶部切换栏点击。
 */
const handleTopTabChange = async (tab: OrderTab) => {
  if (activeTopTab.value === tab) return

  activeTopTab.value = tab
  selectedMobileOrder.value = null

  if (isReady.value && isMobile.value) {
    await refresh()
  }
}

/**
 * 打开 H5 筛选弹窗。
 */
const handleOpenMobileFilter = () => {
  showMobileFilterPopup.value = true
}

/**
 * 应用 H5 筛选条件。
 */
const handleMobileFilterApply = async (values: Record<string, string | string[]>) => {
  mobileFilterValues.value = {
    ...createDefaultMyOrdersFilterValues(),
    ...values
  }
  selectedMobileOrder.value = null
  await refresh()
}

/**
 * 处理 H5 列表重试。
 */
const handleRetry = async () => {
  await refresh()
}

/**
 * 处理开始游戏按钮点击。
 */
const handleStartPlaying = () => {
  navigateTo('/')
}

/**
 * 打开 H5 订单详情。
 */
const handleMobileOrderClick = (item: QueryMemberPayOrderPageRecord) => {
  selectedMobileOrder.value = item
}

/**
 * 处理 H5 详情返回。
 */
const handleBackFromDetail = () => {
  selectedMobileOrder.value = null
}

/**
 * 处理客服按钮点击。
 */
const handleCustomerServiceClick = () => {
  openOnlineCustomer()
}

/**
 * 复制订单号。
 */
const handleCopyOrderNo = async (orderNo: string) => {
  const copied = await copyTextWithFallback(orderNo)
  globalShowToast({
    message: copied ? t('betDetails.copy') : t('common.error'),
    type: copied ? 'success' : 'fail'
  })
}

const ensureWithdrawOrderTypeIcons = async () => {
  if (activeTopTab.value !== 'withdrawals') return

  try {
    orderTypeIconMap.value = {
      ...orderTypeIconMap.value,
      ...(await loadWithdrawOrderTypeIconMap())
    }
  } catch (error) {
    console.error('loadWithdrawOrderTypeIconMap failed', error)
  }
}

watch(activeTopTab, () => {
  void ensureWithdrawOrderTypeIcons()
})

const loadedColumnCodes = new Set<number>()
watch(
  mobileRows,
  async records => {
    const missing = records.filter(record => {
      const id = Number(record.columnCode)
      if (!Number.isFinite(id) || id < 0 || loadedColumnCodes.has(id)) return false
      loadedColumnCodes.add(id)
      return true
    })
    if (!missing.length) return
    try {
      orderTypeIconMap.value = {
        ...orderTypeIconMap.value,
        ...(await loadMyOrderTypeIconMap(missing, true))
      }
    } catch (error) {
      console.error('loadMyOrderTypeIconMap failed', error)
    }
  },
  { deep: true }
)

onMounted(() => {
  isReady.value = true
})
</script>

<style scoped>
.order-detail-forward-leave-active,
.order-detail-back-leave-active {
  position: fixed;
  inset: 0;
  min-height: 0;
  overflow: hidden;
  pointer-events: none;
}

[data-ios-browser] .order-detail-forward-leave-active,
[data-ios-browser] .order-detail-back-leave-active {
  position: absolute;
  bottom: auto;
  height: 100dvh;
}

/* 与路由抽屉一样，转场时向下补绘底色，不增加滚动距离。 */
[data-ios-browser] .order-detail-forward-leave-active,
[data-ios-browser] .order-detail-back-enter-active {
  box-shadow: 0 160px 0 var(--color-background-level-1);
}

.order-detail-forward-enter-active,
.order-detail-forward-leave-active,
.order-detail-back-enter-active,
.order-detail-back-leave-active {
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.order-detail-forward-enter-from,
.order-detail-back-leave-to {
  transform: translateX(100%);
}

/* 详情覆盖列表，列表只做小幅跟随，避免两页交界露出底色。 */
.order-detail-forward-leave-to,
.order-detail-back-enter-from {
  transform: translateX(-25%);
}

@media (prefers-reduced-motion: reduce) {
  .order-detail-forward-enter-active,
  .order-detail-forward-leave-active,
  .order-detail-back-enter-active,
  .order-detail-back-leave-active {
    transition-duration: 1ms;
  }
}
</style>
