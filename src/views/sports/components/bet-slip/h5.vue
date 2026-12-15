<template>
  <PopShell
    :model-value="betSlipOpen"
    transition-type="bottom-sheet"
    @update:model-value="onShellUpdate"
  >
    <section
      ref="panel"
      class="relative flex max-h-[78dvh] w-screen flex-col overflow-hidden overscroll-contain rounded-t-[24px] bg-bg-2 font-inter text-text-1 outline-none [@media(max-height:560px)]:overflow-y-auto"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      :aria-busy="busy"
      :inert="editingAmounts || Boolean(result)"
      tabindex="-1"
      :data-state="result ?? (busy ? 'submitting' : mode)"
      @keydown="onKeydown"
    >
      <header class="flex h-12 shrink-0 items-center gap-2 bg-bg-2 px-[13.333px]">
        <h2 :id="titleId" class="min-w-0 flex-1 truncate text-base font-bold">
          {{
            t(
              !selections.length
                ? 'sports.betSlip.title'
                : mode === 'single'
                  ? 'sports.betSlip.singleBet'
                  : 'sports.betSlip.parlayBet'
            )
          }}
        </h2>
        <button
          type="button"
          class="flex h-[30.333px] min-w-0 items-center gap-2 rounded-full bg-bg-5 px-2 text-[15px] font-bold"
          :aria-label="t('sports.betSlip.refreshBalanceWithAmount', { amount: balanceText })"
          :disabled="refreshing || busy"
          @click="props.page.refreshBalance"
        >
          <span class="max-w-[140px] truncate tabular-nums">{{ balanceText }}</span>
          <RefreshIcon
            class="h-3.5 w-3.5 shrink-0 text-text-3"
            :class="{ 'animate-spin': refreshing }"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          class="sr-only text-text-2 focus:not-sr-only focus:absolute focus:right-3 focus:rounded-lg focus:bg-bg-5 focus:p-2"
          :aria-label="t('sports.betSlip.close')"
          @click="close"
        >
          <CloseIcon class="h-3 w-3" aria-hidden="true" />
        </button>
      </header>

      <div
        class="flex min-h-0 flex-col rounded-t-[15px] bg-bg-3 [@media(max-height:560px)]:shrink-0"
      >
        <!-- 短屏时滚动整个弹层，避免键盘和按钮被裁掉。 -->
        <div
          class="min-h-0 overflow-y-auto overscroll-contain px-[6.667px] py-[6.667px] [scrollbar-width:thin] [@media(max-height:560px)]:shrink-0 [@media(max-height:560px)]:overflow-visible [@media(max-height:560px)]:overscroll-auto"
        >
          <div
            v-if="!selections.length"
            class="flex min-h-[180px] flex-col items-center justify-center gap-3 px-4 text-center"
          >
            <BetIcon class="h-16 w-16 text-theme-primary" aria-hidden="true" />
            <p class="text-sm font-bold">{{ t('sports.betSlip.emptyTitle') }}</p>
            <p class="text-xs text-text-2">{{ t('sports.betSlip.emptyDescription') }}</p>
            <button
              type="button"
              class="h-9 rounded-full bg-theme-3 px-5 text-sm text-theme-primary"
              @click="addEvent"
            >
              {{ t('sports.betSlip.addEvent') }}
            </button>
          </div>
          <template v-else>
            <ul class="flex flex-col gap-[5px]">
              <BetSelection
                v-for="selection in selections"
                :key="selection.id"
                :selection="selection"
                :single="mode === 'single'"
                :currency-symbol="currencySymbol"
                :active="keyboardOpen && activeRow?.id === selection.id"
                :disabled="busy"
                @focus="focusStake(selection.id, 'single')"
                @remove="removeSelection(selection.id)"
              />
            </ul>
            <div v-if="mode === 'parlay'" class="mt-[5px] flex flex-col gap-[5px]">
              <div
                v-for="parlay in parlays"
                :key="parlay.id"
                class="min-w-0 rounded-lg bg-bg-2 py-[3.333px] pl-2.5 pr-[3.333px]"
              >
                <div
                  class="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,52.7273%)] items-center gap-[6.667px]"
                >
                  <div class="flex min-h-[38px] min-w-0 items-center gap-2.5">
                    <div
                      class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[15px] font-medium leading-[18px]"
                    >
                      <span class="min-w-0 break-words">{{ parlay.label }}</span>
                      <span
                        v-if="parlay.odds !== undefined"
                        class="min-w-0 break-all text-theme-primary"
                        >@{{ parlay.odds.toFixed(2) }}</span
                      >
                    </div>
                    <span class="shrink-0 text-sm font-normal leading-[17px] text-text-1"
                      >{{ parlay.combinationCount }}x</span
                    >
                  </div>
                  <StakeField
                    class="min-w-0"
                    :value="parlay.stake"
                    :currency-symbol="currencySymbol"
                    :label="t('sports.betSlip.stakeFor', { selection: parlay.label })"
                    :active="keyboardOpen && activeRow?.id === parlay.id"
                    :error="parlay.stakeError ?? ''"
                    :placeholder="parlay.limitText"
                    :hide-error="true"
                    :disabled="busy"
                    @focus="focusStake(parlay.id, 'parlay')"
                  />
                </div>
                <p
                  v-if="parlay.stakeError"
                  class="pb-[3.333px] pt-[6.667px] text-right text-[11px] leading-[13.333px] text-secondary-2"
                  role="alert"
                >
                  {{ parlay.stakeError }}
                </p>
              </div>
              <button
                type="button"
                class="flex h-[38px] items-center justify-center gap-2 rounded-lg bg-theme-3 text-sm text-theme-primary disabled:opacity-50"
                :disabled="busy"
                @click="addEvent"
              >
                <span class="text-2xl leading-none" aria-hidden="true">+</span>
                {{ t('sports.betSlip.addEvent') }}
              </button>
            </div>
          </template>
        </div>

        <BetKeyboard
          v-if="keyboardOpen && selections.length"
          class="mx-[6.667px] shrink-0"
          :amounts="quickAmounts.map(String)"
          :value="activeRow?.stake ?? ''"
          :disabled="busy"
          @key="keyPress"
          @amount="chooseQuickAmount"
          @max="maxStake"
          @hide="hideKeyboard"
          @edit="startEdit"
        />

        <footer
          v-if="selections.length"
          class="relative shrink-0 px-2.5 pb-[calc(23.333px+env(safe-area-inset-bottom))] pt-2.5"
        >
          <div class="flex items-center justify-between gap-2 text-xs">
            <p class="min-w-0 text-text-2">
              {{ t('sports.betSlip.toWin') }}
              <span class="ml-1 break-all font-bold tabular-nums text-theme-primary">{{
                potentialReturnText
              }}</span>
            </p>
            <button
              type="button"
              role="checkbox"
              :aria-checked="props.page.acceptAnyOdds.value"
              :disabled="busy || editingAmounts"
              class="flex items-center gap-0.5 text-[11px] text-text-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
              @click="props.page.setAcceptAnyOdds(!props.page.acceptAnyOdds.value)"
            >
              <component
                :is="props.page.acceptAnyOdds.value ? CheckedIcon : UncheckedIcon"
                class="h-[11px] w-[11px] shrink-0"
                :class="props.page.acceptAnyOdds.value ? 'text-theme-primary' : 'text-text-2'"
                aria-hidden="true"
              />
              {{ t('sports.betSlip.autoAcceptBetterOdds') }}
            </button>
          </div>
          <div class="mt-[13.333px] flex items-center gap-2.5">
            <button
              type="button"
              class="h-[44.667px] w-[110px] shrink-0 rounded-full border border-solid border-theme-primary px-2 text-sm text-theme-primary disabled:opacity-50"
              :disabled="busy || editingAmounts"
              @click="changeMode"
            >
              {{ t(mode === 'single' ? 'sports.betSlip.addToParlay' : 'sports.betSlip.singleBet') }}
            </button>
            <button
              type="button"
              class="flex h-[44.667px] min-w-0 flex-1 items-center justify-center gap-[5px] rounded-full bg-theme-primary px-2 text-sm text-text-4"
              :class="{ 'opacity-50': userStore.isTrialAccount }"
              :disabled="!props.page.canSubmit.value || busy || editingAmounts"
              :aria-busy="busy"
              :aria-label="t('sports.betSubmit')"
              @click="submit"
            >
              <Loading
                v-if="busy"
                type="spinner"
                size="20"
                color="currentColor"
                aria-hidden="true"
              />
              <span v-if="busy" class="font-bold" role="status">{{
                t('sports.betSlip.confirming')
              }}</span>
              <span v-else class="min-w-0 text-center leading-4"
                >{{ t('sports.betSlip.totalStake') }}
                <strong class="whitespace-nowrap text-[15px]">{{ totalStakeText }}</strong></span
              >
            </button>
            <button
              v-if="mode === 'parlay'"
              type="button"
              class="flex h-[44.667px] w-[44.667px] shrink-0 items-center justify-center rounded-full bg-theme-3 text-theme-primary disabled:opacity-50"
              :aria-label="t('sports.betSlip.clear')"
              :disabled="busy"
              @click="clear"
            >
              <ClearIcon class="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </footer>
        <div v-else class="h-[env(safe-area-inset-bottom)] shrink-0" />
      </div>
    </section>
  </PopShell>
  <Teleport to="body">
    <div
      v-if="result"
      class="pointer-events-none fixed inset-0 z-[10001] flex items-center justify-center font-inter"
      role="status"
      aria-live="polite"
      :data-state="result"
    >
      <div
        class="flex min-h-[138px] w-40 flex-col items-center justify-center gap-2.5 rounded-[20px] bg-mask-60-1 px-2.5 py-[30px] text-center backdrop-blur-sm"
        :class="result === 'success' ? 'text-theme-primary' : 'text-secondary-2'"
      >
        <component
          :is="result === 'success' ? SuccessIcon : FailedIcon"
          class="h-[50px] w-[50px] shrink-0"
          aria-hidden="true"
        />
        <p class="text-[15px] font-bold leading-[18px] text-common-100">
          {{
            t(
              result === 'success'
                ? 'sports.betSlip.result.placed'
                : 'sports.betSlip.result.rejected'
            )
          }}
        </p>
      </div>
    </div>
  </Teleport>
  <QuickAmounts
    :model-value="editingAmounts"
    :amounts="amountDrafts"
    :currency-symbol="currencySymbol"
    :error="editError"
    :disabled="busy"
    @update:model-value="
      opened => {
        if (!opened) cancelEdit()
      }
    "
    @update-amount="updateAmountDraft"
    @reorder="reorderAmountDraft"
    @save="saveEdit"
  />
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Loading } from 'vant'
import CheckedIcon from '@/static/svg/sports/bet-slip/checked.svg'
import UncheckedIcon from '@/static/svg/sports/bet-slip/unchecked.svg'
import SuccessIcon from '@/static/svg/sports/h5-bet-success.svg?component'
import FailedIcon from '@/static/svg/sports/bet-slip/failed.svg'
import PopShell from '@/components/withdraw/popShell.vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useUserStore } from '@/stores/user'
import BetIcon from '@/static/svg/sports/betslip-empty.svg'
import ClearIcon from '@/static/svg/sports/clear-bets.svg'
import CloseIcon from '@/static/svg/close.svg'
import RefreshIcon from '@/static/svg/refresh.svg'
import BetKeyboard from './keyboard.vue'
import BetSelection from './selection.vue'
import StakeField from './stake-field.vue'
import QuickAmounts from './quick-amounts.vue'
import { useSportsH5Bet } from './h5'
import type { SportsPageState } from '../../index'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ page: SportsPageState }>()
const emit = defineEmits<{ addEvent: [] }>()
const { t } = useI18n()
const userStore = useUserStore()
const panel = ref<HTMLElement | null>(null)
const titleId = useId()
const { betSlipOpen, balanceText, currencySymbol, refreshing } = props.page
const {
  keyboardOpen,
  quickAmounts,
  editingAmounts,
  amountDrafts,
  editError,
  busy,
  displayed,
  result,
  activeRow,
  close,
  focusStake,
  keyPress,
  maxStake,
  chooseQuickAmount,
  startEdit,
  cancelEdit,
  saveEdit,
  updateAmountDraft,
  reorderAmountDraft,
  addEvent,
  changeMode,
  removeSelection,
  clear,
  submit
} = useSportsH5Bet(props.page, () => emit('addEvent'))
const selections = computed(() => displayed.value.selections)
const parlays = computed(() => displayed.value.parlays)
const mode = computed(() => displayed.value.mode)
const potentialReturnText = computed(() => displayed.value.potentialReturnText)
const totalStakeText = computed(() => displayed.value.totalStakeText)
let previousFocus: HTMLElement | null = null

