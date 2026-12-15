<template>
  <aside
    ref="panelElement"
    class="fixed bottom-0 right-6 z-30 flex max-h-[calc(100dvh-var(--sports-topnav-height)-theme(spacing.4)-theme(spacing.3)-theme(spacing.11)-theme(spacing.3)-theme(spacing.4))] w-[390px] max-w-[calc(100vw-48px)] flex-col overflow-hidden rounded-t-lg bg-bg-1 font-inter text-text-1 shadow-2xl transition-transform duration-[var(--bet-slip-duration)] ease-[ease-in-out] motion-reduce:transition-none 2xl:right-[120px]"
    :class="{ 'translate-y-[calc(100%_-_66px)]': !panelExpanded }"
    :style="{
      '--bet-slip-duration': `${panelDuration}ms`,
      '--sports-topnav-height': `${layoutStore.TOPNAV_HEIGHT}px`
    }"
    :data-state="panelState"
    :aria-label="t('sports.betSlip.title')"
    @keydown.esc.stop="collapse"
  >
    <header
      ref="panelHeader"
      class="btn-primary flex h-[66px] shrink-0 items-center gap-2 px-5 text-text-4 !shadow-none"
      :inert="oddsSettingsOpen"
    >
      <button
        type="button"
        class="flex h-full min-w-0 flex-1 items-center text-left text-lg font-bold leading-[22px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-text-4"
        :aria-label="t(props.open ? 'sports.betSlip.collapse' : 'sports.betSlip.expand')"
        :aria-expanded="props.open"
        :aria-controls="panelId"
        @click="emit('toggle')"
      >
        <span class="truncate">{{ t('sports.betSlip.title') }}</span>
        <span class="flex h-[30px] w-[30px] shrink-0 items-center justify-center">
          <CaretIcon
            class="h-3 w-3 transition-transform duration-[var(--bet-slip-duration)] ease-[ease-in-out] motion-reduce:transition-none"
            :class="{ 'rotate-180': panelExpanded }"
            aria-hidden="true"
          />
        </span>
      </button>
      <span
        class="max-w-[55%] truncate text-xl font-bold leading-6 tabular-nums"
        :title="props.balanceText"
      >
        {{ props.balanceText }}
      </span>
      <button
        type="button"
        class="flex h-[30px] w-[18px] shrink-0 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-text-4 disabled:cursor-wait"
        :aria-label="t('sports.betSlip.refreshBalance')"
        :disabled="props.refreshing"
        @click="emit('refresh')"
      >
        <RefreshIcon
          class="h-[18px] w-[18px]"
          :class="{ 'animate-spin': props.refreshing }"
          aria-hidden="true"
        />
      </button>
    </header>

    <div
      :id="panelId"
      class="flex min-h-0 flex-col"
      :aria-busy="isSubmitting"
      :aria-hidden="!props.open"
      :inert="!props.open || oddsSettingsOpen"
    >
      <BetResult
        v-if="panelDisplay.result"
        :state="panelDisplay.result"
        :reusing="panelDisplay.reusing"
        class="min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        @dismiss="emit('dismissResult')"
        @history="emit('history')"
        @reuse="emit('reuse')"
      />
      <fieldset v-else class="contents" :disabled="panelDisplay.submitting">
        <div
          v-if="!panelDisplay.selections.length"
          class="flex h-[168px] items-center justify-center gap-[19px] px-5"
        >
          <BetIcon class="h-[84px] w-[84px] shrink-0 text-theme-primary" aria-hidden="true" />
          <div class="w-[143px] min-w-0">
            <p class="text-[13px] font-extrabold leading-4">{{ t('sports.betSlip.emptyTitle') }}</p>
            <p class="mt-1.5 text-xs leading-[15px] text-text-2">
              {{ t('sports.betSlip.emptyDescription') }}
            </p>
          </div>
        </div>

        <div
          v-else
          class="min-h-0 overflow-y-auto overscroll-contain pt-[18px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul class="flex flex-col gap-[10px] px-[9px]">
            <li
              v-for="selection in panelDisplay.selections"
              :key="selection.id"
              class="flex min-w-0 overflow-hidden rounded-[9px] bg-bg-5"
            >
              <button
                type="button"
                class="flex w-9 shrink-0 items-center justify-center bg-bg-4 text-text-2 hover:text-text-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
                :aria-label="
                  t('sports.betSlip.removeSelection', { selection: selection.selection })
                "
                @click="emit('remove', selection.id)"
              >
                <RemoveIcon class="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <div class="min-w-0 flex-1 p-2">
                <div
                  class="flex items-start justify-between gap-2 text-lg font-bold leading-[22px]"
                >
                  <span class="min-w-0 break-words">{{ selection.selection }}</span>
                  <span
                    class="flex shrink-0 items-center gap-[3px] tabular-nums"
                    :class="
                      selection.trend === 'up'
                        ? 'text-theme-primary'
                        : selection.trend === 'down'
                          ? 'text-secondary-2'
                          : ''
                    "
                  >
                    @{{ Number.isFinite(selection.odds) ? selection.odds.toFixed(2) : '--' }}
                    <OddsDownIcon
                      v-if="selection.trend"
                      class="h-5 w-5"
                      :class="{ 'rotate-180': selection.trend === 'up' }"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p
                  class="mt-3 flex flex-wrap items-center gap-x-[7px] gap-y-1 break-words text-base font-normal leading-[19px] text-theme-primary"
                >
                  <template v-if="selection.live">
                    <span>{{ t('sports.betSlip.live') }}</span>
                    <span class="h-3.5 w-px shrink-0 bg-text-3" aria-hidden="true" />
                  </template>
                  <span class="min-w-0 max-w-full">{{ selection.marketTitle }}</span>
                  <span class="h-3.5 w-px shrink-0 bg-text-3" aria-hidden="true" />
                  <span>{{ t(`sports.betOddsType${selection.oddsType ?? 3}`) }}</span>
                </p>
                <div
                  class="mt-[9px] flex flex-wrap items-start gap-x-1.5 gap-y-1.5 break-words font-['PingFang_SC',sans-serif] text-sm leading-5 text-text-2"
                >
                  <span class="min-w-0 max-w-full">{{ selection.homeTeam }}</span>
                  <span>{{ t('sports.betSlip.versus') }}</span>
                  <span class="min-w-0 max-w-full">{{ selection.awayTeam }}</span>
                </div>
                <p
                  v-if="
                    selection.league && !(panelDisplay.mode === 'single' && selection.stakeError)
                  "
                  class="mt-[9px] break-words font-['PingFang_SC',sans-serif] text-sm leading-5 text-text-2"
                >
                  {{ selection.league }}
                </p>
                <p
                  v-if="
                    panelDisplay.mode === 'parlay' &&
                    selection.stakeError &&
                    selection.betStatus !== 'open'
                  "
                  class="mt-2 text-xs text-secondary-2"
                  role="alert"
                >
                  {{ selection.stakeError }}
                </p>
                <StakeInput
                  v-if="panelDisplay.mode === 'single'"
                  class="mt-3"
                  :value="selection.stake"
                  :currency-symbol="panelDisplay.currencySymbol"
                  :label="t('sports.betSlip.stakeFor', { selection: selection.selection })"
                  :error="selection.stakeError"
                  :placeholder="selection.limitText"
                  :disabled="panelDisplay.submitting"
                  @update="emit('stake', selection.id, $event)"
                  @focus="emit('focusStake', selection.id, 'single')"
                  @max="emit('max', selection.id, 'single')"
                />
              </div>
            </li>
          </ul>

          <div v-if="panelDisplay.mode === 'parlay'" class="mt-[10px] flex flex-col gap-[10px]">
            <div v-for="parlay in panelDisplay.parlays" :key="parlay.id" class="min-w-0">
              <div
                class="mx-[9px] grid min-h-[60px] grid-cols-[minmax(0,1fr)_209px] items-center gap-1.5 rounded-xl bg-bg-4 py-2 pl-[9px] pr-1.5"
              >
                <!-- 组合信息在左侧换行，金额框保持统一宽度，不随赔率长度收缩。 -->
                <div class="flex min-w-0 items-center gap-3">
                  <span
                    class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 break-all text-base font-bold"
                  >
                    <span>{{ parlay.label }}</span>
                    <span v-if="parlay.odds !== undefined" class="tabular-nums text-theme-primary">
                      @{{ parlay.odds.toFixed(2) }}
                    </span>
                  </span>
                  <span class="shrink-0 text-base tabular-nums"
                    >{{ parlay.combinationCount }}x</span
                  >
                </div>
                <StakeInput
                  :value="parlay.stake"
                  :currency-symbol="panelDisplay.currencySymbol"
                  :label="t('sports.betSlip.stakeFor', { selection: parlay.label })"
                  :error="parlay.stakeError"
                  :placeholder="parlay.limitText"
                  :disabled="panelDisplay.submitting"
                  @update="emit('parlayStake', parlay.id, $event)"
                  @focus="emit('focusStake', parlay.id, 'parlay')"
                  @max="emit('max', parlay.id, 'parlay')"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="panelDisplay.selections.length"
          ref="quickAmountsScrollElement"
          class="relative flex shrink-0 select-none gap-2 overflow-x-auto px-3 py-px [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          :class="[
            panelDisplay.mode === 'parlay' ? 'mt-[9px]' : 'mt-[17px]',
            quickAmountsDragging ? 'cursor-grabbing' : 'cursor-grab'
          ]"
          @pointerdown="onQuickAmountsPointerDown"
          @pointermove="onQuickAmountsPointerMove"
          @pointerup="onQuickAmountsPointerEnd"
          @pointercancel="onQuickAmountsPointerEnd"
          @lostpointercapture="onQuickAmountsPointerEnd"
          @pointerleave="onQuickAmountsPointerLeave"
          @click.capture="onQuickAmountsClickCapture"
          @dragstart.prevent
          @wheel="onQuickAmountsWheel"
        >
          <button
            v-for="amount in panelDisplay.quickAmounts"
            :key="amount"
            type="button"
            :class="[quickAmountClass, amountClass(activeStake, amount)]"
            :aria-pressed="Number(activeStake) === amount"
            @click="setQuickAmount(amount)"
          >
            {{ amount }}
          </button>
          <button type="button" :class="quickEditClass" @click="editingAmounts = true">
            {{ t('sports.betSlip.edit') }}
          </button>
        </div>

        <div v-if="panelDisplay.selections.length" class="shrink-0 px-3 pb-[18px] pt-[17px]">
          <div class="flex min-h-5 items-center justify-between gap-3 text-sm leading-5">
            <span class="text-text-2">{{ t('sports.betSlip.winnings') }}</span>
            <span class="min-w-0 break-all text-right font-bold tabular-nums">
              {{ panelDisplay.potentialReturnText }}
            </span>
          </div>
          <button
            type="button"
            class="mt-[18px] flex min-h-[49px] w-full items-center justify-center rounded-full bg-theme-primary px-4 py-3 text-sm font-bold text-text-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-text-1 disabled:cursor-not-allowed"
            :class="[
              panelDisplay.submitting ? 'gap-[5px]' : 'gap-2.5',
              userStore.isTrialAccount ? 'opacity-50' : 'hover:opacity-90'
            ]"
            :disabled="!panelDisplay.canSubmit || panelDisplay.submitting"
            :aria-busy="panelDisplay.submitting"
            @click="emit('submit')"
          >
            <Loading
              v-if="panelDisplay.submitting"
              type="spinner"
              size="20"
              color="currentColor"
              aria-hidden="true"
            />
            <span v-if="panelDisplay.submitting" role="status">{{
              t('sports.betSlip.confirming')
            }}</span>
            <template v-else>
              <span>{{ t('sports.betSlip.placeBet') }}</span>
              <span>{{ panelDisplay.totalStakeText }}</span>
            </template>
          </button>
          <button
            type="button"
            class="mt-3 min-h-[49px] w-full rounded-full bg-bg-2 px-4 py-3 text-sm font-bold text-text-2 hover:bg-bg-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
            @click="emit('mode', props.mode === 'single' ? 'parlay' : 'single')"
          >
            {{
              t(
                panelDisplay.mode === 'single'
                  ? 'sports.betSlip.addToAcca'
                  : 'sports.betSlip.singleBets'
              )
            }}
          </button>
        </div>

        <footer class="flex shrink-0 gap-3 px-[18px] pb-[18px]">
          <button
            v-if="panelDisplay.selections.length"
            type="button"
            class="flex h-[42px] w-[60px] shrink-0 items-center justify-center rounded-xl bg-bg-2 text-text-2 hover:bg-bg-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
            :aria-label="t('sports.betSlip.clear')"
            @click="emit('clear')"
          >
            <ClearIcon class="h-6 w-6" aria-hidden="true" />
          </button>
          <button
            ref="oddsSettingsTrigger"
            type="button"
            class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-bg-2 px-3 text-[13px] font-extrabold text-text-2 hover:bg-bg-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
            :class="panelDisplay.selections.length ? 'h-[42px]' : 'h-10'"
            :aria-expanded="oddsSettingsOpen"
            :aria-controls="oddsSettingsId"
            @click="oddsSettingsOpen = !oddsSettingsOpen"
          >
            <SettingsIcon class="h-6 w-6 shrink-0" aria-hidden="true" />
            {{ t('sports.betSlip.oddsSettings') }}
          </button>
        </footer>
      </fieldset>
    </div>
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out [&>section]:transition-transform [&>section]:duration-200 [&>section]:ease-out"
      enter-from-class="opacity-0 [&>section]:translate-y-full"
      enter-to-class="opacity-100 [&>section]:translate-y-0"
      leave-active-class="transition-opacity duration-150 ease-in [&>section]:transition-transform [&>section]:duration-150 [&>section]:ease-in"
      leave-from-class="opacity-100 [&>section]:translate-y-0"
      leave-to-class="opacity-0 [&>section]:translate-y-full"
    >
      <div
        v-if="oddsSettingsOpen"
        class="absolute inset-0 z-20 flex items-end bg-mask-60-1 p-2"
        @click.self="closeOddsSettings"
      >
        <section
          :id="oddsSettingsId"
          ref="oddsSettingsPanel"
          class="relative w-full rounded-xl bg-bg-2 p-4 shadow-xl outline-none"
          role="dialog"
          :aria-label="t('sports.betSlip.oddsSettings')"
          tabindex="-1"
          @keydown.esc.stop="closeOddsSettings"
          @keydown.tab="trapOddsSettingsFocus"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-1.5">
              <h3 class="text-sm font-bold">{{ t('sports.betSlip.oddsSettings') }}</h3>
              <button
                type="button"
                class="flex h-6 w-6 items-center justify-center rounded-full text-text-3 hover:text-text-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
                :aria-label="t('sports.betSlip.oddsSettingsHelp')"
                :aria-describedby="oddsInfoOpen ? oddsInfoId : undefined"
                @mouseenter="oddsInfoOpen = true"
                @mouseleave="oddsInfoOpen = false"
                @focus="oddsInfoOpen = true"
                @blur="oddsInfoOpen = false"
                @click="oddsInfoOpen = true"
              >
                <InfoIcon class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              class="flex h-6 w-6 items-center justify-center rounded text-text-3 hover:text-text-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
              :aria-label="t('sports.betSlip.closeOddsSettings')"
              @click="closeOddsSettings"
            >
              <CloseIcon class="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <p
            v-if="oddsInfoOpen"
            :id="oddsInfoId"
            role="tooltip"
            class="pointer-events-none absolute inset-x-3 bottom-full mb-2 rounded-lg bg-bg-3 px-3 py-2 text-xs leading-5 text-text-2 shadow-lg"
          >
            {{ t('sports.betSlip.oddsSettingsDescription') }}
          </p>
          <button
            type="button"
            role="checkbox"
            :aria-checked="props.acceptAnyOdds"
            :disabled="isSubmitting"
            class="mt-2 flex min-h-9 w-full items-center gap-2 text-left text-sm text-text-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
            @click="emit('acceptAnyOdds', !props.acceptAnyOdds)"
          >
            <component
              :is="props.acceptAnyOdds ? CheckedIcon : UncheckedIcon"
              class="h-4 w-4 shrink-0"
              :class="props.acceptAnyOdds ? 'text-theme-primary' : 'text-text-2'"
              aria-hidden="true"
            />
            {{ t('sports.betSlip.autoAcceptBetterOdds') }}
          </button>
        </section>
      </div>
    </Transition>
  </aside>
  <Teleport to="body">
    <div
      v-if="isSubmitting"
      class="pointer-events-none fixed right-0 top-16 z-[999999] flex min-h-12 w-[400px] max-w-full items-center gap-3 rounded-lg border border-opacity-10 bg-bg-6 px-3 py-4 text-base font-bold leading-4 text-text-1"
      role="status"
      aria-live="polite"
    >
      <span class="min-w-0 flex-1">{{ t('sports.betSlip.confirming') }}</span>
      <span
        class="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-theme-primary border-r-transparent"
        aria-hidden="true"
      />
    </div>
  </Teleport>
  <AmountsDialog
    v-if="editingAmounts"
    :amounts="quickAmounts"
    :currency-symbol="props.currencySymbol"
    @close="editingAmounts = false"
    @save="saveQuickAmounts"
  />
