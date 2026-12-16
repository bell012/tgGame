<template>
  <section class="rounded-[10px] bg-bg-2 p-3 sm:rounded-2xl sm:p-6">
    <div
      class="flex flex-wrap items-center gap-x-1 gap-y-1 text-[13px] text-text-1 sm:gap-2 sm:text-base sm:font-bold"
    >
      <RewardIcon v-if="isDesktop" class="h-5 w-5 shrink-0" aria-hidden="true" />
      {{ t('activityPromotions.registration.availableReward') }}
      <span v-if="isDesktop && currency">({{ currency }})</span>
      <template v-if="!isDesktop">
        <span class="text-xl font-bold leading-none text-theme-primary">{{ amountText }}</span>
        <span v-if="currency">({{ currency }})</span>
      </template>
    </div>
    <div
      class="mt-5 flex flex-col gap-5 sm:mt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4"
    >
      <div v-if="isDesktop" class="min-w-0">
        <p class="break-words text-[40px] font-bold leading-none text-theme-primary">
          {{ desktopAmount }}
        </p>
        <p class="mt-3 text-base font-bold text-text-2">{{ participation }}</p>
      </div>
      <button
        v-if="!isAutomatic || isClaimed || isIncomplete"
        type="button"
        class="registration-action"
        :class="isClaimed ? 'bg-theme-2' : 'bg-theme-primary disabled:opacity-50'"
        :disabled="!canActivate"
        :aria-busy="isClaiming"
        @click="handleAction"
      >
        {{ claimButtonText }}
      </button>
      <div v-else class="registration-action bg-theme-primary">
        {{ t('activityPromotions.registration.automaticDispatch') }}
      </div>
      <p v-if="!isDesktop" class="text-center text-xs text-text-2">{{ participation }}</p>
    </div>
  </section>

  <section :class="isDesktop ? 'rounded-2xl bg-bg-2 p-6' : 'flex flex-col gap-3'">
    <PromotionSectionTitle v-if="!isDesktop" :is-desktop="false" />
    <h3 class="text-sm text-text-1 sm:mb-4 sm:text-base sm:font-bold">
      {{ t('activityPromotions.registration.reward') }}
    </h3>
    <PromotionRewardTable :is-desktop="isDesktop">
      <template #head>
        <tr>
          <th scope="col" class="registration-heading">
            {{ t('activityPromotions.registration.trigger') }}
          </th>
          <th scope="col" class="registration-heading">
            {{ t('activityPromotions.detail.rewardAmount') }}
          </th>
          <th scope="col" class="registration-heading">
            {{ t('activityPromotions.detail.status') }}
          </th>
        </tr>
      </template>
      <tr class="text-xs font-bold sm:text-sm">
        <td class="registration-cell">{{ t('activityPromotions.registration.triggerValue') }}</td>
        <td class="registration-cell">
          <template v-if="amount !== undefined">
            <span>{{ isDesktop ? desktopAmount : mobileTableAmount }}</span>
            <span v-if="!isDesktop && currency" class="ml-0.5 text-[10px] font-normal">{{
              currency
            }}</span>
          </template>
          <p v-if="ticketName" class="mt-1 text-theme-primary">{{ ticketName }}</p>
          <span v-else-if="amount === undefined">—</span>
        </td>
        <td
          class="registration-cell"
          :class="isClaimed || isPending ? 'text-theme-primary' : 'text-text-3'"
        >
          {{ claimStatusText }}
        </td>
      </tr>
    </PromotionRewardTable>
    <img v-if="rulesImage" :src="rulesImage" alt="" class="mt-2 w-full rounded-xl sm:mt-4" />
    <div
      v-else-if="isRichText"
      class="registration-rules mt-2 text-sm leading-relaxed text-text-2 sm:mt-4"
      v-html="rules"
    />
    <p
      v-else-if="rules"
      class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-2 sm:mt-4"
    >
      {{ rules }}
    </p>
  </section>

  <ClaimSuccessPopup
    v-model:visible="showClaimSuccess"
    :amount="claimedAmount"
    :currency-symbol="claimedCurrency"
    :title="t('rewardCenter.claimSuccessTitle')"
    :desc="claimedAmount === undefined ? '' : t('rewardCenter.claimSuccessDesc')"
    :button-text="t('rewardCenter.ok')"
    :show-close-button="isDesktop"
  >
    <template v-if="claimedVoucher" #voucher>
      <TicketVoucherCard :data="claimedVoucher" />
    </template>
  </ClaimSuccessPopup>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type {
  ActivityListItem,
  ReceiveRegistrationRewardResult,
  RegistrationActivityDetailResult
} from '@/api/interface/activity'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import RewardIcon from '@/static/svg/promotions/yongjin.svg?component'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { ensureApiBusinessSuccess, isApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatUsDateTime12h } from '@/utils/date'
import { formatBalance, getCurrencySymbol, getFormattedBalance } from '@/utils/locale'
import { globalShowToast } from '@/utils/toast'
import TicketVoucherCard from '@/views/activity/ticket/layout/popups/result/TicketVoucherCard.vue'
import {
  resolveLanguageInfo,
  TICKET_TYPE_TO_GAME_ID
} from '@/views/activity/ticket/shared/mappers/mbTicketMapper'
import type { TicketGameId, TicketVoucherCardData } from '@/views/activity/ticket/shared/types'
import { getVoucherIcon } from '@/views/activity/vouchers/voucherIcons'
import {
  getActivityChannelContent,
  getActivityRuleDesc,
  resolvePromotionActivityConfig,
  toPromotionImageUrl
} from '../shared'
import PromotionRewardTable from './PromotionRewardTable.vue'
import PromotionSectionTitle from './PromotionSectionTitle.vue'

