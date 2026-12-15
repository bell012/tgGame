<template>
  <div class="flex flex-col" :class="isDesktop ? 'gap-4' : 'gap-5'">
    <section
      class="bg-bg-2"
      :class="
        isDesktopSingleDeposit
          ? 'rounded-[16px] p-6'
          : isDesktop
            ? 'rounded-[20px] px-5 py-4'
            : 'rounded-[10px] p-3'
      "
    >
      <div
        :class="
          isDesktopSingleDeposit
            ? 'flex flex-wrap items-center justify-end gap-x-9 gap-y-3'
            : isDesktop
              ? 'flex flex-wrap items-center justify-end gap-4'
              : 'flex flex-col gap-3'
        "
      >
        <div
          class="min-w-0"
          :class="
            isDesktop
              ? 'flex-auto'
              : isSingleDeposit
                ? 'flex items-center justify-between gap-2'
                : ''
          "
        >
          <div
            v-if="isDesktop"
            class="flex flex-wrap items-center"
            :class="isDesktopSingleDeposit ? 'gap-x-4 gap-y-1' : 'gap-2'"
          >
            <span
              v-if="isDesktopSingleDeposit"
              class="flex items-center gap-2 text-base text-text-1"
            >
              <PendingRewardIcon aria-hidden="true" class="h-5 w-5 shrink-0" />
              {{ $t('activityPromotions.detail.pendingReward') }}
            </span>
            <span v-else class="text-sm text-text-1">
              {{ $t('activityPromotions.detail.pendingReward') }}
            </span>
            <span
              class="font-[700] leading-none text-theme-primary"
              :class="isDesktopSingleDeposit ? 'min-w-0 break-all text-[40px]' : 'text-[28px]'"
            >
              {{ pendingAmountText }}
            </span>
            <span
              v-if="summary.currency"
              class="text-text-1"
              :class="isDesktopSingleDeposit ? 'text-base' : 'text-sm'"
            >
              ({{ summary.currency }})
            </span>
          </div>
          <div
            v-else-if="isSingleDeposit || isCumulativeDeposit"
            class="flex min-w-0 items-center gap-0.5 whitespace-nowrap leading-[1.2]"
          >
            <span class="text-[13px] text-text-1">{{
              $t('activityPromotions.detail.pendingReward')
            }}</span>
            <span class="text-[15px] font-[700] text-theme-primary">{{ pendingAmountText }}</span>
            <span v-if="summary.currency" class="text-[13px] text-text-1">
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
          <p
            v-if="isSingleDeposit && !isDesktop"
            class="shrink-0 whitespace-nowrap text-[13px] leading-[1.2] text-text-1"
          >
            {{ $t('activityPromotions.detail.currentRoundLabel')
            }}<span class="font-[700] text-theme-primary">{{ summary.currentRound }}</span
            ><span class="text-text-2">/{{ summary.totalRounds }}</span>
          </p>
        </div>
        <p
          v-if="isDesktopSingleDeposit"
          class="shrink-0 whitespace-nowrap border-l border-icon-3 pl-4 text-xs leading-8 text-text-1"
        >
          {{ $t('activityPromotions.detail.currentRoundLabel')
          }}<span class="font-[700] text-theme-primary">{{ summary.currentRound }}</span
          ><span>/{{ summary.totalRounds }}</span>
        </p>
        <div v-if="isCumulativeDeposit && !isDesktop" class="flex items-stretch rounded-lg bg-bg-3">
          <div class="flex flex-1 flex-col items-center justify-center gap-1 py-3">
            <span class="text-lg font-[700] leading-none text-text-1">{{
              summary.unclaimedCount
            }}</span>
            <span class="text-xs text-text-2">{{
              $t('activityPromotions.detail.unclaimedCount')
            }}</span>
          </div>
          <div class="my-3 w-px shrink-0 bg-opacity-10" />
          <div class="flex flex-1 flex-col items-center justify-center gap-1 py-3">
            <span class="text-lg font-[700] leading-none text-text-1">{{
              depositedAmountText
            }}</span>
            <span class="text-xs text-text-2">{{
              $t('activityPromotions.detail.depositedAmount')
            }}</span>
          </div>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-lg px-8 font-[700] text-text-4 disabled:cursor-not-allowed"
          :class="[
            isDesktop
              ? 'h-12 w-[240px] max-w-full'
              : isSingleDeposit || isCumulativeDeposit
                ? 'h-11 w-full'
                : 'h-10 w-full',
            isDesktop && !isSingleDeposit ? 'text-base' : 'text-sm',
            canClaim ? 'bg-theme-primary' : 'bg-theme-2'
          ]"
          :disabled="!canClaim || claiming"
          @click="handleClaim"
        >
          {{
            summary.rewardClaimed
              ? $t('activityPromotions.detail.claimed')
              : $t('activityPromotions.detail.claimNow')
          }}
        </button>
      </div>

      <div v-if="isCumulativeDeposit && isDesktop" class="mt-3 grid grid-cols-2 gap-3">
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

    <section
      v-if="summary.tiers.length || (isDesktop && (introImage || introHtml))"
      :class="isDesktop ? 'rounded-[20px] bg-bg-2 p-6' : 'flex flex-col gap-2.5'"
    >
      <template v-if="summary.tiers.length">
        <h3 v-if="isDesktop" class="mb-6 text-sm font-[700] text-text-1">
          {{ $t(`activityPromotions.detail.section.${kind}`) }}
        </h3>
        <template v-else>
          <PromotionSectionTitle :is-desktop="false" />
          <p class="text-sm leading-[1.2] text-text-1">
            {{ $t(`activityPromotions.detail.section.${kind}`) }}
          </p>
        </template>
        <div
          class="overflow-hidden"
          :class="isDesktop ? 'rounded-2xl' : 'rounded-xl border border-opacity-10'"
        >
          <table
            class="recharge-tier-table w-full border-separate border-spacing-0 text-center"
            :class="{ 'text-sm': isDesktop }"
          >
            <thead>
              <tr
                class="bg-theme-3 text-theme-primary"
                :class="isDesktop ? 'font-[700]' : 'text-[11px] font-[400]'"
              >
                <th :class="headCellClass">
                  {{ depositColumnLabel }}
                </th>
                <th :class="headCellClass">
                  {{ rewardColumnLabel }}
                </th>
                <th v-if="isRateReward" :class="headCellClass">
                  {{ $t('activityPromotions.detail.capAmount') }}
                </th>
                <th :class="headCellClass">
                  {{ $t('activityPromotions.detail.status') }}
                </th>
              </tr>
            </thead>
            <tbody class="bg-bg-4" :class="{ 'text-text-1': !isDesktop }">
              <tr v-for="(tier, index) in summary.tiers" :key="index">
                <td
                  :class="[
                    bodyCellClass,
                    isDesktop ? 'font-[700] text-text-1' : 'text-xs font-[700]'
                  ]"
                >
                  {{ tier.depositText }}
                </td>
                <td :class="[bodyCellClass, { 'font-[700] text-text-1': isDesktop }]">
                  <span :class="{ 'inline-flex items-center gap-0.5': !isDesktop }">
                    <span :class="{ 'text-xs font-[700]': !isDesktop }">{{ tier.rewardText }}</span>
                    <span
                      v-if="summary.currency && !isRateReward"
                      :class="isDesktop ? 'text-xs font-[400] text-text-2' : 'text-[10px]'"
                    >
                      {{ summary.currency }}
                    </span>
                  </span>
                </td>
                <td
                  v-if="isRateReward"
                  :class="[bodyCellClass, { 'font-[700] text-text-1': isDesktop }]"
                >
                  <span :class="{ 'inline-flex items-center gap-0.5': !isDesktop }">
                    <span :class="{ 'text-xs font-[700]': !isDesktop }">{{ tier.capText }}</span>
                    <span
                      v-if="summary.currency && tier.capText"
                      :class="isDesktop ? 'text-xs font-[400] text-text-2' : 'text-[10px]'"
                    >
                      {{ summary.currency }}
                    </span>
                  </span>
                </td>
                <td :class="[bodyCellClass, 'text-text-2']">
                  <img
                    v-if="tier.achieved"
                    :src="achievedStatusIcon"
                    alt=""
                    class="mx-auto h-4 w-4"
                  />
                  <PendingStatusIcon v-else class="inline-block h-4 w-4 text-icon-2" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <img
        v-if="introImage && isDesktop"
        :src="introImage"
        alt=""
        class="mt-6 w-full rounded-[20px]"
      />
      <div
        v-else-if="introHtml && isDesktop"
        class="promotion-rich-text mt-6 text-sm leading-relaxed text-text-1"
        v-html="introHtml"
      />
    </section>

    <img v-if="introImage && !isDesktop" :src="introImage" alt="" class="w-full rounded-[16px]" />
    <div
      v-else-if="introHtml && !isDesktop"
      class="promotion-rich-text text-sm leading-relaxed text-text-1"
      v-html="introHtml"
    />

    <ClaimSuccessPopup
      v-model:visible="showClaimSuccess"
      :amount="claimAmount"
      :currency-symbol="claimCurrency"
      :title="t('rewardCenter.claimSuccessTitle')"
      :desc="t('rewardCenter.claimSuccessDesc')"
      :button-text="t('rewardCenter.ok')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import { useUserStore } from '@/stores/user'
