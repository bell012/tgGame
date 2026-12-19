<template>
  <div class="w-full font-['Inter']">
    <div class="flex w-full gap-2">
      <div
        v-if="methodsOptions"
        class="flex flex-1 gap-1 overflow-x-auto scrollbar-hide touch-pan-x"
      >
        <button
          v-for="(coin, index) in methodsOptions"
          :key="index"
          type="button"
          class="shrink-0 appearance-none py-2 px-2.5 rounded-full bg-bg-2 text-xs text-text-2 flex items-center justify-center border"
          :style="{
            border: `1px solid transparent`
          }"
          :class="{
            'bg-theme-primary font-[700] text-text-4': selectMethodsOption?.label === coin.label
          }"
          @click.stop="selectCoinCode(coin)"
        >
          <img class="w-5 aspect-square mr-1" :src="coin.customIcon" />
          {{ coin.label }}
        </button>
      </div>
      <button
        type="button"
        class="shrink-0 appearance-none p-2 rounded-full bg-bg-2 text-xs flex items-center border"
        :style="{
          border: `1px solid transparent`
        }"
        @click.stop="openCoinMorePanel"
      >
        <div class="w-8 h-5 relative mr-3">
          <img class="w-5 aspect-square mr-1 absolute left-0 z-30" :src="DOGEIcon" />
          <img class="w-5 aspect-square mr-1 absolute left-2 z-20" :src="TRXIcon" />
          <img class="w-5 aspect-square mr-1 absolute left-4 z-10" :src="BNBIcon" />
        </div>
        <h2 class="mr-1">{{ t('deposit.deposit_more') }}</h2>
        <ChevronRightSmallIcon class="w-1 h-2" />
      </button>
    </div>
    <div class="mt-3.5 p-3.5 bg-bg-2 rounded-lg">
      <div>
        <div
          class="flex items-center justify-between text-xs sm:text-sm font-normal leading-normal"
        >
          <span>{{ t('withdraw.receive_crypto') }}</span>
          <button
            v-if="hasSelectedReceiveAddress"
            type="button"
            class="flex items-center text-xs sm:text-sm text-text-2"
            @click="emit('handleOpenAcountListPop')"
          >
            {{ t('withdraw.change') }}
            <ChevronRightSmallIcon class="ml-1 h-2 w-1" />
          </button>
        </div>
        <button
          v-if="!hasSelectedReceiveAddress"
          type="button"
          class="mt-2 flex h-[45px] w-full items-center justify-center rounded-lg border border-dashed border-theme-primary text-sm font-bold text-theme-primary"
          @click="emit('handleOpenAcountListPop')"
        >
          <AddPlusIcon class="mr-2 h-4 w-4 text-current" />
          {{ t('withdraw.add_address', { currency: selectMethodsOption?.label }) }}
        </button>
        <button
          v-else
          type="button"
          class="mt-2 flex w-full items-center rounded-lg bg-opacity-6 p-[14px] text-left"
          @click="emit('handleOpenAcountListPop')"
        >
          <div class="mr-3 h-[25px] w-[25px] shrink-0 overflow-hidden rounded-full">
            <gameRemoteImg
              v-if="accountCardOption?.customRoundIcon"
              :img="{ src: accountCardOption?.customRoundIcon, maintain: false, fit: 'contain' }"
              class="h-full w-full"
              :alt="accountCardOption?.label"
            />
          </div>
          <div class="min-w-0 flex-1 text-sm font-semibold text-text-1">
            <p class="truncate">{{ accountCardOption?.accountNo }}</p>
          </div>
        </button>
      </div>
      <div class="mt-5">
        <div class="text-xs font-normal leading-normal">{{ t('withdraw.amount') }}</div>
        <div
          class="withdraw-amount-field mt-2.5 flex h-[45px] w-full items-center gap-[7px] rounded-[8px] border border-input-2 bg-input-4 px-[14px] text-[16px]"
        >
          <span
            class="inline-flex h-5 min-w-5 shrink-0 items-center text-xl leading-5 text-theme-primary"
          >
            {{ currencySymbol }}
          </span>
          <input
            type="number"
            v-model="amountModel"
            :placeholder="t('withdraw.amount_placeholder')"
            class="min-w-0 flex-1 bg-transparent text-[16px] font-bold text-text-1 outline-none placeholder:text-xs placeholder:font-[400] placeholder:text-text-3 focus:outline-none focus:ring-0"
          />
          <div v-if="amountModel && youGetAmount" class="flex shrink-0 items-center">
            <p class="mr-1 whitespace-nowrap text-xs text-text-1">
              {{ t('withdraw.you_get') }} ≈ {{ youGetAmount }}
            </p>
            <div class="h-4 w-4 shrink-0 overflow-hidden rounded-full">
              <gameRemoteImg
                v-if="selectMethodsOption?.customRoundIcon"
                :img="{
                  src: selectMethodsOption?.customRoundIcon,
                  maintain: false,
                  fit: 'contain'
                }"
                class="h-full w-full"
                :alt="selectMethodsOption?.label"
              />
            </div>
          </div>
        </div>
        <div class="mt-3.5 flex items-center">
          <div class="text-xs font-normal leading-normal">
            {{ t('withdraw.balance') }}：<span class="text-theme-primary">{{
              formattedBalance
            }}</span>
          </div>
          <button
            type="button"
            class="ml-1 inline-flex items-center justify-center text-icon-2"
            @click="emit('refreshBalance')"
          >
            <RefreshIcon class="w-3.5" :class="{ 'animate-spin': isRefreshingBalance }" />
          </button>
        </div>
      </div>
      <div class="mt-5 p-2.5 rounded-lg bg-theme-3 flex items-start">
        <InfoIcon class="w-5 h-5 mr-1 shrink-0 text-theme-primary" />
        <div class="text-xs text-text-2 font-normal leading-normal">
          {{ t('withdraw.crypto_address_notice') }}
        </div>
      </div>
      <div class="mt-5 flex items-center">
        <AmountInfoIcon class="w-3.5 h-3.5 mr-1 text-icon-2" />
        <div class="text-xs text-text-2">{{ t('withdraw.crypto_help') }}</div>
      </div>
      <button
        class="mt-5 w-full h-10 flex items-center justify-center rounded-lg font-semibold text-text-4"
        :class="[!isWithdrawDisabled ? 'btn-primary' : 'bg-theme-2 cursor-not-allowed']"
        :disabled="isWithdrawDisabled"
        @click="doWithdrawDeposit"
      >
        {{ t('withdraw.withdraw_now') }}
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { globalShowToast } from '@/utils/toast'
import { useI18n } from 'vue-i18n'
import DOGEIcon from '@/static/img/crypto/DOGE.png'
import TRXIcon from '@/static/img/crypto/TRX.png'
import BNBIcon from '@/static/img/crypto/BNB.png'
import ChevronRightSmallIcon from '@/static/svg/deposit/chevron-right-small.svg?component'
import AmountInfoIcon from '@/static/svg/deposit/amount-info.svg?component'
import RefreshIcon from '@/static/svg/refresh.svg?component'
import InfoIcon from '@/static/svg/info.svg?component'
import AddPlusIcon from '@/static/svg/withdraw/add-plus.svg?component'
import { computed } from 'vue'
import type { FastAmountItem } from '@/api/interface/withdraw'
import gameRemoteImg from '@/components/common/gameRemoteImg.vue'

