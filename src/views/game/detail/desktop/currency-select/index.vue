<template>
  <!-- 顶部搜索 -->
  <div class="currency-select-trigger relative rounded-lg">
    <div
      class="text-[13px] h-[40px] flex items-center justify-between p-[8px] gap-[8px]"
      :class="disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
      :aria-disabled="disabled"
      @click="!disabled && (visible = true)"
    >
      <div class="flex flex-1 gap-[10px] min-w-0">
        <div v-if="selectedData" class="flex gap-[8px] items-center min-w-0">
          <SmartImage alt="" :src="selectedData.icon" class="size-[24px] shrink-0 object-contain" />
          <div class="text-[13px] font-bold leading-[20px] shrink-0">{{ selectedData.label }}</div>
          <div class="balance-text min-w-0 text-[13px] font-extrabold">
            <span class="balance-bracket">(</span>
            <span class="min-w-0 truncate" :title="selectedBalanceText">{{
              selectedBalanceText
            }}</span>
            <span class="balance-bracket">)</span>
          </div>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-[8px]">
        <div class="trigger-arrow-bg">
          <ArrowDownIcon class="trigger-arrow-icon" />
        </div>
      </div>
    </div>
    <!-- 搜索类型弹窗 -->
    <Teleport to="body" v-if="isMobile">
      <popup v-model:visible="visible" :disabled="disabled" :change-currency="changeCurrency" />
    </Teleport>
    <popup
      v-else
      class="desktop-popup"
      v-model:visible="visible"
      desktop
      :disabled="disabled"
      :change-currency="changeCurrency"
    />
  </div>
</template>

<script setup lang="ts">
import ArrowDownIcon from '@/static/svg/arrow_down.svg?component'
import { computed, provide, ref } from 'vue'
import Popup from './popup.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import SmartImage from '@/components/common/SmartImage.vue'
import type { CurrencyOptionItem } from '@/components/common/currency-selector/currency-select-options'

const isMobile = useIsMobile()
defineProps<{ disabled?: boolean; changeCurrency?: (value: string) => Promise<boolean> }>()
const visible = ref(false)
const {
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
provide('currency-select-selected-id', selectedId)

const selectedData = computed(() => {
  return currentCurrencyOption.value ?? selectOptions.value[0]
})

const selectedBalanceText = computed(() => {
  return currentBalanceAmountText.value
})

const handleSelect = (item: CurrencyOptionItem) => {
  setDisplayCurrency(item.value)
}

provide('currency-select-on-select', handleSelect)
</script>

<style scoped lang="scss">
.desktop-popup {
  top: calc(100% + 10px);
  position: absolute;
  left: 0;
  width: 100%;
}

.currency-select-trigger {
  border: none;
  background: var(--color-background-level-3);
  box-shadow: none;
}

.trigger-arrow-bg {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-opacity-10);
}

.trigger-arrow-icon {
  width: 16px;
  height: 16px;
  fill: none;
}

.balance-text {
  height: 20px;
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.balance-bracket {
  line-height: 1;
  position: relative;
  top: -0.5px;
}
</style>
