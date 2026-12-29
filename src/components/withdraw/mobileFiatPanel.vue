<template>
  <div class="w-full font-['Inter']">
    <div class="w-full p-3.5 bg-bg-2 rounded-lg">
      <p class="text-xs font-normal leading-normal text-text-1">{{ t('withdraw.methods') }}</p>
      <div v-if="methodItems.length > 0" class="mt-2.5 flex flex-col items-center gap-[6px]">
        <div
          ref="methodListRef"
          class="grid w-full grid-cols-3 gap-[7px] pt-[5px] transition-all duration-300"
          :class="methodsExpanded ? 'overflow-visible' : 'max-h-[193px] overflow-hidden'"
        >
          <button
            v-for="item in methodItems"
            :key="item.rowId ?? item.label"
            type="button"
            class="wallet-method-tile relative flex min-w-0 flex-col items-center gap-[3px] rounded-[8px] p-[8px]"
            :class="{ 'is-selected': selectMethodsOption?.label === item.label }"
            @click.stop="selectMethod(item)"
          >
            <span class="flex h-6 w-full items-center justify-center">
              <img
                v-if="item.customIcon"
                :src="item.customIcon"
                alt=""
                class="max-h-full max-w-full object-contain"
              />
            </span>
            <span class="w-full truncate text-center text-xs leading-[15px]">
              {{ item.label }}
            </span>
          </button>
        </div>
        <button
          v-if="canExpandMethods"
          type="button"
          class="flex h-[17px] items-center gap-[5px] text-[11px] leading-[13px] text-text-3"
          :aria-expanded="methodsExpanded"
          @click="methodsExpanded = !methodsExpanded"
        >
          {{ methodsExpanded ? t('gameDetail.collapse') : t('gameDetail.expand') }}
          <ExpandUpDoubleIcon v-if="methodsExpanded" class="h-2 w-[9px]" />
          <ExpandDownDoubleIcon v-else class="h-2 w-[9px]" />
        </button>
      </div>
    </div>
    <div class="mt-2.5 p-3.5 bg-bg-2 rounded-lg">
      <div>
        <div
          class="flex items-center justify-between text-xs sm:text-sm font-normal leading-normal"
        >
          <span>{{
            isBankCardChannelType(selectMethodsOption)
              ? t('withdraw.bank_card_address')
              : t('withdraw.e_wallet_address')
          }}</span>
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
          {{
            isBankCardChannelType(selectMethodsOption)
              ? t('withdraw.add_bank_card')
              : t('withdraw.add_e_wallet')
          }}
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
            <p class="truncate">
              {{ accountCardOption?.accountNo }}
            </p>
          </div>
        </button>
      </div>
    </div>
    <div class="mt-2.5 p-3.5 bg-bg-2 rounded-lg">
      <div class="flex items-center justify-between">
        <div class="text-xs font-normal leading-normal">{{ t('withdraw.amount') }}</div>
        <div class="flex items-center text-xs text-text-2">
          {{ t('withdraw.balance') }}：
          <span class="text-text-1 font-bold">{{ formattedBalance }}</span>
          <ChevronRightSmallIcon class="ml-1 w-1 h-2 text-text-1" />
        </div>
      </div>
      <div
        class="withdraw-amount-field mt-2.5 flex h-[45px] w-full items-center gap-[7px] rounded-[8px] border border-input-2 bg-input-4 px-[14px] text-[16px]"
      >
        <span class="inline-flex size-5 shrink-0 items-center text-xl leading-5 text-theme-primary">
          {{ currencySymbol }}
        </span>
        <input
          type="number"
          v-model="amountModel"
          :placeholder="t('withdraw.amount_placeholder')"
          class="min-w-0 flex-1 bg-transparent text-[16px] font-bold text-text-1 outline-none placeholder:text-xs placeholder:font-[400] placeholder:text-text-3 focus:outline-none focus:ring-0"
        />
      </div>
      <div
        v-if="quickAmounts && quickAmounts.length > 0"
        class="mt-3.5 flex w-full flex-col items-center gap-[6px] rounded-[8px] bg-bg-11 p-[10px]"
      >
        <div
          ref="presetsRef"
          class="grid w-full grid-cols-3 gap-[6px] transition-all duration-300"
          :class="expanded ? 'max-h-64 overflow-y-auto' : 'max-h-[86px] overflow-hidden'"
        >
          <button
            v-for="(item, index) in quickAmounts"
            :key="`${item.amount ?? index}`"
            type="button"
            class="flex h-10 items-center justify-center rounded-[7px] text-base leading-[19px]"
            :class="[
              Number(item.amount ?? 0) === Number(amount ?? 0)
                ? 'bg-theme-primary text-text-4'
                : 'bg-bg-10 text-text-1'
            ]"
            @click="applyQuickAmount(item)"
          >
            <span class="font-bold">{{ formatQuickAmount(item.amount) }}</span>
          </button>
        </div>
        <button
          v-if="showExpandButton"
          type="button"
          class="flex h-[17px] items-center gap-[5px] text-[11px] leading-[13px] text-text-3"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? t('gameDetail.collapse') : t('gameDetail.expand') }}
          <ExpandUpDoubleIcon v-if="expanded" class="h-2 w-[9px]" />
          <ExpandDownDoubleIcon v-else class="h-2 w-[9px]" />
        </button>
      </div>
      <button
        class="mt-6 w-full h-10 flex items-center justify-center rounded-lg font-semibold text-text-4"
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
import type { FastAmountItem } from '@/api/interface/withdraw'
import gameRemoteImg from '@/components/common/gameRemoteImg.vue'
import ChevronRightSmallIcon from '@/static/svg/deposit/chevron-right-small.svg?component'
import ExpandDownDoubleIcon from '@/static/svg/deposit/expand-down-double.svg?component'
import ExpandUpDoubleIcon from '@/static/svg/deposit/expand-up-double.svg?component'
import AddPlusIcon from '@/static/svg/withdraw/add-plus.svg?component'
import { usePresetGrid } from '@/views/wallet/deposit/components/shared/usePresetGrid'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

import {
  isBankCardChannelType,
  type AccountCardOption,
  type PaymentMethodsOption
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
}
const props = defineProps<Props>()

const methodListRef = ref<HTMLDivElement | null>(null)
const methodItems = computed(() => props.methodsOptions ?? [])
const { expanded: methodsExpanded, canExpand: canExpandMethods } = usePresetGrid(
  methodListRef,
  methodItems,
  3,
  3
)
const presetsRef = ref<HTMLDivElement | null>(null)
const { expanded } = usePresetGrid(presetsRef)
const showExpandButton = computed(() => props.quickAmounts && props.quickAmounts.length > 6)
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

const selectMethod = (option: PaymentMethodsOption) => {
  emit('methodTabClick', option)
}

const formatQuickAmount = (value: FastAmountItem['amount']) => {
  const nextAmount = Number(value ?? 0)

  return Number.isFinite(nextAmount) && nextAmount > 0
    ? nextAmount.toLocaleString()
    : String(value ?? '')
}

const applyQuickAmount = (value: FastAmountItem) => {
  emit('applyQuickAmount', value)
}

const doWithdrawDeposit = () => {
  if (props.isWithdrawDisabled) {
    return
  }
  emit('beginSubmitWithdraw')
}
</script>
<style scoped lang="scss">
button.wallet-method-tile {
  border-style: solid;
  border-width: 1px;
  border-color: var(--color-opacity-10);
  background: none;
  color: var(--color-text-level-1);

  &.is-selected {
    border-color: var(--color-theme-level-1);
    background-color: var(--color-theme-level-3);
    font-weight: 700;
  }
}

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
