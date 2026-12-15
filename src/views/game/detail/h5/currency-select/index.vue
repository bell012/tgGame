<template>
  <div
    ref="trigger"
    class="currency-select-trigger relative flex items-center gap-2"
    :class="
      floating
        ? 'h-[34px] rounded-[10px] border border-[var(--game-floating-border)] bg-[var(--game-floating-bg)] px-[7px] sm:h-[52px] sm:rounded-xl sm:px-3'
        : 'h-[35px] rounded-lg bg-opacity-6 px-2'
    "
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-[5px] text-[13px]"
      :class="[
        floating
          ? 'font-medium text-common-100 sm:text-base sm:font-bold'
          : 'font-semibold text-text-1',
        { 'cursor-not-allowed opacity-60': userStore.isTrialAccount }
      ]"
      :aria-label="t('gameDetail.selectedCurrency')"
      :disabled="currencyDisabled"
      @click="visible = true"
    >
      <SmartImage
        v-if="selectedData"
        :src="selectedData.icon"
        alt=""
        class="shrink-0 object-contain"
        :class="floating ? 'size-[15px] sm:size-5' : 'size-5'"
      />
      <span class="min-w-0 truncate" :title="selectedBalanceText">
        <template v-if="isMobile && !floating">
          <span class="sr-only">{{ selectedBalanceText }}</span>
          <span aria-hidden="true" :class="{ 'balance-refreshing': balanceAnimating }">
            <template
              v-for="(item, index) in balanceCharacters"
              :key="`${balanceAnimationRound}-${index}`"
            >
              <span
                v-if="item.isDigit && balanceAnimating"
                class="balance-digit relative inline-block overflow-hidden align-[-0.2em] leading-[1.2]"
                :style="{ '--digit-delay': `${item.delay}ms` }"
              >
                <span class="invisible">{{ item.character }}</span>
                <span class="balance-reel absolute left-0 top-0 w-full">
                  <span v-for="step in 21" :key="step" class="block h-[1.2em]">
                    {{ (Number(item.character) + step - 1) % 10 }}
                  </span>
                </span>
              </span>
              <template v-else>{{ item.character }}</template>
            </template>
          </span>
        </template>
        <template v-else>{{ selectedBalanceText }}</template>
      </span>
      <DropdownIcon
        v-if="floating"
        class="size-2.5 shrink-0 text-icon-2 sm:size-3"
        aria-hidden="true"
      />
    </button>
    <div class="flex h-full shrink-0 items-center gap-2">
      <button
        v-if="!floating"
        type="button"
        class="flex h-full shrink-0 items-center text-text-1 disabled:opacity-50"
        :aria-label="t('gameDetail.refreshBalance')"
        :aria-busy="isRefreshBusy"
        :disabled="isRefreshBusy"
        @click="refreshBalance"
      >
        <RefreshIcon
          class="size-[15px] motion-reduce:animate-none"
          :class="{ 'animate-[spin_2s_linear_infinite]': isRefreshBusy }"
          aria-hidden="true"
        />
      </button>
      <button
        v-if="!floating"
        type="button"
        class="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-opacity-10 text-icon-2"
        :aria-label="t('gameDetail.selectCurrencyTitle')"
        :class="{ 'cursor-not-allowed opacity-60': userStore.isTrialAccount }"
        :disabled="currencyDisabled"
        @click="visible = true"
      >
        <DropdownIcon class="size-[10px]" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="flex size-5 shrink-0 items-center justify-center bg-theme-primary text-text-4"
        :class="floating ? 'rounded-[5px] sm:size-8 sm:rounded-[7.2px]' : 'rounded'"
        :aria-label="t('deposit.title')"
        :disabled="disabled"
        @click="emit('deposit')"
      >
        <DepositPlusIcon :class="floating ? 'size-2.5 sm:size-4' : 'size-3'" aria-hidden="true" />
      </button>
    </div>
    <Teleport to="body" v-if="isMobile">
      <popup
        v-model:visible="visible"
        :fullscreen="floating"
        :change-currency="changeCurrency"
        :disabled="currencyDisabled"
      />
    </Teleport>
    <DesktopPopup
      v-else
      class="absolute right-0 w-[288px]"
      :class="popupAbove ? 'bottom-[calc(100%+10px)]' : 'top-[calc(100%+10px)]'"
      :style="{ '--floating-popup-space': `${popupSpace}px` }"
      v-model:visible="visible"
      desktop
      floating
      :change-currency="changeCurrency"
      :disabled="currencyDisabled"
    />
  </div>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/stores/user'
import RefreshIcon from '@/static/svg/game/detail/top/refresh.svg?component'
import DropdownIcon from '@/static/svg/game/detail/top/currency-dropdown.svg?component'
import DepositPlusIcon from '@/static/svg/game/detail/top/deposit-plus.svg?component'
import { computed, onBeforeUnmount, onDeactivated, onMounted, provide, ref, watch } from 'vue'
import Popup from './popup.vue'
import DesktopPopup from '../../desktop/currency-select/popup.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import SmartImage from '@/components/common/SmartImage.vue'
import type { CurrencyOptionItem } from '@/components/common/currency-selector/currency-select-options'

