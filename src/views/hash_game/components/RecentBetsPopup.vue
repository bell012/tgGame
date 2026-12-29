<template>
  <!-- 最近投注 -->
  <Teleport to="body">
    <Transition name="bottom-sheet">
      <div
        v-if="visible"
        class="z-[1000] bg-mask-60-1"
        :class="[
          iosInnerDrawer ? 'absolute inset-x-0 top-0 h-dvh overflow-clip' : 'fixed inset-0',
          variant === 'pc' ? 'grid place-items-center p-[12px]' : 'flex items-end'
        ]"
        @click.self="emit('update:visible', false)"
        @keydown.esc.stop.prevent="emit('update:visible', false)"
      >
        <section
          class="bottom-sheet-panel flex flex-col overflow-hidden bg-bg-1 text-text-1"
          :class="
            variant === 'pc'
              ? 'max-h-[85vh] min-h-[85vh] w-full max-w-[480px] rounded-[8px]'
              : 'h-[65vh] w-full rounded-t-[12px] px-[12px] py-[16px]'
          "
          role="dialog"
          aria-modal="true"
          aria-labelledby="hash-recent-bets-title"
        >
          <header
            v-if="variant === 'pc'"
            class="grid h-[56px] shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-bg-2 px-[16px]"
          >
            <button
              type="button"
              class="flex items-center gap-[4px] justify-self-start text-[16px] text-text-3"
              @click="openBetHistory"
            >
              {{ t('hashGame.more') }} <RightArrowIcon class="size-[16px] text-icon-3" />
            </button>
            <h2 id="hash-recent-bets-title" class="text-[18px] font-[700] text-text-1">
              {{ t('hashGame.recentBets') }}
            </h2>
            <button
              type="button"
              class="ml-auto grid size-[24px] place-items-center rounded-[4px] bg-opacity-10"
              :aria-label="t('common.close')"
              @click="emit('update:visible', false)"
            >
              <CloseIcon class="size-[12px] text-icon-1" />
            </button>
          </header>
          <div v-else class="mb-[20px] flex shrink-0 items-center justify-between">
            <h2 id="hash-recent-bets-title" class="text-[19px] font-[600] text-text-1">
              {{ t('hashGame.recentBets') }}
            </h2>
            <button
              type="button"
              class="flex items-center gap-[2px] text-[14px] text-text-3"
              @click="openBetHistory"
            >
              {{ t('hashGame.more') }} <RightArrowIcon class="size-[14px] text-text-3" />
            </button>
          </div>

          <div
            class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[16px]"
            :class="variant === 'pc' ? 'px-[16px] py-[16px]' : ''"
          >
            <div
              :class="variant === 'pc' ? 'mb-[16px] overflow-hidden' : 'mb-[10px] overflow-hidden'"
            >
              <div
                :class="
                  variant === 'pc'
                    ? 'grid grid-cols-4 px-[12px] py-[8px] text-center text-[14px] text-text-2 rounded-t-[12px] bg-bg-3'
                    : 'grid grid-cols-4 px-[12px] py-[6px] text-center text-[11px] text-text-2 rounded-t-[8px] bg-bg-3'
                "
              >
                <span>{{ t('hashGame.currency') }}</span>
                <span>{{ t('hashGame.bets') }}</span>
                <span>{{ t('hashGame.betAmount') }}</span>
                <span>{{ t('hashGame.todayProfitLoss') }}</span>
              </div>
              <div
                :class="
                  variant === 'pc'
                    ? 'grid grid-cols-4 items-center px-[12px] py-[12px] text-center text-[16px] font-[700] text-text-1 rounded-b-[12px] bg-bg-2'
                    : 'grid grid-cols-4 items-center px-[12px] py-[7px] text-center text-[13px] font-[600] text-text-1 rounded-b-[8px] bg-bg-2'
                "
              >
                <span
                  :class="
                    variant === 'pc'
                      ? 'flex items-center justify-center gap-[4px]'
                      : 'flex items-center justify-center gap-[3px]'
                  "
                >
                  <img :src="currencyIcon" :alt="currencyCode" class="size-[18px] object-contain" />
                  {{ currencyCode }}
                </span>
                <span>{{ summary.count }}</span>
                <span>{{ currencySymbol }}{{ summary.totalBetAmount.toFixed(2) }}</span>
                <span>{{ formatSignedAmount(summary.profitLoss) }}</span>
              </div>
            </div>

            <div class="overflow-hidden">
              <div
                :class="
                  variant === 'pc'
                    ? 'grid grid-cols-4 px-[12px] py-[8px] text-center text-[14px] text-text-2 rounded-t-[12px] bg-bg-3'
                    : 'grid grid-cols-4 px-[12px] py-[6px] text-center text-[11px] text-text-2 rounded-t-[8px] bg-bg-3'
                "
              >
                <span class="text-left">{{ t('hashGame.betBlock') }}</span>
                <span>{{ t('hashGame.betSelection') }}</span>
                <span>{{ t('hashGame.betAmount') }}</span>
                <span class="text-right">{{ t('hashGame.profitLoss') }}</span>
              </div>
              <div
                :class="variant === 'pc' ? 'rounded-b-[12px] bg-bg-2' : 'rounded-b-[8px] bg-bg-2'"
              >
                <div
                  v-for="bet in bets"
                  :key="bet.orderNo"
                  :class="
                    variant === 'pc'
                      ? 'grid grid-cols-4 px-[12px] py-[12px] items-center text-center text-[16px] text-text-2 cursor-pointer'
                      : 'grid grid-cols-4 px-[12px] py-[7px] items-center text-center text-[12px] text-text-2 cursor-pointer'
                  "
                  role="button"
                  tabindex="0"
                  @click="openBetDetail(bet.orderNo)"
                  @keydown.enter.prevent="openBetDetail(bet.orderNo)"
                  @keydown.space.prevent="openBetDetail(bet.orderNo)"
                >
                  <span class="text-left">{{ bet.anchorBlockNum }}</span>
                  <span>{{ formatBetOption(bet.betOption) }}</span>
                  <span class="whitespace-nowrap">
                    {{ bet.amount == null ? '—' : `-${currencySymbol}${bet.amount.toFixed(2)}` }}
                  </span>
                  <span
                    class="flex items-center justify-end whitespace-nowrap"
                    :class="
                      bet.profitLoss == null
                        ? ''
                        : bet.profitLoss >= 0
                          ? 'text-secondary-2'
                          : 'text-theme-primary'
                    "
                  >
                    <span
                      class="min-w-0"
                      :class="{
                        'whitespace-normal break-words text-right': bet.profitLoss == null
                      }"
                      >{{ formatBetResult(bet) }}</span
                    >
                    <RightArrowIcon class="ml-[1px] size-[14px] shrink-0 text-text-3" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import RightArrowIcon from '@/static/svg/hash_game/jiantou_you2.svg?component'
