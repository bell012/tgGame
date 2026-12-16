<template>
  <section class="rounded-[10px] bg-bg-2 p-3 sm:rounded-2xl sm:p-6">
    <div
      class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(9rem,17.5rem)] sm:gap-x-6"
    >
      <div class="min-w-0 text-text-1">
        <p class="flex items-center gap-1.5 text-[13px] sm:text-base sm:font-bold">
          <RewardIcon v-if="isDesktop" class="h-5 w-5 shrink-0" aria-hidden="true" />
          {{ t('activityPromotions.login.availableReward') }}
          <span v-if="isDesktop && currency">({{ currency }})</span>
        </p>
        <p class="mt-1 flex flex-wrap items-baseline gap-x-1 text-[13px] sm:mt-3">
          <span class="break-all text-xl font-bold leading-none text-theme-primary sm:text-[40px]">
            {{ isDesktop ? desktopAmount : amountText }}
          </span>
          <span v-if="!isDesktop && currency">({{ currency }})</span>
        </p>
      </div>
      <div
        class="text-right text-[13px] text-text-1 sm:border-l sm:border-opacity-20 sm:py-2 sm:pl-4 sm:text-xs"
      >
        {{ t('activityPromotions.login.receivedCount') }}
        <span
          class="mt-1 block text-sm font-bold text-text-2 sm:mt-0 sm:inline sm:text-xs sm:font-normal"
        >
          <span class="text-theme-primary">{{ receivedCount ?? '—' }}</span
          ><template v-if="maxRewardTimes > 0">/{{ maxRewardTimes }}</template>
        </span>
      </div>
      <p
        class="col-span-2 flex h-10 items-center justify-center rounded-lg px-3 text-center text-sm font-bold text-text-4 sm:col-span-1 sm:h-12"
        :class="hasReceived ? 'bg-theme-2' : 'bg-theme-primary'"
      >
        {{
          t(
            hasReceived
              ? 'activityPromotions.login.dispatched'
              : 'activityPromotions.registration.automaticDispatch'
          )
        }}
      </p>
    </div>
  </section>

  <PromotionTriggerReward
    :activity="activity"
    :is-desktop="isDesktop"
    :heading="t('activityPromotions.login.reward')"
    :trigger="t('activityPromotions.login.triggerValue')"
    :status-text="statusText"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import {
  ActivityRewardReceivedStatus,
  type ActivityListItem,
  type ActivityReceivedRecord
} from '@/api/interface/activity'
import RewardIcon from '@/static/svg/promotions/yongjin.svg?component'
import { useUserStore } from '@/stores/user'
import { isApiBusinessSuccess } from '@/utils/apiBusiness'
import { usePromotionRewardDisplay } from '../usePromotionRewardDisplay'
import PromotionTriggerReward from './PromotionTriggerReward.vue'

const props = defineProps<{
  activity: ActivityListItem
  isDesktop: boolean
}>()

const { t } = useI18n()
const user = useUserStore()
const memberRowId = computed(() => {
  const profile = user.userInfo
  const account = user.acctInfo
  const accountRowId =
    profile?.memberId && profile.memberId === account?.memberId ? account.memberRowId : undefined
  return Number(profile?.rowId ?? accountRowId)
})
const { config, currency, amountText, desktopAmount } = usePromotionRewardDisplay(
  () => props.activity
)
const maxRewardTimes = computed(() => Number(config.value?.maxRewardTimes))
const records = ref<ActivityReceivedRecord[] | null>(null)
const receivedStatuses = new Set<number>([
  ActivityRewardReceivedStatus.RECEIVED_MANUAL,
  ActivityRewardReceivedStatus.RECEIVED_IMMEDIATE,
  ActivityRewardReceivedStatus.EXPIRED_AUTO_DISPATCH
])
const statusLabels: Partial<Record<number, string>> = {
  [ActivityRewardReceivedStatus.WAITING_APPLY]: 'waitingApply',
  [ActivityRewardReceivedStatus.WAITING_AUDIT]: 'waitingAudit',
  [ActivityRewardReceivedStatus.WAITING_RECEIVE]: 'waitingReceive',
  [ActivityRewardReceivedStatus.EXPIRED_ABANDON]: 'expiredAbandon',
  [ActivityRewardReceivedStatus.REJECTED]: 'rejected',
  [ActivityRewardReceivedStatus.CANCELLED]: 'cancelled',
  [ActivityRewardReceivedStatus.DISPATCH_FAILED]: 'dispatchFailed'
}
const receivedCount = computed(
  () => records.value?.filter(record => receivedStatuses.has(Number(record.status))).length ?? null
)
const hasReceived = computed(() => (receivedCount.value ?? 0) > 0)
const statusText = computed(() => {
  if (records.value === null) return '—'
  if (hasReceived.value) return t('activityPromotions.detail.claimed')
  if (!records.value.length) return t('activityPromotions.login.waiting')
  const status = records.value[0]?.status
  const label = status == null ? undefined : statusLabels[Number(status)]
  return label ? t(`activityPromotions.login.status.${label}`) : '—'
})

watch(
  [() => props.activity.rowId, () => user.userInfo?.traceId, memberRowId],
  async ([activityId, memberTrace, rowId], _previous, onCleanup) => {
    records.value = memberTrace ? null : []
    if (!memberTrace || activityId == null) return
    if (!Number.isSafeInteger(rowId) || rowId <= 0) return

    let current = true
    onCleanup(() => {
      current = false
    })

    try {
      const response = await Api.activity.queryLoginActivityReceivedList({
        activityId,
        memberRowId: rowId
      })
      if (!current || !isApiBusinessSuccess(response)) return

      const result = response.result
      records.value = Array.isArray(result) ? result : (result?.records ?? [])
    } catch {
      // 领取记录暂不可用时保留占位，避免将失败误判为未领取。
    }
  },
  { immediate: true }
)
</script>
