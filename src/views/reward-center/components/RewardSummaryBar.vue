<template>
  <div
    class="py-4"
    :class="[
      props.compact ? 'px-3.5 py-3.5' : 'rounded-2xl bg-bg-2 px-5',
      { 'sm:max-lg:[container:reward-summary/inline-size]': props.showClaim && !props.compact }
    ]"
  >
    <div
      class="flex items-center justify-between gap-3 [@container_reward-summary_(width<440px)]:flex-col [@container_reward-summary_(width<440px)]:items-stretch"
    >
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <SummaryIcon
          v-if="!props.compact"
          class="h-5 w-5 shrink-0 text-text-1"
          aria-hidden="true"
        />

        <p
          class="min-w-0 text-sm font-[700] text-text-1 max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:gap-x-4 max-lg:[overflow-wrap:anywhere]"
        >
          <span>{{ props.label }}</span>
          <span class="text-xl font-[700] max-lg:leading-6 lg:ml-1">{{ props.amountText }}</span>
        </p>
      </div>

      <button
        v-if="props.showClaim"
        type="button"
        class="flex h-10 shrink-0 items-center justify-center rounded-lg bg-theme-primary px-5 text-sm font-[700] text-text-4 disabled:opacity-40"
        :class="props.compact ? 'min-w-[88px]' : 'min-w-[200px]'"
        :disabled="props.claimDisabled || props.claimLoading"
        @click="$emit('claim')"
      >
        {{ props.claimLabel }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import SummaryIcon from '@/static/svg/reward-center/summary-icon.svg?component'

const props = withDefaults(
  defineProps<{
    label: string
    amountText: string
    claimLabel?: string
    claimDisabled?: boolean
    claimLoading?: boolean
    showClaim?: boolean
    compact?: boolean
  }>(),
  {
    claimLabel: '',
    claimDisabled: false,
    claimLoading: false,
    showClaim: true,
    compact: false
  }
)

defineEmits<{
  claim: []
}>()
</script>
