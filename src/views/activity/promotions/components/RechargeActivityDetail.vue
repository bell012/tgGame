<template>
  <div class="flex flex-col" :class="isDesktop ? 'gap-4' : 'gap-5'">
    <section class="bg-bg-2" :class="isDesktop ? 'rounded-[20px] px-5 py-4' : 'rounded-[10px] p-3'">
      <div :class="isDesktop ? 'flex items-center gap-4' : 'flex flex-col gap-5'">
        <div v-if="isDesktop" class="flex min-w-0 flex-1 items-center gap-2">
          <span class="text-sm text-text-1">{{
            $t('activityPromotions.detail.pendingReward')
          }}</span>
          <span class="text-[28px] font-[700] leading-none text-theme-primary">
            {{ pendingAmountText }}
          </span>
          <span v-if="summary.currency" class="text-sm text-text-1">
            ({{ summary.currency }})
          </span>
        </div>
        <div v-else class="flex min-w-0 items-center gap-0.5 whitespace-nowrap leading-[1.2]">
          <span class="text-[13px] text-text-1">{{
            $t('activityPromotions.detail.pendingReward')
          }}</span>
          <span class="flex items-center gap-[3px]">
            <span class="text-xl font-[600] text-theme-primary">{{ pendingAmountText }}</span>
            <span v-if="summary.currency" class="text-xs text-text-1">
              ({{ summary.currency }})
            </span>
          </span>
        </div>
        <p v-if="kind === 'singleDeposit'" class="shrink-0 text-sm text-text-2">
          {{
            $t('activityPromotions.detail.currentRound', {
              current: summary.currentRound,
              total: summary.totalRounds
            })
          }}
        </p>
        <button
          type="button"
          class="shrink-0 rounded-lg px-8 font-[700] text-text-4 disabled:cursor-not-allowed"
          :class="[
            isDesktop ? 'h-12 min-w-[168px] text-base' : 'h-10 w-full text-sm',
            canClaim ? 'bg-theme-primary' : 'bg-theme-2'
          ]"
          :disabled="!canClaim"
          @click="handleClaim"
        >
          {{ $t('activityPromotions.detail.claimNow') }}
        </button>
      </div>

      <div v-if="kind === 'cumulativeDeposit'" class="mt-3 grid grid-cols-2 gap-3">
        <div class="flex items-center justify-between rounded-lg bg-bg-3 px-4 py-3 text-sm">
          <span class="text-text-2">{{ $t('activityPromotions.detail.unclaimedCount') }}</span>
          <span class="font-[700] text-text-1">{{ summary.unclaimedCount }}</span>
        </div>
        <div class="flex items-center justify-between rounded-lg bg-bg-3 px-4 py-3 text-sm">
          <span class="text-text-2">{{ $t('activityPromotions.detail.depositedAmount') }}</span>
          <span class="font-[700] text-text-1">{{ depositedAmountText }}</span>
        </div>
      </div>
    </section>

    <section v-if="isDesktop" class="rounded-[20px] bg-bg-2 p-6">
      <h3 class="mb-6 text-sm font-[700] text-text-1">
        {{ $t(`activityPromotions.detail.section.${kind}`) }}
      </h3>
      <div class="overflow-hidden rounded-2xl">
        <table
          class="recharge-tier-table w-full border-separate border-spacing-0 text-center text-sm"
        >
          <thead>
            <tr class="bg-theme-3 text-theme-primary">
              <th class="h-11 px-2 font-[700]">
                {{ depositColumnLabel }}
              </th>
              <th class="h-11 px-2 font-[700]">
                {{ rewardColumnLabel }}
              </th>
              <th v-if="isRateReward" class="h-11 px-2 font-[700]">
                {{ $t('activityPromotions.detail.capAmount') }}
              </th>
              <th class="h-11 px-2 font-[700]">
                {{ $t('activityPromotions.detail.status') }}
              </th>
            </tr>
          </thead>
          <tbody class="bg-bg-4">
            <tr v-for="(tier, index) in summary.tiers" :key="index">
              <td class="h-11 px-2 font-[700] text-text-1">
                {{ tier.depositText }}
              </td>
              <td class="h-11 px-2 font-[700] text-text-1">
                {{ tier.rewardText }}
                <span
                  v-if="summary.currency && !isRateReward"
                  class="text-xs font-[400] text-text-2"
                >
                  {{ summary.currency }}
                </span>
              </td>
              <td v-if="isRateReward" class="h-11 px-2 font-[700] text-text-1">
                {{ tier.capText }}
                <span
                  v-if="summary.currency && tier.capText"
                  class="text-xs font-[400] text-text-2"
                >
                  {{ summary.currency }}
                </span>
              </td>
              <td class="h-11 px-2 text-text-2">
                <img
                  :src="tier.achieved ? achievedStatusIcon : pendingStatusIcon"
                  alt=""
                  class="mx-auto h-4 w-4"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        v-if="introHtml"
        class="promotion-rich-text mt-6 text-sm leading-relaxed text-text-1"
        v-html="introHtml"
      />
    </section>

    <template v-else>
      <section class="flex flex-col gap-2.5">
        <PromotionSectionTitle :is-desktop="false" />
        <p class="text-sm leading-[1.2] text-text-1">
          {{ $t(`activityPromotions.detail.section.${kind}`) }}
        </p>
        <div class="overflow-hidden rounded-xl border border-opacity-10">
          <table class="recharge-tier-table w-full border-separate border-spacing-0 text-center">
            <thead>
              <tr class="bg-theme-3 text-[11px] text-theme-primary">
                <th class="h-[35px] px-1 font-[400]">
                  {{ depositColumnLabel }}
                </th>
                <th class="h-[35px] px-1 font-[400]">
                  {{ rewardColumnLabel }}
                </th>
                <th v-if="isRateReward" class="h-[35px] px-1 font-[400]">
                  {{ $t('activityPromotions.detail.capAmount') }}
                </th>
                <th class="h-[35px] px-1 font-[400]">
                  {{ $t('activityPromotions.detail.status') }}
                </th>
              </tr>
            </thead>
            <tbody class="bg-bg-4 text-text-1">
              <tr v-for="(tier, index) in summary.tiers" :key="index">
                <td class="h-[35px] px-1 text-xs font-[700]">
                  {{ tier.depositText }}
                </td>
                <td class="h-[35px] px-1">
                  <span class="inline-flex items-center gap-0.5">
                    <span class="text-xs font-[700]">{{ tier.rewardText }}</span>
                    <span v-if="summary.currency && !isRateReward" class="text-[10px]">{{
                      summary.currency
                    }}</span>
                  </span>
                </td>
                <td v-if="isRateReward" class="h-[35px] px-1">
                  <span class="inline-flex items-center gap-0.5">
                    <span class="text-xs font-[700]">{{ tier.capText }}</span>
                    <span v-if="summary.currency && tier.capText" class="text-[10px]">{{
                      summary.currency
                    }}</span>
                  </span>
                </td>
                <td class="h-[35px] px-1 text-text-2">
                  <img
                    :src="tier.achieved ? achievedStatusIcon : pendingStatusIcon"
                    alt=""
                    class="mx-auto h-4 w-4"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div
        v-if="introHtml"
        class="promotion-rich-text text-sm leading-relaxed text-text-1"
        v-html="introHtml"
      />
    </template>

    <ClaimSuccessPopup
      v-model:visible="showClaimSuccess"
      :amount="claimAmount"
      :currency-symbol="claimCurrency"
      :title="t('rewardCenter.claimSuccessTitle')"
      :desc="t('rewardCenter.claimSuccessDesc')"
      :button-text="t('rewardCenter.ok')"
      @confirm="handleClaimConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import achievedStatusIcon from '@/static/svg/promotions/check1.png'
