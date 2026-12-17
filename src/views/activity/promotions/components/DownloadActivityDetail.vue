<template>
  <DownloadPromotionAction v-if="!isDesktop" :is-desktop="false" />

  <section
    class="flex flex-col gap-5 rounded-[10px] bg-bg-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:rounded-2xl sm:p-6"
  >
    <div
      class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-text-1 sm:gap-x-3 sm:text-base sm:font-bold"
    >
      <RewardIcon v-if="isDesktop" class="h-5 w-5 shrink-0" aria-hidden="true" />
      {{ t('activityPromotions.download.pendingReward') }}
      <span class="text-xl font-bold leading-none text-theme-primary sm:text-[40px]">
        {{ rewardAmountText }}
      </span>
      <span v-if="currency">({{ currency }})</span>
    </div>
    <p
      class="flex h-10 items-center justify-center rounded-lg px-3 text-center text-sm font-bold text-text-4 sm:h-12 sm:w-[240px] sm:shrink-0"
      :class="rewardStatus === 'ineligible' ? 'bg-theme-2' : 'bg-theme-primary'"
    >
      {{ t(`activityPromotions.download.${rewardStatus}`) }}
    </p>
  </section>

  <section :class="isDesktop ? 'rounded-2xl bg-bg-2 p-6' : 'flex flex-col gap-3'">
    <PromotionSectionTitle v-if="!isDesktop" :is-desktop="false" />
    <h3 class="text-sm text-text-1 sm:mb-4 sm:text-base sm:font-bold">
      {{ t('activityPromotions.download.requirements') }}
    </h3>
    <p v-if="conditionRelation" class="text-xs text-text-2 sm:mb-4 sm:text-sm">
      {{ t(`activityPromotions.download.${conditionRelation}`) }}
    </p>
    <ol class="flex flex-col gap-2.5 sm:gap-4">
      <li class="download-condition">
        <div class="min-w-0">
          <h4 class="download-condition-title">
            1. {{ t('activityPromotions.download.firstLogin') }}
          </h4>
          <p class="download-condition-description">
            {{
              t(
                isLoggedIn
                  ? 'activityPromotions.download.unconfirmed'
                  : 'activityPromotions.download.firstLoginPending'
              )
            }}
            · Android / iOS / PWA
          </p>
        </div>
        <p class="download-condition-action">
          {{
            t(
              isLoggedIn
                ? 'activityPromotions.download.unconfirmed'
                : 'activityPromotions.download.incomplete'
            )
          }}
        </p>
      </li>
      <li
        v-for="(condition, index) in configuredConditions"
        :key="condition.route"
        class="download-condition"
      >
        <div class="min-w-0">
          <h4 class="download-condition-title">
            {{ index + 2 }}.
            {{ t(condition.title, { amount: formatRequirement(condition.target) }) }}
          </h4>
          <p class="download-condition-description">
            {{
              t(condition.progress, {
                current: formatRequirement(condition.current),
                target: formatRequirement(condition.target)
              })
            }}
          </p>
          <div
            class="mt-2.5 h-2 overflow-hidden rounded-full bg-theme-3 sm:mt-1.5 sm:h-1.5"
            aria-hidden="true"
          >
            <div
              class="h-full rounded-full bg-theme-primary"
              :style="{ width: `${condition.percent}%` }"
            />
          </div>
        </div>
        <p v-if="condition.met" class="download-condition-action">
          {{ t('activityPromotions.download.completed') }}
        </p>
        <button
          v-else
          type="button"
          class="download-condition-action"
          @click="navigateTo(condition.route)"
        >
          {{ t(condition.action) }}
        </button>
      </li>
    </ol>
    <PromotionActivityRules :activity="activity" :is-desktop="isDesktop" />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type { ActivityListItem, DownloadActivityProgressResult } from '@/api/interface/activity'
import RewardIcon from '@/static/svg/promotions/yongjin.svg?component'
import { useUserStore } from '@/stores/user'
import { isApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, getCurrencySymbol } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import { usePromotionRewardDisplay } from '../usePromotionRewardDisplay'
import DownloadPromotionAction from './DownloadPromotionAction.vue'
import PromotionActivityRules from './PromotionActivityRules.vue'
import PromotionSectionTitle from './PromotionSectionTitle.vue'