</template>

<script setup lang="ts">
import { computed, nextTick, onDeactivated, ref, useId, watch } from 'vue'
import { Loading } from 'vant'
import BetIcon from '@/static/svg/sports/betslip-empty.svg'
import CaretIcon from '@/static/svg/sports/caret-up.svg'
import ClearIcon from '@/static/svg/sports/clear-bets.svg'
import CloseIcon from '@/static/svg/close.svg'
import RemoveIcon from '@/static/svg/sports/bet-slip/remove.svg'
import OddsDownIcon from '@/static/svg/sports/bet-slip/odds-down.svg'
import RefreshIcon from '@/static/svg/refresh.svg'
import SettingsIcon from '@/static/svg/sports/odds-settings.svg'
import InfoIcon from '@/static/svg/info.svg'
import CheckedIcon from '@/static/svg/sports/bet-slip/checked.svg'
import UncheckedIcon from '@/static/svg/sports/bet-slip/unchecked.svg'
import StakeInput from './stake-input.vue'
import AmountsDialog from './amounts-dialog.vue'
import { useQuickAmountsScroll } from './useQuickAmountsScroll'
import { storeToRefs } from 'pinia'
import { useSportsBetSlipStore } from '@/stores/sportsBetSlip'
import { useUserStore } from '@/stores/user'
import { useLayoutStore } from '@/stores/layout'
import { globalShowToast } from '@/utils/toast'
import BetResult from './pc-result.vue'
import { useI18n } from 'vue-i18n'
import type { SportsBetMode, SportsBetSelection, SportsParlay } from '../../shared/types'

