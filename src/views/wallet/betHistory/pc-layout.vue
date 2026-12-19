<template>
  <div class="w-full min-w-0 p-6 pb-0">
    <div :class="WALLET_FILTER_CLASS">
      <!-- 游戏类型 -->
      <CustomSelect
        class="min-w-0 lg:w-[230px]"
        v-model="filterValues.gameType"
        :options="gameTypeOptions"
        :placeholder="$t('betHistory.filterGroups.gameType')"
        use-placeholder-when-all
      />
      <!-- 输赢 -->
      <CustomSelect
        class="min-w-0 lg:w-[230px]"
        v-model="filterValues.winlost"
        :options="winlostOptions"
        :placeholder="$t('betHistory.filterGroups.winLoss')"
        use-placeholder-when-all
      />
      <!-- 状态 -->
      <CustomSelect
        class="min-w-0 lg:w-[230px]"
        v-model="filterValues.status"
        :options="statusOptions"
        :placeholder="$t('betHistory.filterGroups.status')"
        use-placeholder-when-all
      />
      <!-- 日期 -->
      <CustomSelect
        class="min-w-0 lg:w-[230px]"
        v-model="filterValues.time"
        :options="timeOptions"
        :placeholder="$t('betHistory.filterGroups.date')"
        use-placeholder-when-all
      />
      <!-- 平台 -->
      <CustomSelect
        class="min-w-0 lg:w-[230px]"
        v-model="filterValues.platform"
        :options="platformOptions"
        :placeholder="$t('betHistory.filterGroups.platform')"
        use-placeholder-when-all
      />
    </div>

    <div class="table-wrapper">
      <div class="table-header-bar rounded-lg bg-bg-3 lg:px-6 lg:py-3">
        <div class="max-lg:min-h-12 lg:gap-3" :class="WALLET_TABLE_GRID_CLASS">
          <div class="text-text-1 text-sm font-bold text-left">
            {{ $t('betHistory.type') }}
          </div>
          <div class="text-text-1 text-sm font-bold text-center">
            {{ $t('betHistory.time') }}
          </div>
          <div class="text-text-1 text-sm font-bold text-center">
            {{ $t('betHistory.betAmount') }}
          </div>
          <div class="text-text-1 text-sm font-bold text-right">
            {{ $t('betHistory.profit') }}
          </div>
        </div>
      </div>

      <div class="table-body lg:min-h-[520px]">
        <!-- 空状态 -->
        <ThemedEmptyState
          v-if="!loading && dataList.length === 0"
          :dark-image="defaultImgDark"
          :light-image="defaultImgLight"
          :image-alt="$t('common.noData')"
          :message="$t('common.noData')"
          container-class="h-[520px] justify-center"
          image-class="mb-2.5 h-[200px] w-auto"
          text-class="text-text-1 text-sm font-[700]"
        />

        <template v-else>
          <div
            v-for="item in dataList"
            :key="item.id"
            class="table-row-item cursor-pointer border-b border-opacity-5 max-lg:min-h-14 max-lg:py-1 lg:gap-3 lg:px-6 lg:py-3"
            :class="WALLET_TABLE_GRID_CLASS"
            @click="handleRowClick(item)"
          >
            <div class="flex items-center justify-start gap-3">
              <span class="text-text-1 text-sm font-[700] text-center truncate">{{
                item.gameName
              }}</span>
            </div>
            <div class="text-text-2 text-sm font-[700] text-center">{{ item.time }}</div>
            <div class="text-text-1 text-sm font-[700] text-center">{{ item.betAmount }}</div>
            <div class="flex items-center justify-end gap-1">
              <span
                :class="item.result === 'win' ? 'text-secondary-2' : 'text-secondary-4'"
                class="font-[700] text-sm"
              >
                {{ item.resultAmount }}
              </span>
              <ArrowRightIcon class="w-4 h-4 text-text-1" />
            </div>
          </div>

          <p v-if="loading" class="py-6 text-center text-sm text-text-2">
            {{ $t('common.loading') }}
          </p>
        </template>
      </div>
    </div>

    <div
      v-if="totalPages > 1 && dataList.length > 0"
      class="flex justify-center py-4 lg:mt-5 lg:pb-6 lg:pt-0"
    >
      <DesktopPagination
        :current-page="currentPage"
        :total-pages="totalPages"
        @change="handlePageChange"
      />
    </div>

    <BetDetailsModal v-model="showDetailModal" :bet="selectedBet" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import Api from '@/api'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/stores/user'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { WALLET_FILTER_CLASS, WALLET_TABLE_GRID_CLASS } from '../shared'