const props = defineProps<{ activity: ActivityListItem; isDesktop: boolean }>()

const { t } = useI18n()
const user = useUserStore()
const isLoggedIn = computed(() => Boolean(user.userInfo?.traceId))
const { config, currency } = usePromotionRewardDisplay(() => props.activity)
const progress = ref<DownloadActivityProgressResult>()

watch(
  [() => props.activity.rowId, () => user.userInfo?.traceId],
  async ([activityId, memberTrace], _previous, onCleanup) => {
    progress.value = undefined
    if (activityId == null || !memberTrace) return

    let current = true
    onCleanup(() => {
      current = false
    })

    try {
      const response = await Api.activity.queryDownloadActivityProgress({ activityId })
      if (current && isApiBusinessSuccess(response)) progress.value = response.result
    } catch {
      // 请求失败时保留活动配置和进度占位。
    }
  },
  { immediate: true }
)

const isMet = (flag: boolean | 'true' | 'false' | undefined) => flag === true || flag === 'true'

const toAmount = (value: number | string | null | undefined) => {
  if (value == null || value === '') return undefined
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : undefined
}

const rewardAmountText = computed(() => {
  const amount = toAmount(progress.value?.rewardAmount)
  if (amount !== undefined) return formatBalance(amount)
  return isLoggedIn.value ? '—' : formatBalance(0)
})

const rewardStatus = computed(() => {
  if (!isLoggedIn.value) return 'ineligible'
  if (!progress.value) return 'unconfirmed'
  return isMet(progress.value.conditionMet) ? 'conditionsMet' : 'ineligible'
})

const configuredConditions = computed(() => {
  const result = progress.value
  const guestProgress = isLoggedIn.value ? undefined : 0

  return [
    {
      required: result?.rechargeRequired,
      target: toAmount(
        result ? result.rechargeRequirement : config.value?.reward?.rechargeRequirement
      ),
      current: toAmount(result?.rechargeAmount) ?? guestProgress,
      met: isMet(result?.rechargeMet),
      title: 'activityPromotions.download.depositRequirement',
      progress: 'activityPromotions.download.depositProgress',
      action: 'activityPromotions.download.depositNow',
      route: '/deposit'
    },
    {
      required: result?.betRequired,
      target: toAmount(result ? result.betRequirement : config.value?.reward?.betRequirement),
      current: toAmount(result?.betAmount) ?? guestProgress,
      met: isMet(result?.betMet),
      title: 'activityPromotions.download.wagerRequirement',
      progress: 'activityPromotions.download.wagerProgress',
      action: 'activityPromotions.download.wagerNow',
      route: '/casino'
    }
  ]
    .filter(condition => (result ? isMet(condition.required) : (condition.target ?? 0) > 0))
    .map(condition => {
      const target = condition.target ?? 0
      const percent = target > 0 ? ((condition.current ?? 0) / target) * 100 : 0
      return { ...condition, percent: condition.met ? 100 : Math.min(100, Math.max(0, percent)) }
    })
})

const conditionRelation = computed(() => {
  const relation = progress.value?.conditionRelation
  if (configuredConditions.value.length !== 2 || relation == null) return undefined
  if (String(relation) === '0') return 'allConditions'
  if (String(relation) === '1') return 'anyCondition'
  return undefined
})

const formatRequirement = (amount?: number) =>
  amount === undefined ? '—' : `${currency.value ? getCurrencySymbol(currency.value) : ''}${amount}`
</script>

<style scoped>
.download-condition {
  @apply grid gap-5 rounded-[10px] bg-bg-2 p-3 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-center sm:gap-14 sm:rounded-xl sm:bg-bg-4 sm:px-6 sm:py-4;
}

.download-condition-title {
  @apply text-[13px] font-bold text-text-1 sm:text-sm;
}

.download-condition-description {
  @apply mt-2 text-xs text-text-2 sm:mt-1.5 sm:text-[13px];
}

.download-condition-action {
  @apply flex h-10 items-center justify-center rounded-lg bg-theme-primary px-3 text-center text-sm font-bold text-text-4 sm:h-12;
}
</style>