import CloseIcon from '@/static/svg/close.svg?component'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useIosInnerDrawer } from '@/composables/useIosInnerDrawer'
import { getCurrencySymbol } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import {
  BET_KEYS,
  HASH_BET_STATUS_KEYS,
  type RecentBetRecord,
  type RecentBetSummary
} from '../lotteryDisplay'

const props = withDefaults(
  defineProps<{
    visible: boolean
    gameCode: string
    currencyCode: string
    currencyIcon: string
    bets: RecentBetRecord[]
    summary: RecentBetSummary
    variant?: 'h5' | 'pc'
    topOffset?: number
  }>(),
  { variant: 'h5', topOffset: 0 }
)

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  'open-history': []
  'select-bet': [orderNo: string]
}>()
const { t } = useI18n()
const iosInnerDrawer = props.variant === 'h5' && useIosInnerDrawer()

const currencySymbol = computed(() => getCurrencySymbol(props.currencyCode))

const formatBetOption = (option: RecentBetRecord['betOption']) => {
  const key = BET_KEYS[option]
  return key ? t(`hashGame.${key}`) : '—'
}

const formatSignedAmount = (amount: number) =>
  `${amount < 0 ? '-' : '+'}${currencySymbol.value}${Math.abs(amount).toFixed(2)}`

const formatBetResult = ({ status, profitLoss }: RecentBetRecord) => {
  if (status === 'WIN' || status === 'LOSE') {
    return profitLoss == null ? '—' : formatSignedAmount(profitLoss)
  }
  const key = HASH_BET_STATUS_KEYS[status]
  return typeof key === 'string' ? t(`hashGame.betDetailStatus.${key}`) : '—'
}

const openBetHistory = () => {
  emit('update:visible', false)
  if (props.variant === 'pc') {
    emit('open-history')
    return
  }

  void navigateTo('/hash-game/bet-history', {
    query: { gameCode: props.gameCode || undefined }
  })
}

const openBetDetail = (orderNo: string) => {
  emit('update:visible', false)
  if (props.variant === 'pc') {
    emit('select-bet', orderNo)
    return
  }

  void navigateTo(`/hash-game/bet-details/${encodeURIComponent(orderNo)}`)
}
</script>
