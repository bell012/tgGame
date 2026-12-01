<template>
  <section
    v-if="isReady && isMobile"
    class="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-bg-1 sm:hidden"
  >
    <H5Header
      :title="$t('activityPromotions.detailTitle')"
      :show-sort="true"
      :right-icon="CustomerServiceIcon"
      @sort="handleCustomerServiceClick"
    />
    <PromotionDetailContent :activity="activeActivity" variant="mobile" />
  </section>

  <PromotionsLayout v-else-if="isReady" :groups="menuGroups" :active-group-code="groupCode">
    <div class="min-h-[520px]">
      <PromotionDetailContent :activity="activeActivity" variant="desktop" />
    </div>
  </PromotionsLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { ActivityListItem } from '@/api/interface/activity'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { usePromotionsStore } from '@/stores/promotions'
import { navigateTo } from '@/utils/router'
import PromotionDetailContent from '../components/PromotionDetailContent.vue'
import { getPromotionDetailMock } from '../detail-mock'
import PromotionsLayout from '../layout.vue'
import {
  getVisiblePromotionGroups,
  PROMOTION_COMPREHENSIVE_GROUP_CODE,
  fetchPromotionActivityRecords,
  resolveActivityById,
  resolveActivityListGroupCode
} from '../shared'

const ACTIVITY_LIST_PAGE_SIZE = 15
const MAX_ACTIVITY_LOOKUP_PAGES = 20

const route = useRoute()
const isMobile = useIsMobile()
const promotionsStore = usePromotionsStore()
const { open: openOnlineCustomer } = useOnlineCustomerService()

/** 打开在线客服入口，根据后台配置进入第三方客服或原生客服页。 */
const handleCustomerServiceClick = () => {
  openOnlineCustomer()
}

const groups = computed(() => promotionsStore.groups)
const menuGroups = computed(() => getVisiblePromotionGroups(groups.value))
const routeGroupCode = computed(() => String(route.params.groupCode || ''))
// 详情页桌面端也使用同一套侧边栏，语言切换后需要把旧 rowId 映射到当前语言分组。
const groupCode = computed(() => {
  const code = routeGroupCode.value
  return promotionsStore.resolveCurrentGroupRouteKey(code) || code
})
const activityId = computed(() => String(route.params.activityId || ''))
const activeActivity = ref<ActivityListItem | null>(null)
const isReady = ref(false)

watch(activeActivity, activity => {
  console.log('活动详情', activity)
})

usePageScrollLock(() => isMobile.value)

const loadActivity = async () => {
  const id = activityId.value
  const mockedActivity = getPromotionDetailMock(id)
  if (mockedActivity) {
    activeActivity.value = mockedActivity
    return
  }

  if (!id) {
    activeActivity.value = null
    return
  }

  const cached = promotionsStore.getActivityItem(id)
  if (cached) {
    activeActivity.value = cached
    return
  }

  const listGroupCode = resolveActivityListGroupCode(groups.value, groupCode.value)
  if (!listGroupCode) {
    activeActivity.value = null
    return
  }

  try {
    let page = 1
    let totalPages = 1

    while (page <= totalPages && page <= MAX_ACTIVITY_LOOKUP_PAGES) {
      const response = await fetchPromotionActivityRecords({
        current: page,
        size: ACTIVITY_LIST_PAGE_SIZE,
        groupCode: listGroupCode
      })

      totalPages = Math.max(1, Number(response.pages ?? 1))
      const records = response.records
      const matched = resolveActivityById(
        id,
        records,
        promotionsStore.getActivityItem,
        promotionsStore.saveActivityItem
      )

      if (matched) {
        activeActivity.value = matched
        return
      }

      page += 1
    }

    activeActivity.value = null
  } catch {
    activeActivity.value = null
  }
}

watch(activityId, () => {
  void loadActivity()
})

onMounted(async () => {
  if (getPromotionDetailMock(activityId.value)) {
    activeActivity.value = getPromotionDetailMock(activityId.value)
    isReady.value = true
    return
  }

  await promotionsStore.loadGroups()

  const codeFromRoute = groupCode.value

  if (!codeFromRoute) {
    navigateTo(`/promotions/${PROMOTION_COMPREHENSIVE_GROUP_CODE}`, { replace: true })
    return
  }

  if (!codeFromRoute || !activityId.value) {
    if (codeFromRoute) {
      navigateTo(`/promotions/${codeFromRoute}`, { replace: true })
    }
    return
  }

  await loadActivity()
  isReady.value = true
})
</script>