const props = defineProps<{
  open: boolean
  mode: SportsBetMode
  selections: SportsBetSelection[]
  parlays: SportsParlay[]
  balanceText: string
  currencySymbol: string
  totalStakeText: string
  potentialReturnText: string
  canSubmit: boolean
  refreshing: boolean
  focusedStakeId?: string
  submitting: boolean
  acceptAnyOdds: boolean
  result?: 'success' | 'failed' | null
  reusing?: boolean
}>()

const emit = defineEmits<{
  toggle: []
  remove: [id: string]
  stake: [id: string, value: string]
  parlayStake: [id: string, value: string]
  focusStake: [id: string, kind: SportsBetMode]
  max: [id: string, kind: SportsBetMode]
  quickAmount: [amount: number]
  mode: [mode: SportsBetMode]
  clear: []
  submit: []
  acceptAnyOdds: [value: boolean]
  refresh: []
  dismissResult: []
  history: []
  reuse: []
  unsupported: [action: 'settings' | 'history' | 'share']
}>()

const panelId = useId()
const layoutStore = useLayoutStore()
const panelElement = ref<HTMLElement | null>(null)
const panelHeader = ref<HTMLElement | null>(null)
const panelExpanded = ref(props.open)
const panelDuration = ref(0)
// 空态内容 168px + 赔率设置按钮 40px + 底部留白 18px，标题栏使用实际高度。
const emptyPanelBodyHeight = 168 + 40 + 18

