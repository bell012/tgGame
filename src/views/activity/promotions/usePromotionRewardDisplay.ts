import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ActivityListItem } from '@/api/interface/activity'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { formatBalance, getCurrencySymbol } from '@/utils/locale'
import { TICKET_TYPE_TO_GAME_ID } from '@/views/activity/ticket/shared/mappers/mbTicketMapper'
import type { TicketGameId } from '@/views/activity/ticket/shared/types'
import { resolvePromotionActivityConfig } from './shared'

export const PROMOTION_VOUCHER_LABELS: Record<TicketGameId, string> = {
  cash_voucher: 'cashVoucher',
  lucky_red_envelope: 'redPacketVoucher',
  golden_egg: 'goldenEggVoucher',
  lucky_spin: 'luckySpinVoucher',
  mystery_box: 'mysteryBoxVoucher'
}

export const usePromotionRewardDisplay = (activity: () => ActivityListItem) => {
  const { t } = useI18n()
  const { currentCurrencyCode } = useDisplayCurrency()

  const config = computed(() =>
    resolvePromotionActivityConfig(activity(), currentCurrencyCode.value)
  )
  const currency = computed(() => {
    const configCurrency = Object.entries(activity().config ?? {}).find(
      ([, value]) => value && value === config.value
    )?.[0]
    return config.value?.currency || configCurrency || activity().currencyList?.[0] || ''
  })
  const amount = computed(() => {
    const value = config.value?.reward?.amount
    const numeric = Number(value)
    return value != null && Number.isFinite(numeric) ? numeric : undefined
  })
  const amountText = computed(() =>
    amount.value === undefined ? '—' : formatBalance(amount.value)
  )
  const mobileTableAmount = computed(() => (amount.value === undefined ? '' : String(amount.value)))
  const desktopAmount = computed(() =>
    amount.value === undefined
      ? amountText.value
      : `${currency.value ? getCurrencySymbol(currency.value).trim() + ' ' : ''}${amountText.value}`
  )

  const ticketName = computed(() => {
    const reward = config.value?.reward
    const ticket = TICKET_TYPE_TO_GAME_ID[Number(reward?.ticketType)]
    if (ticket) return t(`vouchers.${PROMOTION_VOUCHER_LABELS[ticket]}`)
    return Number(reward?.ticketId) > 0 ? t('activityPromotions.registration.voucher') : ''
  })
  return { config, currency, amount, amountText, mobileTableAmount, desktopAmount, ticketName }
}
