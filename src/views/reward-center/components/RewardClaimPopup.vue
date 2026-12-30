<template>
  <transition name="dropdown-fade">
    <div
      v-show="props.visible"
      ref="panelRef"
      class="reward-claim-panel z-[60] flex max-h-[50vh] min-h-0 flex-col overflow-hidden"
      :class="panelClass"
    >
      <LiquidGlass v-if="!props.inline" />
      <RewardClaimPopupContent
        class="relative z-[1]"
        :pending-items="pendingItems"
        :pending-total-text="pendingTotalText"
        :pending-loading="rewardCenterStore.pendingLoading"
        :claim-disabled="rewardCenterStore.isClaimDisabled"
        :claiming="rewardCenterStore.claiming"
        :mobile="props.inline"
        @claim-all="claimAll"
        @claim-item="claimItem"
        @enter-center="handleEnterRewardCenter"
        @deposit="handleDeposit"
      />
    </div>
  </transition>

  <ClaimSuccessPopup
    v-model:visible="showClaimSuccess"
    :amount="claimSuccessAmount"
    :currency-symbol="claimSuccessCurrency"
    :title="t('rewardCenter.claimSuccessTitle')"
    :desc="t('rewardCenter.claimSuccessDesc')"
    :button-text="t('rewardCenter.ok')"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { isIosWebBrowser } from '@/composables/useIosFullscreenOverlay'
import { useRewardCenterClaim } from '@/composables/useRewardCenterClaim'
import { useRewardCenterStore } from '@/stores/rewardCenter'
import { getCurrentCurrency } from '@/utils/locale'
import {
  formatRewardCenterPopupAmount,
  type RewardCenterListItem
} from '@/views/reward-center/shared'
import { navigateTo } from '@/utils/router'
import RewardClaimPopupContent from './RewardClaimPopupContent.vue'
import LiquidGlass from '@/components/common/LiquidGlass.vue'

const props = withDefaults(
  defineProps<{
    visible: boolean
    inline?: boolean
  }>(),
  {
    inline: false
  }
)

const emit = defineEmits<{
  'update:visible': [value: boolean]
  deposit: []
  navigate: []
}>()

const { t } = useI18n()
const rewardCenterStore = useRewardCenterStore()

const panelRef = ref<HTMLElement | null>(null)
const showClaimSuccess = ref(false)
const claimSuccessAmount = ref('0.00')
const claimSuccessCurrency = ref(getCurrentCurrency())

const pendingItems = computed((): RewardCenterListItem[] =>
  rewardCenterStore.getPendingListItems(t).map(item => ({
    ...item,
    upToAmountText: t('rewardCenter.upTo', {
      amount:
        Number(item.raw.rewardAmount ?? 0) === 0
          ? '***'
          : formatRewardCenterPopupAmount(item.raw.rewardAmount)
    })
  }))
)
const pendingTotalText = computed(() =>
  formatRewardCenterPopupAmount(rewardCenterStore.pendingTotalAmount)
)

const panelClass = computed(() =>
  props.inline
    ? 'absolute inset-x-0 top-full mx-auto w-[92.5%] rounded-lg border border-popup-2 bg-popup-1 p-[10px] shadow-[0_4px_5px_var(--color-mask-20)] backdrop-blur-[10px]'
    : 'tg-glass-tokens absolute right-0 top-[calc(100%+8px)] w-[480px] rounded-[15px] px-5 py-4 [box-shadow:var(--glass-shadow)]'
)

const close = () => emit('update:visible', false)

const lockRootOnly = props.inline && isIosWebBrowser()
usePageScrollLock(() => props.inline && props.visible, {
  rootOnly: lockRootOnly,
  preventTouchMove: lockRootOnly
})

// 弹窗列表与角标共用 store；币种切换由 TopNav 统一刷新，此处不再重复请求

defineExpose({
  getPanelEl: () => panelRef.value
})

const openClaimSuccess = (amountText: string) => {
  claimSuccessCurrency.value = getCurrentCurrency()
  claimSuccessAmount.value = amountText
  showClaimSuccess.value = true
}

const { claimItem, claimAll } = useRewardCenterClaim({
  onSuccess: openClaimSuccess
})

const handleEnterRewardCenter = () => {
  close()
  emit('navigate')
  navigateTo('/reward-center')
}

const handleDeposit = () => {
  close()
  emit('deposit')
}
</script>

<style scoped lang="scss">
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.dropdown-fade-enter-to,
.dropdown-fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