function getPanelTransitionDuration(
  height: number,
  minHeight: number,
  maxHeight: number,
  opened: boolean
) {
  const [minDuration, maxDuration] = opened ? [400, 600] : [300, 450]
  if (![height, minHeight, maxHeight].every(Number.isFinite) || maxHeight <= minHeight) {
    return minDuration
  }
  const ratio = Math.min(1, Math.max(0, (height - minHeight) / (maxHeight - minHeight)))
  return Math.round(minDuration + (maxDuration - minDuration) * ratio)
}

watch(
  () => props.open,
  opened => {
    // 等内容更新后测量，再一起更新时长与位移，避免新增投注项时沿用空态高度。
    const panel = panelElement.value
    panelDuration.value = panel
      ? getPanelTransitionDuration(
          panel.offsetHeight,
          (panelHeader.value?.offsetHeight ?? 0) + emptyPanelBodyHeight,
          Number.parseFloat(getComputedStyle(panel).maxHeight),
          opened
        )
      : 0
    panelExpanded.value = opened
  },
  { flush: 'post' }
)
const oddsSettingsId = useId()
const oddsSettingsOpen = ref(false)
const oddsInfoOpen = ref(false)
const oddsInfoId = useId()
const oddsSettingsTrigger = ref<HTMLButtonElement | null>(null)
const oddsSettingsPanel = ref<HTMLElement | null>(null)
onDeactivated(() => {
  oddsSettingsOpen.value = false
})
watch(oddsSettingsOpen, async opened => {
  oddsInfoOpen.value = false
  if (!opened) return
  await nextTick()
  // 滑入时只移动焦点，避免浏览器滚动投注单。
  if (oddsSettingsOpen.value) oddsSettingsPanel.value?.focus({ preventScroll: true })
})
const { t } = useI18n()
const betSlipStore = useSportsBetSlipStore()
const userStore = useUserStore()
const { quickAmounts, quickAmountsStorageKey } = storeToRefs(betSlipStore)
// 关闭会立即清理报价；滑出时沿用最后一次展示，重新打开才恢复实时 props。
const panelDisplay = computed<typeof props & { quickAmounts: number[] }>(previous => {
  if (!props.open && previous) return previous
  return {
    ...props,
    selections: props.selections.map(selection => ({ ...selection })),
    parlays: props.parlays.map(parlay => ({ ...parlay })),
    quickAmounts: [...quickAmounts.value]
  }
})
const editingAmounts = ref(false)
const isSubmitting = computed(() => props.submitting)
const {
  scrollElement: quickAmountsScrollElement,
  dragging: quickAmountsDragging,
  endDrag: endQuickAmountsDrag,
  onPointerDown: onQuickAmountsPointerDown,
  onPointerMove: onQuickAmountsPointerMove,
  onPointerEnd: onQuickAmountsPointerEnd,
  onPointerLeave: onQuickAmountsPointerLeave,
  onClickCapture: onQuickAmountsClickCapture,
  onWheel: onQuickAmountsWheel
} = useQuickAmountsScroll()
const panelState = computed(() =>
  !props.open
    ? 'collapsed'
    : isSubmitting.value
      ? 'submitting'
      : (props.result ?? (props.selections.length ? props.mode : 'empty'))
)
const quickAmountClass =
  'h-9 w-[66px] shrink-0 rounded-xl px-2 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary'