const props = defineProps<{
  activity: ActivityListItem
  isDesktop: boolean
}>()

const { t, locale } = useI18n()
const { currentCurrencyCode } = useDisplayCurrency()
const authModal = useAuthModalStore()
const user = useUserStore()

const activityId = computed(() => props.activity.rowId)
const memberTrace = computed(() => user.userInfo?.traceId)
const memberDetail = ref<RegistrationActivityDetailResult>()
const claimResult = ref<ReceiveRegistrationRewardResult>()
const claimConfirmed = ref(false)
const isClaiming = ref(false)
const showClaimSuccess = ref(false)
let detailRequestId = 0
let activityVersion = 0

const config = computed(() =>
  resolvePromotionActivityConfig(props.activity, currentCurrencyCode.value)
)
const currency = computed(() => {
  const configCurrency = Object.entries(props.activity.config ?? {}).find(
    ([, value]) => value && value === config.value
  )?.[0]
  return config.value?.currency || configCurrency || props.activity.currencyList?.[0] || ''
})
const amount = computed(() => {
  const value = config.value?.reward?.amount
  const numeric = Number(value)
  return value != null && Number.isFinite(numeric) ? numeric : undefined
})
const amountText = computed(() => (amount.value === undefined ? '—' : formatBalance(amount.value)))
const mobileTableAmount = computed(() => (amount.value === undefined ? '' : String(amount.value)))
const desktopAmount = computed(() =>
  amount.value === undefined
    ? amountText.value
    : `${currency.value ? getCurrencySymbol(currency.value).trim() + ' ' : ''}${amountText.value}`
)

const ticketLabels: Record<TicketGameId, string> = {
  cash_voucher: 'cashVoucher',
  lucky_red_envelope: 'redPacketVoucher',
  golden_egg: 'goldenEggVoucher',
  lucky_spin: 'luckySpinVoucher',
  mystery_box: 'mysteryBoxVoucher'
}
const ticketName = computed(() => {
  const reward = config.value?.reward
  const ticket = TICKET_TYPE_TO_GAME_ID[Number(reward?.ticketType)]
  if (ticket) return t(`vouchers.${ticketLabels[ticket]}`)
  return Number(reward?.ticketId) > 0 ? t('activityPromotions.registration.voucher') : ''
})

const participation = computed(() => t('activityPromotions.registration.participation'))
const isAutomatic = computed(() => Number(config.value?.dispatchType) === 1)
const isActive = computed(() => Number(props.activity.status) === 2)
const memberStatus = computed(() => Number(memberDetail.value?.status))
const isClaimed = computed(() => claimConfirmed.value || memberStatus.value === 2)
const isPending = computed(() => !isClaimed.value && memberStatus.value === 1)
const isIncomplete = computed(() => !isClaimed.value && memberStatus.value === 3)
const canClaim = computed(
  () => Boolean(memberTrace.value) && !user.isTrialAccount && !isAutomatic.value && isPending.value
)
const canActivate = computed(
  () => !isClaiming.value && (canClaim.value || (!memberTrace.value && isActive.value))
)
const claimStatusText = computed(() => {
  if (isClaimed.value) return t('activityPromotions.detail.claimed')
  if (isPending.value) return t('activityPromotions.registration.claimable')
  if (isIncomplete.value || !memberTrace.value) return t('activityPromotions.registration.waiting')
  return '—'
})
const claimButtonText = computed(() => {
  if (isClaimed.value) return t('activityPromotions.detail.claimed')
  return t('activityPromotions.detail.claimNow')
})

