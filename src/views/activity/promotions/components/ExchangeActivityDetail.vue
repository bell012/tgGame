<template>
  <div
    class="flex flex-col text-text-1"
    :class="isDesktop ? 'gap-4 pb-4' : 'min-h-0 flex-1 gap-2.5 p-3.5 pb-10'"
  >
    <section
      class="exchange-banner relative shrink-0 overflow-hidden bg-cover bg-center"
      :class="
        isDesktop ? 'aspect-[1032/240] rounded-[20px]' : 'mb-2.5 aspect-[347/150] rounded-[10px]'
      "
      :style="{ backgroundImage: `url(${isDesktop ? desktopBackground : mobileBackground})` }"
    >
      <div
        class="absolute left-0 top-0 flex items-center gap-1.5"
        :class="isDesktop ? 'h-[12.5%] px-3 text-sm' : 'h-[26px] px-2.5 text-[10px]'"
      >
        <StateLogo
          class="exchange-badge absolute inset-0 h-full w-[calc(100%+20px)]"
          preserveAspectRatio="none"
        />
        <svg
          class="relative size-[1.2em] text-white"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M4 3h7l10 10a2 2 0 0 1 0 2.8L15.8 21a2 2 0 0 1-2.8 0L3 11V4a1 1 0 0 1 1-1Zm3.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"
          />
        </svg>
        <span class="relative font-bold text-white">{{ label('badge') }}</span>
      </div>
      <div
        class="absolute -translate-y-1/2 text-white"
        :class="isDesktop ? 'left-[13.4%] top-1/2 w-[39%]' : 'left-4 top-[57%] w-[51%]'"
      >
        <h2
          :class="
            isDesktop
              ? 'text-[3.9cqw] font-bold leading-tight'
              : 'font-impact text-[8cqw] leading-tight'
          "
        >
          {{ label('title') }}
        </h2>
        <p class="mt-[1.2cqw] leading-tight" :class="isDesktop ? 'text-[2.4cqw]' : 'text-[3.5cqw]'">
          {{ label(isDesktop ? 'desktopSubtitle' : 'subtitle') }}
        </p>
        <p
          v-if="activityEnd"
          :class="isDesktop ? 'mt-[1.3cqw] text-[1.95cqw] font-semibold' : 'mt-[4cqw] text-[3cqw]'"
        >
          {{ t('checkIn.promoEndsAt', { date: activityEnd }) }}
        </p>
      </div>
    </section>

    <section class="rounded-xl bg-bg-2" :class="isDesktop ? 'px-6 py-5' : 'p-3'">
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h3 class="font-bold">{{ label('rewards') }}</h3>
        <button
          type="button"
          class="inline-flex items-center gap-1 text-theme-primary disabled:opacity-60"
          :class="isDesktop ? 'text-sm' : 'text-xs'"
          :disabled="submitting || (loading && !historyCode)"
          @click="openHistory"
        >
          {{ t('redPacketPanel.redemptionHistory') }}
          <span v-if="isDesktop" aria-hidden="true">›</span>
        </button>
      </div>
      <div
        class="overflow-hidden rounded-xl border border-bg-3 bg-bg-4"
        :aria-busy="loading || loadingHistory"
      >
        <table
          class="exchange-table w-full table-fixed text-center text-xs"
          :class="isDesktop ? 'sm:text-sm' : ''"
        >
          <thead class="bg-theme-3 text-theme-primary">
            <tr>
              <th
                v-for="column in columns"
                :key="column"
                scope="col"
                class="px-1 py-2.5 font-medium"
              >
                {{ label(column) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr class="font-bold" :class="isDesktop ? 'h-[78px]' : 'h-[66px]'">
              <td class="break-words px-1 text-secondary-7">{{ reward }}</td>
              <td class="px-1">{{ slots }}</td>
              <td class="break-words px-1">{{ claimedAmount }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        v-if="detailFailed"
        class="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-2"
        role="status"
      >
        {{ label('loadFailed') }}
        <button type="button" class="text-theme-primary" @click="loadDetail">
          {{ label('retry') }}
        </button>
      </div>
    </section>

    <section class="rounded-xl bg-bg-2" :class="isDesktop ? 'px-6 py-5' : 'p-3'">
      <form @submit.prevent="redeem">
        <label for="exchange-promo-code" class="mb-2.5 block font-bold">{{
          label('promoCode')
        }}</label>
        <div
          class="grid"
          :class="isDesktop ? 'grid-cols-[minmax(0,1fr)_160px] gap-x-4 gap-y-2' : 'gap-y-2'"
        >
          <div class="flex min-w-0 gap-2" :class="{ 'flex-col': !isDesktop }">
            <input
              id="exchange-promo-code"
              ref="codeInput"
              v-model.trim="promoCode"
              class="min-w-0 rounded-lg border border-bg-3 bg-bg-9 px-3 text-sm placeholder:text-text-3 focus:border-theme-primary focus:outline-none"
              :class="isDesktop ? 'h-12 flex-1' : 'h-11 w-full'"
              :placeholder="label('enterCode')"
              :disabled="submitting"
              :aria-invalid="promoCodeMismatch || undefined"
              :aria-describedby="formError ? 'exchange-redeem-error' : undefined"
              autocapitalize="off"
              autocomplete="off"
              :spellcheck="false"
              required
              @input="clearInputMessages"
            />
            <input
              v-if="detail?.verifyRequired"
              v-model.trim="verifyCode"
              :aria-label="label('verifyCode')"
              :placeholder="label('verifyCode')"
              :disabled="submitting"
              autocomplete="one-time-code"
              class="h-11 min-w-0 rounded-lg border border-bg-3 bg-bg-9 px-3 text-sm placeholder:text-text-3 focus:border-theme-primary focus:outline-none"
              required
            />
          </div>
          <p
            v-if="formError"
            id="exchange-redeem-error"
            role="alert"
            class="text-secondary-2"
            :class="isDesktop ? 'col-span-2 text-sm' : 'text-xs'"
          >
            {{ formError }}
          </p>
          <button
            :type="soldOut ? 'button' : 'submit'"
            class="shrink-0 rounded-lg bg-theme-primary font-bold text-text-4 disabled:opacity-60"
            :class="
              isDesktop
                ? 'col-start-2 row-start-1 h-12 text-sm'
                : ['h-10 w-full', { 'mt-3': !formError }]
            "
            :disabled="!soldOut && (submitting || promoCodeMismatch || !activity.rowId)"
            :aria-busy="submitting"
            :aria-haspopup="soldOut ? 'dialog' : undefined"
            @click="soldOut && openLimitPopup()"
          >
            {{ label('redeem') }}
          </button>
          <p
            v-if="inputMessage"
            role="status"
            class="text-xs text-text-2"
            :class="{ 'col-span-2': isDesktop }"
          >
            {{ inputMessage }}
          </p>
          <p
            class="flex gap-x-1 gap-y-1.5"
            :class="
              isDesktop ? 'col-span-2 flex-wrap text-sm text-text-3' : 'mt-3 flex-col text-sm'
            "
          >
            <span>{{ label('validity') }}</span>
            <span :class="isDesktop ? 'font-semibold' : 'text-xs text-text-2'">{{ validity }}</span>
          </p>
        </div>
      </form>
    </section>

    <section :class="isDesktop ? 'rounded-xl bg-bg-2 px-6 py-5' : 'mt-2.5'">
      <h3 class="font-bold">{{ label('rules') }}</h3>
      <PromotionActivityRules
        v-if="hasActivityRules"
        :activity="activity"
        :is-desktop="isDesktop"
      />
      <ul v-else class="mt-2 list-disc space-y-2 pl-[21px] text-sm leading-snug text-text-2">
        <li v-for="rule in ruleKeys" :key="rule">{{ label(rule) }}</li>
      </ul>
    </section>

    <ExchangeClaimHistoryPopup
      v-model:visible="showHistory"
      :is-desktop="isDesktop"
      :loading="loadingHistory"
      :failed="historyFailed"
      :record="currentClaim"
      :queried-code="recordCode"
      @retry="openHistory"
    />

    <van-popup
      v-model:show="showLimitPopup"
      teleport="body"
      :position="isDesktop ? 'center' : 'bottom'"
      :safe-area-inset-bottom="!isDesktop"
      :z-index="10020"
      :tabindex="0"
      class="exchange-limit-popup"
      :class="isDesktop ? 'is-desktop' : 'rounded-t-[14px]'"
      aria-modal="true"
      aria-labelledby="exchange-limit-title"
      aria-describedby="exchange-limit-description"
      @keydown.esc.stop="showLimitPopup = false"
    >
      <form
        :class="isDesktop ? 'p-8' : 'px-3.5 pb-[30px] pt-2.5'"
        @submit.prevent="confirmLimitPopup"
      >
        <div
          class="relative flex items-center gap-3"
          :class="isDesktop ? 'justify-between' : 'min-h-7 justify-center px-8'"
        >
          <h3
            id="exchange-limit-title"
            class="font-bold text-text-1"
            :class="isDesktop ? 'text-xl' : 'text-center text-base'"
          >
            {{ label('limitTitle') }}
          </h3>
          <button
            type="button"
            class="flex shrink-0 items-center justify-center rounded-md bg-bg-3 text-base leading-none text-text-1"
            :class="isDesktop ? 'size-6' : 'absolute right-0 top-1/2 size-7 -translate-y-1/2'"
            :aria-label="t('common.close')"
            @click="showLimitPopup = false"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <img
          :src="exchangeErrorIcon"
          alt=""
          class="mx-auto"
          :class="isDesktop ? 'mt-8 size-[76px]' : 'mt-10 size-[60px]'"
        />
        <p
          id="exchange-limit-description"
          class="text-center text-text-2"
          :class="isDesktop ? 'mt-3 text-xl' : 'mt-3.5 text-sm'"
        >
          {{ label('limitDescription') }}
        </p>
        <div
          v-if="isDesktop"
          class="mt-8 flex h-12 items-center gap-2 rounded-lg border border-bg-3 bg-bg-6 px-3"
        >
          <input
            v-model="limitCode"
            :aria-label="label('promoCode')"
            :placeholder="label('enterCode')"
            :maxlength="limitCodeLength"
            autocomplete="off"
            autocapitalize="off"
            :spellcheck="false"
            class="h-full min-w-0 flex-1 bg-transparent text-sm text-text-1 outline-none placeholder:text-text-3"
          />
          <span class="text-sm tabular-nums text-text-3" aria-hidden="true"
            >{{ limitCode.length }}/{{ limitCodeLength }}</span
          >
        </div>
        <dl
          v-else
          class="mt-5 flex min-h-11 items-center justify-between gap-2 rounded-lg border border-bg-3 bg-bg-6 px-3.5"
        >
          <dt class="text-xs text-text-3">{{ label('limitRemaining') }}</dt>
          <dd class="font-bold tabular-nums text-text-1">{{ slots }}</dd>
        </dl>
        <button
          type="submit"
          class="w-full rounded-lg bg-theme-primary text-sm font-bold text-text-4"
          :class="isDesktop ? 'mt-6 h-12' : 'mt-[30px] h-10'"
        >
          {{ t('rewardCenter.ok') }}
        </button>
      </form>
    </van-popup>

    <ClaimSuccessPopup
      v-model:visible="showSuccess"
      :amount="successAmount"
      :currency-symbol="successCurrency"
      :title="t('rewardCenter.claimSuccessTitle')"
      :desc="t('rewardCenter.claimSuccessDesc')"
      :button-text="t('rewardCenter.ok')"
    />
  </div>
</template>

<script setup lang="ts">
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Popup as VanPopup } from 'vant'
import Api from '@/api'
import type {
  ActivityListItem,
  ExchangeCodeForm,
  ExchangeCodeRecord,
  QueryExchangeActivityResult
} from '@/api/interface/activity'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useRequireLoginAction } from '@/composables/useRequireLoginAction'
import exchangeErrorIcon from '@/static/img/promotions/err-icon.svg?url'
import desktopBackground from '@/static/img/promotions/exchange.png'
import mobileBackground from '@/static/img/promotions/mobile-detail/exchange.png'
import StateLogo from '@/static/svg/promotions/state-logo.svg?component'
import { useUserStore } from '@/stores/user'
import { ApiBusinessError, ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { normalizeTimestamp } from '@/utils/date'
import { formatBalance, getCurrencySymbol, getFormattedBalance } from '@/utils/locale'
import { getActivityChannelContent, getActivityRuleDesc } from '../shared'
import ExchangeClaimHistoryPopup from './ExchangeClaimHistoryPopup.vue'
import PromotionActivityRules from './PromotionActivityRules.vue'

const props = defineProps<{ activity: ActivityListItem; isDesktop: boolean }>()
const { t, locale } = useI18n()
const { currentCurrencyCode } = useDisplayCurrency()
const { requireLogin } = useRequireLoginAction()
const user = useUserStore()

const label = (key: string) => t(`activityPromotions.exchange.${key}`)
const columns = ['reward', 'slotsLeft', 'claimed']
const ruleKeys = ['validCodeRule', 'eligibleRule', 'expiryRule', 'wageringRule', 'abuseRule']
const missing = '—'
const limitCodeLength = 100
const emptyHistoryMaxAgeMs = 15_000

const detail = ref<QueryExchangeActivityResult>()
const loading = ref(false)
const detailFailed = ref(false)
const promoCode = ref('')
const verifyCode = ref('')
const codeInput = ref<HTMLInputElement>()
const inputMessage = ref('')
const redeemError = ref('')
const serverSoldOut = ref(false)
const showLimitPopup = ref(false)
const limitCode = ref('')
const record = ref<ExchangeCodeRecord | null>(null)
const recordCode = ref('')
const loadingHistory = ref(false)
const historyFailed = ref(false)
const showHistory = ref(false)
const submitting = ref(false)
const showSuccess = ref(false)

usePageScrollLock(
  () => !props.isDesktop && (showHistory.value || showSuccess.value || showLimitPopup.value)
)
const successAmount = ref<string>()
const successCurrency = ref<string>()

const account = computed(() => user.userInfo?.traceId)
const historyCode = computed(() => detail.value?.promoCode || promoCode.value)
const hasHistoryResult = computed(() =>
  Boolean(historyCode.value && recordCode.value === historyCode.value)
)
const currentClaim = computed(() => (hasHistoryResult.value ? record.value : null))
const promoCodeMismatch = computed(() => {
  const expectedCode = detail.value?.promoCode
  return Boolean(expectedCode && promoCode.value && promoCode.value !== expectedCode)
})
const invalidCodeMessage = () => label(props.isDesktop ? 'invalidCodeDesktop' : 'invalidCode')
const formError = computed(() =>
  promoCodeMismatch.value ? invalidCodeMessage() : redeemError.value
)
const clearInputMessages = () => {
  inputMessage.value = ''
  redeemError.value = ''
}
const openLimitPopup = () => {
  limitCode.value = ''
  showLimitPopup.value = true
}
const confirmLimitPopup = () => {
  const enteredCode = limitCode.value.trim()
  if (enteredCode) {
    promoCode.value = enteredCode
    clearInputMessages()
  }
  showLimitPopup.value = false
}
let detailRequest = 0
let historyRequest = 0
let pendingHistoryCode = ''
let historyLoadedAt = 0
let successfulCode = ''
let active = true
onBeforeUnmount(() => {
  active = false
  detailRequest += 1
  historyRequest += 1
})

watch(
  account,
  () => {
    historyRequest += 1
    pendingHistoryCode = ''
    successfulCode = ''
    loadingHistory.value = false
    historyFailed.value = false
    record.value = null
    recordCode.value = ''
    verifyCode.value = ''
    clearInputMessages()
    showHistory.value = false
    showSuccess.value = false
    showLimitPopup.value = false
  },
  { flush: 'sync' }
)

const readNumber = (value?: number | string | null) => {
  if (value == null || String(value).trim() === '') return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

const formatDateTime = (value?: number | string) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2})?$/.test(value)) {
    return value.replace('T', ' ')
  }
  const timestamp = normalizeTimestamp(value)
  const date = timestamp ? new Date(timestamp) : null
  if (!date || Number.isNaN(date.getTime())) return ''
  const twoDigits = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}:${twoDigits(date.getSeconds())}`
}

const activityEnd = computed(() =>
  formatDateTime(detail.value?.endDate ?? props.activity.endDate).slice(0, 10)
)
const validity = computed(() => {
  const start = formatDateTime(detail.value?.promoCodeStartDate)
  const end = formatDateTime(detail.value?.promoCodeEndDate)
  return start || end ? `${start || missing} ~ ${end || missing}` : missing
})
const hasActivityRules = computed(() => {
  void locale.value
  const terminal = props.isDesktop ? 'pc' : 'h5'
  return Boolean(
    getActivityChannelContent(props.activity, terminal).content ||
    getActivityRuleDesc(props.activity, currentCurrencyCode.value)
  )
})
const reward = computed(() => {
  const interval = detail.value?.amountInterval
  if (!Array.isArray(interval)) return missing
  const minimum = readNumber(interval[0])
  const maximum = readNumber(interval[1])
  const currency = detail.value?.currency || currentCurrencyCode.value
  const currencySymbol = getCurrencySymbol(currency)
  const formatter = new Intl.NumberFormat(locale.value === 'eng' ? 'en' : locale.value)
  const formatAmount = (amount: number) => `${currencySymbol}${formatter.format(amount)}`
  if (minimum === undefined) return maximum === undefined ? missing : formatAmount(maximum)
  return maximum === undefined || maximum === minimum
    ? formatAmount(minimum)
    : `${formatAmount(minimum)}–${formatAmount(maximum)}`
})
const totalSlots = computed(() => readNumber(detail.value?.eventNumber))
const remainingSlots = computed(() => {
  if (serverSoldOut.value) return 0
  const total = totalSlots.value
  const redeemed = readNumber(detail.value?.redeemedCount)
  return total === undefined || redeemed === undefined ? undefined : Math.max(0, total - redeemed)
})
const soldOut = computed(() => remainingSlots.value === 0)
const slots = computed(() =>
  totalSlots.value === undefined || remainingSlots.value === undefined
    ? missing
    : `${remainingSlots.value}${props.isDesktop ? ' / ' : '/'}${totalSlots.value}`
)
const claimedAmount = computed(() => {
  if (!hasHistoryResult.value && account.value && (loading.value || loadingHistory.value))
    return missing

  const claim = currentClaim.value
  return getFormattedBalance(
    readNumber(claim?.amount) ?? 0,
    claim?.currency || currentCurrencyCode.value
  )
})

const loadDetail = async () => {
  const rowId = props.activity.rowId
  if (rowId == null) return

  const request = ++detailRequest
  loading.value = true
  detailFailed.value = false
  try {
    const response = ensureApiBusinessSuccess(await Api.activity.queryExchangeActivity({ rowId }))
    if (request === detailRequest) {
      detail.value = response.result
      detailFailed.value = !response.result
    }
  } catch {
    if (request === detailRequest) detailFailed.value = true
  } finally {
    if (request === detailRequest) loading.value = false
  }
}

watch(
  [currentCurrencyCode, account],
  () => {
    detail.value = undefined
    void loadDetail()
  },
  { immediate: true }
)

const getCodeForm = (code = promoCode.value): ExchangeCodeForm | null => {
  const activityId = props.activity.rowId
  if (activityId == null || !code) return null
  return { activityId, promoCode: code }
}

const loadHistory = async (form: ExchangeCodeForm, refresh = false) => {
  const code = form.promoCode
  if (!refresh) {
    if (pendingHistoryCode === code) return
    const isCached = !pendingHistoryCode && !historyFailed.value && recordCode.value === code
    if (isCached && (record.value || Date.now() - historyLoadedAt < emptyHistoryMaxAgeMs)) return
  }

  const request = ++historyRequest
  const requestAccount = account.value
  pendingHistoryCode = code
  loadingHistory.value = true
  historyFailed.value = false
  try {
    const response = ensureApiBusinessSuccess(
      await Api.activity.queryPromoCode(form, { showErrorToast: false })
    )
    if (request !== historyRequest || account.value !== requestAccount) return
    record.value = response.result ?? null
    recordCode.value = code
    historyLoadedAt = Date.now()
  } catch {
    if (request === historyRequest) historyFailed.value = true
  } finally {
    if (request === historyRequest) {
      pendingHistoryCode = ''
      loadingHistory.value = false
    }
  }
}

watch(
  [account, () => detail.value?.promoCode],
  ([member, configuredCode]) => {
    if (!member || !configuredCode) return
    const form = getCodeForm(configuredCode)
    if (form) void loadHistory(form)
  },
  { immediate: true }
)

const openHistory = async () => {
  if (submitting.value) return
  const form = getCodeForm(historyCode.value)
  if (!form) {
    inputMessage.value = label('enterCodeForHistory')
    codeInput.value?.focus()
    return
  }
  if (!requireLogin()) return
  showHistory.value = true
  await loadHistory(form)
}

const redeem = async () => {
  const form = getCodeForm()
  if (submitting.value || soldOut.value || promoCodeMismatch.value || !form || !requireLogin())
    return

  clearInputMessages()
  if (successfulCode === form.promoCode || (recordCode.value === form.promoCode && record.value)) {
    redeemError.value = label('usedCode')
    return
  }

  const requestAccount = account.value
  const rewardCurrency = currentCurrencyCode.value
  submitting.value = true
  const fallback = t('common.unknownError')
  try {
    const response = ensureApiBusinessSuccess(
      await Api.activity.obtainPromoCode({
        ...form,
        ...(verifyCode.value ? { verifyCode: verifyCode.value } : {})
      }),
      fallback
    )
    if (account.value !== requestAccount) return
    void user.refreshBalance({ force: true })
    if (!active) return

    const amount = readNumber(response.result)
    successfulCode = form.promoCode
    successAmount.value = amount === undefined ? undefined : formatBalance(amount)
    successCurrency.value = rewardCurrency
    showSuccess.value = true
    verifyCode.value = ''
    void loadDetail()
    void loadHistory(form, true)
  } catch (error) {
    if (!active || account.value !== requestAccount) return
    if (!(error instanceof ApiBusinessError)) {
      redeemError.value = fallback
      return
    }
    switch (error.code) {
      case 'C55':
        redeemError.value = invalidCodeMessage()
        break
      case 'E255':
        redeemError.value = label('expiredCode')
        break
      case 'E204':
        redeemError.value = label('expiredActivity')
        break
      case 'E249':
        serverSoldOut.value = true
        openLimitPopup()
        void loadDetail()
        break
      case 'C52':
        redeemError.value = label('usedCode')
        break
      default:
        redeemError.value = error.message
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.exchange-limit-popup {
  --van-popup-background: var(--color-background-level-1);
}

.exchange-limit-popup.is-desktop {
  width: min(464px, calc(100% - 32px));
  border-radius: 24px;
}

.exchange-banner {
  container-type: inline-size;
}

.exchange-badge :deep(path) {
  fill: #544854;
}

.exchange-table :is(td, th) + :is(td, th) {
  border-left: 1px solid var(--color-background-level-3);
}
</style>