import pendingStatusIcon from '@/static/svg/promotions/check.svg?url'
import { formatBalance, getCurrentCurrency } from '@/utils/locale'
import type { PromotionRewardSummary, RechargePromotionDetailKind } from '../detail-presentation'
import PromotionSectionTitle from './PromotionSectionTitle.vue'

const props = defineProps<{
  kind: RechargePromotionDetailKind
  summary: PromotionRewardSummary
  introHtml?: string
  isDesktop: boolean
}>()

const { t } = useI18n()
const showClaimSuccess = ref(false)
const claimAmount = ref('0.00')
const claimCurrency = ref(getCurrentCurrency())
const claimed = ref(false)

const isRateReward = computed(() => props.summary.activityType === 0)
const depositColumnLabel = computed(() => {
  if (isRateReward.value || props.kind !== 'singleDeposit') {
    return t('activityPromotions.detail.depositAmount')
  }
  return t('activityPromotions.detail.singleDepositAmount')
})
const rewardColumnLabel = computed(() =>
  isRateReward.value
    ? t('activityPromotions.detail.rewardRate')
    : t('activityPromotions.detail.rewardAmount')
)
const pendingAmount = computed(() => (claimed.value ? 0 : props.summary.pendingAmount))
const pendingAmountText = computed(() => formatBalance(pendingAmount.value))
const depositedAmountText = computed(() => formatBalance(props.summary.depositedAmount))
const canClaim = computed(() => props.summary.selfClaim && pendingAmount.value > 0)

watch(
  () => [props.kind, props.summary.pendingAmount, props.summary.currency] as const,
  () => {
    claimed.value = false
  }
)

const handleClaim = () => {
  if (!canClaim.value) {
    return
  }

  claimAmount.value = formatBalance(props.summary.pendingAmount)
  claimCurrency.value = props.summary.currency || getCurrentCurrency()
  showClaimSuccess.value = true
}

const handleClaimConfirm = () => {
  claimed.value = true
}
</script>

<style scoped>
.recharge-tier-table th,
.recharge-tier-table td {
  border-right: 1px solid var(--color-opacity-10);
  border-bottom: 1px solid var(--color-opacity-10);
}

.recharge-tier-table th:last-child,
.recharge-tier-table td:last-child {
  border-right: none;
}

.recharge-tier-table tr:last-child td {
  border-bottom: none;
}

.promotion-rich-text :deep(img) {
  max-width: 100%;
  height: auto;
}

.promotion-rich-text :deep(p) {
  margin: 8px 0;
}
</style>