const quickEditClass = `${quickAmountClass} bg-bg-10 text-text-1 hover:bg-bg-2`
watch([panelState, quickAmountsStorageKey, editingAmounts, oddsSettingsOpen], endQuickAmountsDrag, {
  flush: 'sync'
})

const focusedSingle = computed(
  () =>
    props.selections.find(selection => selection.id === props.focusedStakeId) ?? props.selections[0]
)
const focusedParlay = computed(
  () => props.parlays.find(parlay => parlay.id === props.focusedStakeId) ?? props.parlays[0]
)
const activeStake = computed(() => {
  const display = panelDisplay.value
  const rows = display.mode === 'single' ? display.selections : display.parlays
  return (rows.find(row => row.id === display.focusedStakeId) ?? rows[0])?.stake ?? ''
})
watch(
  [() => props.open, () => props.currencySymbol, () => props.submitting, () => props.mode],
  () => {
    editingAmounts.value = false
    oddsSettingsOpen.value = false
  }
)

function saveQuickAmounts(amounts: number[]) {
  if (!editingAmounts.value || isSubmitting.value) return
  if (!betSlipStore.saveQuickAmounts(amounts)) {
    globalShowToast({ type: 'fail', message: t('sports.betSlip.quickAmountsSaveFailed') })
    return
  }
  editingAmounts.value = false
}