import achievedStatusIcon from '@/static/svg/promotions/check1.png'
import PendingStatusIcon from '@/static/svg/promotions/check.svg?component'
import PendingRewardIcon from '@/static/svg/promotions/yongjin.svg?component'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, getCurrentCurrency } from '@/utils/locale'
import type { PromotionRewardSummary, RechargePromotionDetailKind } from '../detail-presentation'
import PromotionSectionTitle from './PromotionSectionTitle.vue'

const props = defineProps<{
  kind: RechargePromotionDetailKind
  summary: PromotionRewardSummary
  rowId?: string | number
  introHtml?: string
  introImage?: string
  isDesktop: boolean
}>()

const emit = defineEmits<{
  claimed: []
}>()

const { t } = useI18n()
const userStore = useUserStore()
const showClaimSuccess = ref(false)
const claimAmount = ref('0.00')
const claimCurrency = ref(getCurrentCurrency())
const claiming = ref(false)

const isRateReward = computed(() => props.summary.moneyType === 2)
const isRandomReward = computed(() => props.summary.moneyType === 1)
const isSingleDeposit = computed(() => props.kind === 'singleDeposit')
const isDesktopSingleDeposit = computed(() => props.isDesktop && isSingleDeposit.value)
const isCumulativeDeposit = computed(() => props.kind === 'cumulativeDeposit')
const headCellClass = computed(() =>
  props.isDesktop ? 'h-11 px-2 font-[700]' : 'h-[35px] px-1 font-[400]'
)
const bodyCellClass = computed(() => (props.isDesktop ? 'h-11 px-2' : 'h-[35px] px-1'))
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
const pendingAmount = computed(() => props.summary.pendingAmount)
const pendingAmountText = computed(() =>
  isRandomReward.value ? '***' : formatBalance(pendingAmount.value)
)
const depositedAmountText = computed(() => formatBalance(props.summary.depositedAmount))
const canClaim = computed(
  () => !userStore.isTrialAccount && props.summary.selfClaim && pendingAmount.value > 0
)

const handleClaim = async () => {
  if (!canClaim.value || claiming.value || props.rowId == null || props.rowId === '') {
    return
  }

  claiming.value = true
  try {
    const response = ensureApiBusinessSuccess(
      await Api.rewardCenter.obtainRechargeActivityReward({
        rowId: props.rowId
      })
    )
    const claimedAmount = Number(response.result?.amount)
    claimAmount.value = formatBalance(Number.isFinite(claimedAmount) ? claimedAmount : 0)
    claimCurrency.value = props.summary.currency || getCurrentCurrency()
    showClaimSuccess.value = true
    emit('claimed')
  } catch {
    // 失败提示由请求层弹出
  } finally {
    claiming.value = false
  }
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