import type {
  AccountCardOption,
  PaymentMethodsOption
} from '@/components/paymentMethods/shared/usePaymentMethodsService'

interface Props {
  methodsOptions?: PaymentMethodsOption[]
  selectMethodsOption?: PaymentMethodsOption
  accountCardOption?: AccountCardOption
  hasSelectedReceiveAddress: boolean
  amount?: number
  quickAmounts?: FastAmountItem[]
  isWithdrawDisabled: boolean
  currencySymbol: string
  isRefreshingBalance: boolean
  formattedBalance: string
  youGetAmount: string
}
const props = defineProps<Props>()

const { t } = useI18n()
const unavailableMessage = t('withdraw.unavailable')

const amountModel = computed({
  get: () => props.amount,
  set: value => emit('update:amount', value)
})

const emit = defineEmits<{
  'update:amount': [value: number | undefined]
  methodTabClick: [value: PaymentMethodsOption]
  applyQuickAmount: [value: FastAmountItem]
  handleOpenAcountListPop: []
  refreshBalance: []
  beginSubmitWithdraw: []
}>()

const showUnavailableToast = () => {
  globalShowToast({
    message: unavailableMessage,
    type: 'fail'
  })
}

const selectCoinCode = (option: PaymentMethodsOption) => {
  if (option.label !== 'USDT') {
    showUnavailableToast()
    return
  }
  emit('methodTabClick', option)
}

const openCoinMorePanel = () => {
  showUnavailableToast()
  return
}

const doWithdrawDeposit = () => {
  if (props.isWithdrawDisabled) {
    return
  }
  emit('beginSubmitWithdraw')
}
</script>
<style scoped lang="scss">
.withdraw-amount-field {
  background-color: var(--color-input-level-4);
  border-color: var(--color-input-level-2);
}

.withdraw-amount-field:focus-within {
  border-color: var(--color-theme-level-1);
}

.withdraw-amount-field input::placeholder {
  color: var(--color-text-level-3);
  font-weight: 400;
  opacity: 1;
  -webkit-text-fill-color: var(--color-text-level-3);
}

input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  appearance: textfield; /* 禁用默认浏览器样式 */
  -webkit-appearance: textfield; /* 针对 Safari 和 Webkit 浏览器 */
  -moz-appearance: textfield; /* 针对 Firefox */
}
</style>
