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
    <ExchangeActivityDetail
      v-if="activeActivity && isExchangePromotion(activeActivity)"
      :key="activeActivity.rowId"
      :activity="activeActivity"
      :is-desktop="false"
    />
    <PromotionDetailContent
      v-else
      :activity="activeActivity"
      :recharge-activity="rechargeActivityDetail"
      :recharge-kind="rechargeKind"
      variant="mobile"
      @claimed="reloadRechargeActivity"
    />
  </section>

  <PromotionsLayout
    v-else-if="isReady"
    :groups="menuGroups"
    :active-group-code="groupCode"
    :wide-content="
      rechargeKind === 'singleDeposit' ||
      isRegistrationPromotion(activeActivity) ||
      isLoginPromotion(activeActivity) ||
      isDownloadPromotion(activeActivity) ||
      isExchangePromotion(activeActivity)
    "
  >
    <div class="min-h-[520px]">
      <ExchangeActivityDetail
        v-if="activeActivity && isExchangePromotion(activeActivity)"
        :key="activeActivity.rowId"
        :activity="activeActivity"
        :is-desktop="true"
      />
      <PromotionDetailContent
        v-else
        :activity="activeActivity"
        :recharge-activity="rechargeActivityDetail"
        :recharge-kind="rechargeKind"
        variant="desktop"
        @claimed="reloadRechargeActivity"
      />
    </div>
  </PromotionsLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Api from '@/api'
import type { ActivityListItem } from '@/api/interface/activity'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { usePromotionsStore } from '@/stores/promotions'
import { navigateTo } from '@/utils/router'
import ExchangeActivityDetail from '../components/ExchangeActivityDetail.vue'
import PromotionDetailContent from '../components/PromotionDetailContent.vue'
import {
  isDownloadPromotion,
  isExchangePromotion,
  isLoginPromotion,
  isRegistrationPromotion,
  isTypedRechargeActivity,
  resolveRechargeDetailKind
} from '../detail-presentation'
import PromotionsLayout from '../layout.vue'
import {
  getVisiblePromotionGroups,
  isPromotionComprehensiveActive,
  PROMOTION_COMPREHENSIVE_GROUP_CODE,
  fetchPromotionActivityRecords,
  resolveActivityById,
  resolveActivityGroupRowId,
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
const rechargeActivityDetail = ref<unknown>(null)
const rechargeKind = computed(() =>
  isTypedRechargeActivity(activeActivity.value)
    ? resolveRechargeDetailKind(activeActivity.value, rechargeActivityDetail.value)
    : null
)
const isReady = ref(false)

let rechargeActivityRequestKey = ''
let rechargeActivityRequestId = 0

const loadRechargeActivity = (activity: ActivityListItem | null, force = false) => {
  if (!isTypedRechargeActivity(activity) || activity?.rowId == null) {
    rechargeActivityRequestKey = ''
    rechargeActivityRequestId += 1
    rechargeActivityDetail.value = null
    return
  }

  const requestKey = `${activity.rowId}:${Number(activity.getType ?? 0)}`
  if (!force && requestKey === rechargeActivityRequestKey) {
    return
  }
  rechargeActivityRequestKey = requestKey
  const requestId = ++rechargeActivityRequestId
  if (!force) {
    rechargeActivityDetail.value = null
  }

  void Api.activity
    .queryRechargeActivity({
      rowId: activity.rowId,
      getType: Number(activity.getType ?? 0)
    })
    .then(response => {
      if (requestId !== rechargeActivityRequestId) {
        return
      }
      rechargeActivityDetail.value = response
    })
    .catch(() => {
      if (requestId !== rechargeActivityRequestId) {
        return
      }
      rechargeActivityDetail.value = null
    })
}

const reloadRechargeActivity = () => {
  loadRechargeActivity(activeActivity.value, true)
}

watch(activeActivity, activity => loadRechargeActivity(activity))

usePageScrollLock(() => isMobile.value)

const loadActivity = async () => {
  const id = activityId.value

  if (!id) {
    activeActivity.value = null
    return
  }

  const cached = promotionsStore.getActivityItem(id)
  if (cached) {
    activeActivity.value = cached
    return
  }

  const isComprehensive = isPromotionComprehensiveActive(groupCode.value)
  const listGroupCode = isComprehensive
    ? ''
    : resolveActivityListGroupCode(groups.value, groupCode.value)
  const groupRowId = isComprehensive ? '' : resolveActivityGroupRowId(groups.value, groupCode.value)
  if (!isComprehensive && !listGroupCode && !groupRowId) {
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
        groupCode: listGroupCode,
        groupRowId
      })

      totalPages = Math.max(1, Number(response.pages ?? 1))
      const matched = resolveActivityById(
        id,
        response.records,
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
  const groupsReady = promotionsStore.loadGroups()
  const cached = promotionsStore.getActivityItem(activityId.value)
  if (routeGroupCode.value && cached && isExchangePromotion(cached)) {
    activeActivity.value = cached
    isReady.value = true
    return
  }

  await groupsReady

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