usePageScrollLock(betSlipOpen)
watch(betSlipOpen, async opened => {
  if (opened) {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    if (betSlipOpen.value) panel.value?.focus({ preventScroll: true })
  } else {
    await nextTick()
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  }
})

// 展开键盘后，将当前金额框滚入可见区域。
watch([keyboardOpen, () => props.page.focusedStakeId.value], async () => {
  if (!keyboardOpen.value) return
  await nextTick()
  panel.value
    ?.querySelector<HTMLElement>('[data-stake-active="true"]')
    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})

function onShellUpdate(opened: boolean) {
  if (!opened) close()
}

function hideKeyboard() {
  cancelEdit()
  keyboardOpen.value = false
}

function onKeydown(event: KeyboardEvent) {
  // 编辑快捷金额时，让输入框接收按键。
  if (editingAmounts.value) return
  if (event.key === 'Escape') {
    event.stopPropagation()
    event.preventDefault()
    close()
    return
  }
  if (event.key === 'Tab') {
    const focusable = panel.value?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), [tabindex="0"]'
    )
    if (!focusable?.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === panel.value)
    ) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
  if (
    keyboardOpen.value &&
    !event.ctrlKey &&
    !event.metaKey &&
    (/^[\d.]$/.test(event.key) || event.key === 'Backspace')
  ) {
    event.preventDefault()
    keyPress(event.key === 'Backspace' ? 'delete' : event.key)
  }
}
</script>