watch(
  quickAmountsStorageKey,
  () => {
    editingAmounts.value = false
  },
  { flush: 'sync' }
)

function amountClass(stake: string, amount: number) {
  return Number(stake) === amount
    ? 'bg-theme-primary text-text-4'
    : 'bg-bg-10 text-text-1 hover:bg-bg-2'
}

function setQuickAmount(amount: number) {
  const target = props.mode === 'single' ? focusedSingle.value : focusedParlay.value
  if (isSubmitting.value) return
  if (target) emit('focusStake', target.id, props.mode)
  emit('quickAmount', amount)
}

function collapse() {
  if (oddsSettingsOpen.value) {
    closeOddsSettings()
    return
  }
  if (props.open) emit('toggle')
}

async function closeOddsSettings() {
  oddsSettingsOpen.value = false
  await nextTick()
  oddsSettingsTrigger.value?.focus({ preventScroll: true })
}

function trapOddsSettingsFocus(event: KeyboardEvent) {
  const buttons =
    oddsSettingsPanel.value?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
  if (!buttons?.length) return
  const first = buttons[0]
  const last = buttons[buttons.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === oddsSettingsPanel.value)) {
    event.preventDefault()
    last.focus({ preventScroll: true })
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus({ preventScroll: true })
  }
}
</script>
