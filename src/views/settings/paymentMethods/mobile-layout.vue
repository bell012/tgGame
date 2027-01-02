<template>
  <div class="relative min-h-full w-full">
    <div
      v-if="paymentMethodTabsRowVisible"
      class="payment-methods-mobile-tabs fixed left-0 right-0 top-[49px] z-20 overflow-hidden bg-bg-1 p-3.5"
    >
      <div
        ref="methodTabsRef"
        class="flex w-full items-center gap-2 overflow-x-auto scrollbar-hide touch-pan-x scroll-smooth"
        @wheel.prevent="handleMethodTabsWheel"
      >
        <button
          v-for="(item, index) in paymentMethodTabOptions"
          :key="item.rowId === '' || item.rowId == null ? `method-${index}` : item.rowId"
          type="button"
          :ref="el => setMethodTabRef(el, index)"
          class="payment-method-tab flex shrink-0 items-center justify-center"
          :class="{ 'is-active': isMethodTabActive(item) }"
          @click="handleMethodTabPress(item, index)"
        >
          <span>{{ item.label }}</span>
        </button>
      </div>
    </div>
    <ThemedEmptyState
      v-else-if="hasLoadedPaymentMethodsOptions && !paymentMethodTabsRowVisible"
      :dark-image="defaultImgDark"
      :light-image="defaultImgLight"
      image-alt="$t('referral.referralRecords.title')"
      message="No data available at the moment."
      class="mt-[122px]"
      text-class="mt-[10px] w-[200px] text-center text-[12px] font-[500] leading-[18px] text-text-1"
    />
    <div
      v-if="selectPaymentMethodsOption"
      class="payment-methods-mobile-content px-0 pb-[104px]"
      :class="paymentMethodTabsRowVisible ? 'pt-[64px]' : 'pt-3.5'"
    >
      <SkeletonTransition>
        <SkeletonBlock v-if="!hasLoadedAccountOptions" class="flex flex-col gap-2.5 px-3.5">
          <SkeletonBlock
            effect="pulse"
            v-for="index in 6"
            :key="index"
            class="h-[76px] rounded-xl bg-bg-2"
          />
        </SkeletonBlock>
        <div
          v-else-if="accountCardOptions && accountCardOptions.length > 0"
          class="flex flex-col gap-2.5"
        >
          <AccountItemComponent
            v-for="(item, index) in accountCardOptions"
            :key="index"
            :option="item"
            :is-active="false"
            :enableDelete="true"
            @set-default="modifyDefaultAccountCard"
            @delete="deleteAccountCard"
            @select="openAccountDetailsPop"
          />
        </div>
        <!-- 空状态区域 -->
        <ThemedEmptyState
          v-else
          :dark-image="defaultImgDark"
          :light-image="defaultImgLight"
          image-alt="$t('referral.referralRecords.title')"
          message="No data available at the moment."
          class="mt-[122px]"
          text-class="mt-[10px] w-[200px] text-center text-[12px] font-[500] leading-[18px] text-text-1"
        />
      </SkeletonTransition>
    </div>
    <H5BottomAnchor v-if="paymentMethodTabsRowVisible && selectPaymentMethodsOption">
      <div class="w-full bg-bg-1 px-3.5 pb-7 pt-3.5">
        <button
          type="button"
          class="flex h-10 w-full items-center justify-center rounded-lg bg-theme-primary text-sm font-bold text-text-4"
          :class="canAddAccount ? 'bg-theme-primary' : 'bg-theme-2 cursor-not-allowed'"
          :disabled="!canAddAccount"
          @click="openAddAcountCard"
        >
          <AddPlusIcon class="mr-1 h-4 w-4 text-current" />
          {{
            selectPaymentMethodsOption && selectPaymentMethodsOption.kind == 'crypto'
              ? t('withdraw.add_address', { currency: selectPaymentMethodsOption.label })
              : isBankCardChannelType(selectPaymentMethodsOption)
                ? t('withdraw.add_bank_card')
                : t('withdraw.add_e_wallet')
          }}
        </button>
      </div>
    </H5BottomAnchor>
    <DeleteNotificationPop
      v-model="deleteNotificationVisible"
      :label="selectPaymentMethodsOption?.label ?? ''"
      @close="coloseDeleteNotification"
      @confirm="confirmDeleteAccountCard"
    />
    <AddAccountPop
      v-model="addAccountOptionVisible"
      :option="selectPaymentMethodsOption"
      @close="closeAddAcountCard"
      @confirm="addAcountCard"
    />
    <SmsVerificationPop
      v-model="smsVerificationVisible"
      :phone-number="maskedPhoneNumber"
      :sending="isSendingSmsCode"
      :loading="isCheckingSmsCode || isSubmittingAdd"
      :countdown-trigger="smsCountdownTrigger"
      @close="closeSmsVerification"
      @resend="handleAddAccountOptionSmsVerificationResend"
      @confirm="handleAddAccountOptionSmsVerificationConfirm"
    />
    <PaymentPasswordPop
      v-model="paymentPasswordVisible"
      :loading="isCheckingPaymentPassword || isSubmittingAdd"
      @close="closePaymentPasswordVerification"
      @confirm="handleAddAccountOptionPaymentPasswordVerificationConfirm"
    />
    <AccountDetailsPop
      v-model="accountDetailsPopVisible"
      :option="selectAccountCardOption"
      @close="closeAccountDetailsPop"
    />
    <KindReminderPop
      v-model="kindReminderVisible"
      :reason="kindReminderReason"
      @settings="handleKindReminderSettings"
      @skip="handleKindReminderSkid"
      @close="handleKindReminderSkid"
    />
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import H5BottomAnchor from '@/components/common/H5BottomAnchor.vue'
import { type ComponentPublicInstance, computed, nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { usePaymentMethodsFlow } from '@/components/paymentMethods/shared/usePaymentMethodsFlow'
import { isBankCardChannelType } from '@/components/paymentMethods/shared/usePaymentMethodsService'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import AddPlusIcon from '@/static/svg/withdraw/add-plus.svg?component'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import AccountItemComponent from '@/components/paymentMethods/accountItem.vue'
import DeleteNotificationPop from '@/components/paymentMethods/deleteNotificationPop.vue'
import AddAccountPop from '@/components/paymentMethods/addAccountPop.vue'
import SmsVerificationPop from '@/components/paymentMethods/smsVerificationPop.vue'
import PaymentPasswordPop from '@/components/paymentMethods/paymentPasswordPop.vue'
import AccountDetailsPop from '@/components/paymentMethods/accountDetailsPop.vue'
import KindReminderPop from '@/components/paymentMethods/kindReminderPop.vue'

const route = useRoute()

/** 读取任务中心传入的账户类型，仅接受后台已约定的三个枚举。 */
const taskCenterAccountType = computed(() => {
  const value = String(
    Array.isArray(route.query.taskCenterAccountType)
      ? route.query.taskCenterAccountType[0]
      : (route.query.taskCenterAccountType ?? '')
  ).trim()

  return value === 'YHK' || value === 'SZHB' || value === 'TXZH' ? value : undefined
})

const {
  kindReminderVisible,
  kindReminderReason,
  addAccountOptionVisible,
  deleteNotificationVisible,
  paymentPasswordVisible,
  smsVerificationVisible,
  paymentMethodTabOptions,
  paymentMethodTabsRowVisible,
  hasLoadedPaymentMethodsOptions,
  accountCardOptions,
  hasLoadedAccountOptions,
  canAddAccount,
  selectPaymentMethodsOption,
  maskedPhoneNumber,
  isSendingSmsCode,
  isCheckingSmsCode,
  isCheckingPaymentPassword,
  isSubmittingAdd,
  smsCountdownTrigger,
  accountDetailsPopVisible,
  selectAccountCardOption,
  openAddAcountCard,
  closeAddAcountCard,
  addAcountCard,
  deleteAccountCard,
  coloseDeleteNotification,
  confirmDeleteAccountCard,
  modifyDefaultAccountCard,
  handleMethodTabClick,
  isMethodTabActive,
  closeSmsVerification,
  handleKindReminderSettings,
  handleKindReminderSkid,
  handleAddAccountOptionSmsVerificationResend,
  handleAddAccountOptionSmsVerificationConfirm,
  closePaymentPasswordVerification,
  handleAddAccountOptionPaymentPasswordVerificationConfirm,
  openAccountDetailsPop,
  closeAccountDetailsPop,
  initialization
} = usePaymentMethodsFlow({
  taskCenterAccountType: taskCenterAccountType.value,
  applyVirtualWalletTabRowGate: true
})
usePageScrollLock(
  () =>
    kindReminderVisible.value ||
    addAccountOptionVisible.value ||
    deleteNotificationVisible.value ||
    paymentPasswordVisible.value ||
    smsVerificationVisible.value ||
    accountDetailsPopVisible.value,
  { preventTouchMove: true }
)
const { t } = useI18n()

const methodTabsRef = ref<HTMLElement | null>(null)
const methodTabRefs = ref<(HTMLButtonElement | null)[]>([])

const setMethodTabRef = (element: Element | ComponentPublicInstance | null, index: number) => {
  const target =
    element instanceof HTMLButtonElement
      ? element
      : element && '$el' in element && element.$el instanceof HTMLButtonElement
        ? element.$el
        : null

  methodTabRefs.value[index] = target
}

const scrollMethodTabIntoView = (index: number) => {
  const target = methodTabRefs.value[index]

  if (!methodTabsRef.value || !target) {
    return
  }

  target.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
    inline: 'center'
  })
}

const handleMethodTabsWheel = (event: WheelEvent) => {
  if (!methodTabsRef.value) {
    return
  }

  methodTabsRef.value.scrollBy({
    left: event.deltaY !== 0 ? event.deltaY : event.deltaX,
    behavior: 'auto'
  })
}

const handleMethodTabPress = async (
  item: Parameters<typeof handleMethodTabClick>[0],
  index: number
) => {
  handleMethodTabClick(item)
  await nextTick()
  scrollMethodTabIntoView(index)
}

onMounted(async () => {
  await initialization()
})
</script>

<style scoped lang="scss">
.payment-method-tab {
  padding: 8px 20px;
  color: var(--color-text-level-1);
  font-size: 12px;
  font-weight: 700;
  border-radius: 18px;
  border: 1px solid var(--color-opacity-10);
  opacity: 0.96;
  background: var(--color-background-level-4);
}
.payment-method-tab.is-active {
  color: var(--color-text-level-4);
  border-color: transparent;
  background: var(--color-theme-level-1);
}
</style>
