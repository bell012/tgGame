<template>
  <div class="w-full min-w-0 bg-bg-2 p-6">
    <div v-if="paymentMethodTabsRowVisible" class="overflow-hidden max-lg:-mr-6">
      <div
        ref="methodTabsRef"
        class="flex items-center gap-2 overflow-x-auto scrollbar-hide touch-pan-x scroll-smooth max-lg:select-none max-lg:pr-6 lg:gap-4"
        @wheel.prevent="handleMethodTabsWheel"
      >
        <button
          v-for="(item, index) in paymentMethodTabOptions"
          :key="item.rowId === '' || item.rowId == null ? `method-${index}` : item.rowId"
          type="button"
          :ref="el => setMethodTabRef(el, index)"
          data-scroll-center
          :aria-pressed="isMethodTabActive(item)"
          class="flex shrink-0 items-center justify-center rounded-lg max-lg:h-[41px] max-lg:bg-opacity-6 max-lg:px-5 max-lg:text-sm max-lg:font-bold max-lg:leading-[17px] max-lg:text-text-2 max-lg:aria-pressed:bg-theme-primary max-lg:aria-pressed:text-text-4"
          :class="{ 'payment-method-tab': isDesktop }"
          @click="handleMethodTabPress(item, index)"
        >
          <img
            v-if="item.customIcon"
            class="h-4 w-14 shrink-0 object-contain lg:mr-2 lg:size-[30px]"
            :src="item.customIcon"
            alt=""
          />
          <span class="min-w-0 truncate">{{ item.label }}</span>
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
    <div v-if="selectPaymentMethodsOption" class="mt-4 lg:mt-6">
      <div class="text-sm font-bold leading-normal text-text-1 max-lg:leading-5">
        {{
          selectPaymentMethodsOption?.kind === 'crypto'
            ? t('withdraw.receive_crypto')
            : isBankCardChannelType(selectPaymentMethodsOption)
              ? t('withdraw.bank_card_address')
              : t('withdraw.e_wallet_address')
        }}
      </div>
      <SkeletonTransition>
        <SkeletonBlock v-if="!hasLoadedAccountOptions" :class="cardGridClass">
          <SkeletonBlock
            effect="pulse"
            v-for="index in 6"
            :key="index"
            class="h-[133px] rounded-xl bg-bg-4 lg:h-[154px]"
          />
        </SkeletonBlock>
        <div v-else-if="accountCardOptions" :class="cardGridClass">
          <template v-if="hasLoadedAccountOptions">
            <AccountCardComponent
              v-for="(item, index) in accountCardOptions"
              :key="index"
              :option="item"
              :is-active="false"
              :enableDelete="true"
              :compact="!isDesktop"
              @set-default="modifyDefaultAccountCard"
              @delete="deleteAccountCard"
            />
          </template>

          <button
            v-if="canAddAccount"
            type="button"
            :disabled="!canAddAccount"
            @click="openAddAcountCard"
            class="flex h-[132px] w-full shrink-0 flex-col items-center justify-center rounded-[10px] border border-dashed border-theme-primary text-sm font-bold text-theme-primary lg:h-[154px] lg:rounded-xl lg:text-base"
          >
            <AddPlusIcon class="mb-3 h-4 w-4 text-current" />
            {{
              selectPaymentMethodsOption.kind == 'crypto'
                ? t('withdraw.add_address', { currency: selectPaymentMethodsOption.label })
                : isBankCardChannelType(selectPaymentMethodsOption)
                  ? t('withdraw.add_bank_card')
                  : t('withdraw.add_e_wallet')
            }}
          </button>
        </div>
      </SkeletonTransition>
    </div>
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
import { type ComponentPublicInstance, computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { useLayoutStore } from '@/stores/layout'
import { usePaymentMethodsFlow } from '@/components/paymentMethods/shared/usePaymentMethodsFlow'
import { isBankCardChannelType } from '@/components/paymentMethods/shared/usePaymentMethodsService'
import AddPlusIcon from '@/static/svg/withdraw/add-plus.svg?component'
import AccountCardComponent from '@/components/paymentMethods/accountCard.vue'
import DeleteNotificationPop from '@/components/paymentMethods/deleteNotificationPop.vue'
import AddAccountPop from '@/components/paymentMethods/addAccountPop.vue'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import SmsVerificationPop from '@/components/paymentMethods/smsVerificationPop.vue'
import PaymentPasswordPop from '@/components/paymentMethods/paymentPasswordPop.vue'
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
  initialization
} = usePaymentMethodsFlow({
  taskCenterAccountType: taskCenterAccountType.value,
  applyVirtualWalletTabRowGate: true
})
const { t } = useI18n()

const cardGridClass =
  'mt-2 grid grid-cols-[repeat(auto-fill,240px)] justify-start gap-2 lg:grid-cols-[repeat(auto-fill,280px)]'
const isDesktop = useMediaQuery(`(min-width: ${useLayoutStore().PC_BREAKPOINT}px)`)
const { menu: methodTabsRef, centerCurrentPage } = useTabletMenuScroll()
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
  if (!isDesktop.value) return
  await nextTick()
  scrollMethodTabIntoView(index)
}

// 首次选中收款方式时定位，避免账户列表加载完成后打断用户横滑。
watch(selectPaymentMethodsOption, () => centerCurrentPage(), { flush: 'post', once: true })

onMounted(async () => {
  await initialization()
})
</script>

<style scoped lang="scss">
.payment-method-tab {
  width: 184px;
  height: 62px;
  color: var(--color-text-level-1);
  border-radius: 12px;
  border: none;
  opacity: 0.96;
  background: var(--color-background-level-4);
}
.payment-method-tab[aria-pressed='true'] {
  color: var(--color-text-level-4);
  background: var(--color-theme-level-1);
}
</style>
