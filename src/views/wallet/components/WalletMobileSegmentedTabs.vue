<template>
  <div :class="['flex h-[39px] rounded-[8px] bg-bg-4', wrapperClass]">
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      class="tab-button-new relative flex-1 transition-all duration-200"
      :class="getWalletMobileSegmentedTabClass(modelValue === tab.value)"
      @click.stop="emit('update:modelValue', tab.value)"
    >
      <span>{{ tab.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { getWalletMobileSegmentedTabClass } from '../shared'

export type WalletMobileSegmentedTab = {
  value: string
  label: string
}

defineProps<{
  modelValue: string
  tabs: WalletMobileSegmentedTab[]
  wrapperClass?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>