import CustomSelect from '@/components/common/CustomSelect.vue'
import DesktopPagination from '@/components/common/DesktopPagination.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import BetDetailsModal from '../betDetails/BetDetailsModal.vue'
import ArrowRightIcon from '@/static/svg/arrow_right.svg?component'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import {
  BET_HISTORY_PAGE_SIZE,
  buildBetHistoryQueryForm,
  createBetHistoryGameTypeOptions,
  createBetHistoryPlatformOptions,
  createBetHistoryStatusOptions,
  createBetHistoryTimeOptions,
  createBetHistoryWinlostOptions,
  createDefaultBetHistoryFilterValues,
  mapBetHistoryRecords,
  type Item
} from './shared'

const { t, locale } = useI18n()
const userStore = useUserStore()
userStore.syncStoredUserData()
const { currentCurrencyCode } = useDisplayCurrency()
const filterValues = ref(createDefaultBetHistoryFilterValues())
const dataList = ref<Item[]>([])
const loading = ref(false)
const error = ref<unknown | null>(null)
const currentPage = ref(1)
const totalPages = ref(1)
const timeOptions = computed(() => createBetHistoryTimeOptions(t))
const platformOptions = computed(() => createBetHistoryPlatformOptions(t))
const winlostOptions = computed(() => createBetHistoryWinlostOptions(t))
const statusOptions = computed(() => createBetHistoryStatusOptions(t))
const gameTypeOptions = computed(() => createBetHistoryGameTypeOptions(t))
let requestId = 0

const fetchBetHistory = async (page = 1) => {
  const currentRequestId = ++requestId
  loading.value = true
  error.value = null

  try {
    const currency = currentCurrencyCode.value
    const response = await Api.record.queryOrderInfoPage(
      buildBetHistoryQueryForm({
        page,
        pageSize: BET_HISTORY_PAGE_SIZE,
        filterValues: filterValues.value,
        currency
      })
    )

    if (!response.success) {
      throw new Error(response.message || t('common.requestError'))
    }

    const items = await mapBetHistoryRecords(
      response.result?.records ?? [],
      t,
      currency,
      locale.value
    )
    if (currentRequestId !== requestId) return
    dataList.value = items
    currentPage.value = response.result?.current || page
    totalPages.value = Math.max(1, response.result?.pages || 1)
  } catch (requestError) {
    if (currentRequestId === requestId) error.value = requestError
  } finally {
    if (currentRequestId === requestId) loading.value = false
  }
}

const showDetailModal = ref(false)
const selectedBet = ref<Item | null>(null)

const handleRowClick = (item: Item) => {
  selectedBet.value = item
  showDetailModal.value = true
}

const handlePageChange = async (page: number) => {
  if (page === currentPage.value || loading.value) return
  await fetchBetHistory(page)
}

watch(
  filterValues,
  async () => {
    currentPage.value = 1
    await fetchBetHistory(1)
  },
  { deep: true }
)

watch(currentCurrencyCode, async () => {
  currentPage.value = 1
  await fetchBetHistory(1)
})

onMounted(() => {
  void fetchBetHistory(1)
})
</script>

<style scoped></style>