const { t } = useI18n()
const props = defineProps<{
  floating?: boolean
  changeCurrency: (value: string) => Promise<boolean>
  disabled: boolean
}>()
const userStore = useUserStore()
const currencyDisabled = computed(() => props.disabled || userStore.isTrialAccount)
const refreshFeedbackActive = ref(false)
const isRefreshBusy = computed(() => userStore.isRefreshingBalance || refreshFeedbackActive.value)
let refreshFeedbackTimer: ReturnType<typeof setTimeout> | undefined
const balanceAnimating = ref(false)
const balanceAnimationRound = ref(0)
let balanceAnimationTimer: ReturnType<typeof setTimeout> | undefined

const stopBalanceAnimation = () => {
  clearTimeout(balanceAnimationTimer)
  balanceAnimationTimer = undefined
  balanceAnimating.value = false
}

const clearRefreshFeedback = () => {
  clearTimeout(refreshFeedbackTimer)
  refreshFeedbackTimer = undefined
  refreshFeedbackActive.value = false
}

const finishBalanceAnimationRound = () => {
  if (userStore.isRefreshingBalance && isMobile.value && !props.floating) {
    balanceAnimationRound.value += 1
    balanceAnimationTimer = setTimeout(finishBalanceAnimationRound, 1300)
    return
  }
  stopBalanceAnimation()
  clearRefreshFeedback()
}

const refreshBalance = () => {
  if (isRefreshBusy.value) return
  refreshFeedbackActive.value = true
  if (isMobile.value && !props.floating) {
    stopBalanceAnimation()
    balanceAnimationRound.value = 0
    balanceAnimating.value = true
    // 数字回弹完成后统一结束反馈；请求尚未完成则继续下一轮。
    balanceAnimationTimer = setTimeout(finishBalanceAnimationRound, 1300)
  } else {
    refreshFeedbackTimer = setTimeout(clearRefreshFeedback, 2000)
  }
  void userStore.refreshBalance()
}
const clearBalanceFeedback = () => {
  clearRefreshFeedback()
  stopBalanceAnimation()
}
onDeactivated(clearBalanceFeedback)
onBeforeUnmount(clearBalanceFeedback)

const isMobile = useIsMobile()
const visible = ref(false)
const trigger = ref<HTMLElement>()
const popupAbove = ref(false)
const popupSpace = ref(294)
const updatePopupPlacement = () => {
  if (!visible.value || isMobile.value || !trigger.value) return
  const rect = trigger.value.getBoundingClientRect()
  const above = Math.max(0, rect.top - 18)
  const below = Math.max(0, window.innerHeight - rect.bottom - 18)
  popupAbove.value = below < 294 && above > below
  popupSpace.value = popupAbove.value ? above : below
}
watch([visible, isMobile], updatePopupPlacement, { flush: 'post' })
onMounted(() => window.addEventListener('resize', updatePopupPlacement))
onBeforeUnmount(() => window.removeEventListener('resize', updatePopupPlacement))
const emit = defineEmits<{
  change: [value: CurrencyOptionItem | undefined]
  deposit: []
}>()
const {
  currentCompactBalanceText,
  currentBalanceAmountText,
  currentCurrencyCode,
  currentCurrencyOption,
  currencyOptions,
  currencySelectOptions,
  setDisplayCurrency
} = useDisplayCurrency()

const selectOptions = computed(() => currencySelectOptions.value)
provide('currency-select-options', selectOptions)
provide('currency-select-balance-options', currencyOptions)

const selectedId = computed(() => currentCurrencyCode.value)
watch([currentCurrencyCode, isMobile, () => props.floating], () => {
  if (balanceAnimating.value) clearBalanceFeedback()
})
provide('currency-select-selected-id', selectedId)

const selectedData = computed(() => {
  return currentCurrencyOption.value ?? selectOptions.value[0]
})

const selectedBalanceText = computed(() => {
  return isMobile.value ? currentCompactBalanceText.value : currentBalanceAmountText.value
})

const balanceCharacters = computed(() => {
  let digitIndex = 0
  return Array.from(selectedBalanceText.value, character => {
    const isDigit = /[0-9]/.test(character)
    return { character, isDigit, delay: isDigit ? Math.min(digitIndex++, 5) * 40 : 0 }
  })
})

const handleSelect = (item: CurrencyOptionItem) => {
  setDisplayCurrency(item.value)
  emit('change', item)
}

provide('currency-select-on-select', handleSelect)

watch(
  selectedData,
  value => {
    emit('change', value)
  },
  { immediate: true }
)
</script>

<style scoped>
.balance-refreshing .balance-reel {
  animation: balance-digit-roll calc(1000ms - var(--digit-delay)) cubic-bezier(0.15, 0.65, 0.25, 1)
    var(--digit-delay) both;
}

.balance-refreshing .balance-digit {
  animation: balance-digit-settle 500ms ease-out 800ms both;
}

@keyframes balance-digit-roll {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-24em);
  }
}

@keyframes balance-digit-settle {
  0%,
  100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-0.5em);
  }
  50% {
    transform: translateY(0.18em);
  }
  73% {
    transform: translateY(-0.16em);
  }
  87% {
    transform: translateY(0.04em);
  }
}

@media (prefers-reduced-motion: reduce) {
  .balance-refreshing .balance-reel,
  .balance-refreshing .balance-digit {
    animation: none;
  }
}
</style>
