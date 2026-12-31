<template>
  <span class="relative inline-block whitespace-nowrap tabular-nums">
    <strong class="font-semibold">{{ displayAmount }}</strong>
    {{ currencyLabel }}
    <span
      v-if="floatingDelta"
      :key="floatingDelta.key"
      class="hash-bet-delta pointer-events-none absolute left-0 top-0 font-semibold text-secondary-7"
      aria-hidden="true"
      >+{{ formatNumber(floatingDelta.amount, floatingDelta.amount) }}</span
    >
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    amount: number
    currency: string
    /** 仅合并后的实时更新显示金额与增量动画。 */
    animate?: boolean
  }>(),
  { animate: false }
)

const displayedValue = ref(props.amount)
const floatingDelta = ref<{ amount: number; key: number } | null>(null)
let animationFrame: number | undefined
let deltaKey = 0

function fractionDigits(amount: number) {
  if (Number.isInteger(amount)) return 0
  const [, decimal = ''] = amount.toString().split('.')
  return Math.min(decimal.length, 8)
}

function formatNumber(amount: number, precisionSource: number) {
  return amount.toLocaleString('en-US', {
    maximumFractionDigits: fractionDigits(precisionSource)
  })
}

const displayAmount = computed(() => formatNumber(displayedValue.value, props.amount))
const currencyLabel = computed(() => {
  const currency = props.currency.trim().toUpperCase()
  return currency
})

function stopAnimation() {
  if (animationFrame !== undefined) cancelAnimationFrame(animationFrame)
  animationFrame = undefined
}

function animateTo(from: number, to: number) {
  stopAnimation()
  const duration = 360
  const startedAt = performance.now()
  const frame = (now: number) => {
    const progress = Math.min((now - startedAt) / duration, 1)
    // ease-out：末尾更柔和，数值不会突然停住。
    const eased = 1 - (1 - progress) ** 3
    displayedValue.value = from + (to - from) * eased
    if (progress < 1) animationFrame = requestAnimationFrame(frame)
    else animationFrame = undefined
  }
  animationFrame = requestAnimationFrame(frame)
}

watch(
  () => props.amount,
  (next, previous) => {
    if (next === previous) return
    const from = displayedValue.value
    if (props.animate && next > previous) {
      floatingDelta.value = { amount: next - previous, key: ++deltaKey }
    }
    if (props.animate) animateTo(from, next)
    else displayedValue.value = next
  }
)

onBeforeUnmount(stopAnimation)
</script>

<style>
.hash-bet-delta {
  animation: hash-bet-delta 700ms ease-out forwards;
}

@keyframes hash-bet-delta {
  from {
    transform: translateY(0);
    opacity: 1;
  }
  to {
    transform: translateY(-18px);
    opacity: 0;
  }
}
</style>