const claimedAmount = computed(() => {
  const value = Number(claimResult.value?.amount)
  return Number.isFinite(value) && value > 0 ? formatBalance(value) : undefined
})
const claimedCurrency = computed(() => claimResult.value?.currency || currency.value)
const claimedVoucher = computed<TicketVoucherCardData | undefined>(() => {
  const result = claimResult.value
  if (!result) return

  const ticket = result.ticket
  const ticketId = ticket?.ticketId ?? result.ticketId
  if (!ticket && !(Number(ticketId) > 0)) return

  const ticketType = Number(ticket?.type ?? config.value?.reward?.ticketType)
  const type = TICKET_TYPE_TO_GAME_ID[ticketType]
  const copy = resolveLanguageInfo(ticket?.languageInfo, locale.value)
  const maxAmount = Number(ticket?.maxAmount ?? ticket?.amount)
  return {
    id: String(ticketId ?? activityId.value),
    type: type ?? '',
    title:
      copy?.name ||
      (type ? t(`vouchers.${ticketLabels[type]}`) : t('activityPromotions.registration.voucher')),
    icon: getVoucherIcon(ticketType),
    rewardText:
      copy?.description ||
      (maxAmount > 0
        ? getFormattedBalance(maxAmount, ticket?.currency || claimedCurrency.value)
        : ''),
    expiresAt: ticket?.expireTime ? formatUsDateTime12h(ticket.expireTime) : ''
  }
})

const loadMemberDetail = async () => {
  const requestId = ++detailRequestId
  const id = activityId.value
  if (id == null || !memberTrace.value || user.isTrialAccount) return

  try {
    const response = await Api.activity.queryRegistrationActivityDetail({ activityId: id })
    if (requestId === detailRequestId) {
      memberDetail.value = isApiBusinessSuccess(response) ? response.result : undefined
    }
  } catch {
    if (requestId === detailRequestId) memberDetail.value = undefined
  }
}

watch(
  [activityId, memberTrace],
  () => {
    activityVersion += 1
    memberDetail.value = undefined
    claimResult.value = undefined
    showClaimSuccess.value = false
    claimConfirmed.value = false
    isClaiming.value = false
    void loadMemberDetail()
  },
  { immediate: true, flush: 'sync' }
)

onBeforeUnmount(() => {
  detailRequestId += 1
  activityVersion += 1
})

const handleAction = async () => {
  if (!canActivate.value) return
  if (!memberTrace.value) {
    authModal.openRegisterModal()
    return
  }

  const id = activityId.value
  if (id == null) return

  const version = activityVersion
  isClaiming.value = true
  try {
    const response = ensureApiBusinessSuccess(
      await Api.activity.receiveRegistrationActivityReward({ activityId: id })
    )
    if (version !== activityVersion) return
    if (response.result?.success === false) {
      globalShowToast({ message: t('activityPromotions.registration.claimFailed'), type: 'fail' })
      return
    }

    claimResult.value = response.result
    claimConfirmed.value = true
    showClaimSuccess.value = true
    void user.refreshBalance({ force: true })
  } catch {
    // 请求层处理接口失败提示。
  } finally {
    if (version === activityVersion) {
      await loadMemberDetail()
      if (version === activityVersion) isClaiming.value = false
    }
  }
}

const channelRules = computed(() => {
  void locale.value
  return getActivityChannelContent(props.activity, props.isDesktop ? 'pc' : 'h5')
})
const rulesImage = computed(() =>
  channelRules.value.isImage === 1 ? toPromotionImageUrl(channelRules.value.content) : ''
)
const rules = computed(
  () =>
    (channelRules.value.isImage === 2 && channelRules.value.content) ||
    getActivityRuleDesc(props.activity, currentCurrencyCode.value)
)
const isRichText = computed(() => /<\/?[a-z][^>]*>/i.test(rules.value))
</script>

<style scoped>
.registration-action {
  @apply flex h-10 w-full shrink-0 items-center justify-center rounded-lg px-3 text-center text-sm font-bold text-text-4 sm:h-12 sm:w-[280px] sm:max-w-[55%];
}

.registration-heading {
  @apply h-[35px] w-1/3 px-1 font-normal sm:h-11 sm:px-2;
}

.registration-cell {
  @apply h-[100px] px-1 py-2 sm:h-20 sm:px-2;
}

.registration-rules :deep(p + p),
.registration-rules :deep(li + li) {
  margin-top: 0.75em;
}

.registration-rules :deep(img) {
  max-width: 100%;
  height: auto;
}
</style>
