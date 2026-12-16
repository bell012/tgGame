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
        {{ isLoggedIn ? '—' : formatBalance(0) }}
      </span>
      <span v-if="currency">({{ currency }})</span>
    </div>
    <p
      class="flex h-10 items-center justify-center rounded-lg px-3 text-center text-sm font-bold text-text-4 sm:h-12 sm:w-[240px] sm:shrink-0"
      :class="isLoggedIn ? 'bg-theme-primary' : 'bg-theme-2'"
    >
      {{
        t(
          isLoggedIn
            ? 'activityPromotions.download.unconfirmed'
            : 'activityPromotions.download.ineligible'
        )
      }}
    </p>
  </section>

  <section :class="isDesktop ? 'rounded-2xl bg-bg-2 p-6' : 'flex flex-col gap-3'">
    <PromotionSectionTitle v-if="!isDesktop" :is-desktop="false" />
    <h3 class="text-sm text-text-1 sm:mb-4 sm:text-base sm:font-bold">
      {{ t('activityPromotions.download.requirements') }}
    </h3>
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
                current: isLoggedIn ? '—' : formatRequirement(0),
                target: formatRequirement(condition.target)
              })
            }}
          </p>
          <div class="mt-2.5 h-2 rounded-full bg-theme-3 sm:mt-1.5 sm:h-1.5" aria-hidden="true" />
        </div>
        <button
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
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ActivityListItem } from '@/api/interface/activity'
import RewardIcon from '@/static/svg/promotions/yongjin.svg?component'
import { useUserStore } from '@/stores/user'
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

const configuredConditions = computed(() =>
  [
    {
      target: Number(config.value?.reward?.rechargeRequirement),
      title: 'activityPromotions.download.depositRequirement',
      progress: 'activityPromotions.download.depositProgress',
      action: 'activityPromotions.download.depositNow',
      route: '/deposit'
    },
    {
      target: Number(config.value?.reward?.betRequirement),
      title: 'activityPromotions.download.wagerRequirement',
      progress: 'activityPromotions.download.wagerProgress',
      action: 'activityPromotions.download.wagerNow',
      route: '/casino'
    }
  ].filter(condition => Number.isFinite(condition.target) && condition.target > 0)
)

const formatRequirement = (amount: number) =>
  `${currency.value ? getCurrencySymbol(currency.value) : ''}${amount}`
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
