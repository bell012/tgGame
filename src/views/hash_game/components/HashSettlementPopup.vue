<template>
  <!-- 结算提示覆盖在开奖区域，按结算队列逐条展示。 -->
  <Transition
    mode="out-in"
    enter-active-class="transition-opacity duration-[240ms]"
    enter-from-class="opacity-0"
    leave-active-class="transition-opacity duration-[240ms]"
    leave-to-class="opacity-0"
  >
    <section
      v-if="notice"
      :key="notice.id"
      class="left-0 right-0 z-[1002] w-full overflow-hidden text-center font-inter"
      :class="
        variant === 'pc'
          ? 'absolute top-0 mx-auto h-[160px] max-w-[920px] rounded-t-[12px]'
          : 'fixed top-[49px] h-[154px]'
      "
      role="status"
      aria-live="assertive"
    >
      <!-- 渐隐底框使用设计稿提供的原始遮罩。 -->
      <div
        class="absolute inset-0 backdrop-blur-[5px]"
        :class="variant === 'pc' ? 'h-[160px]' : ''"
        :style="{
          backgroundColor: 'color-mix(in srgb, var(--color-background-level-2) 65%, transparent)',
          maskImage: `url(${variant === 'pc' ? pcBackgroundMask : backgroundMask})`,
          maskSize: '100% 100%'
        }"
      />

      <!-- 左右礼花使用设计稿原始图片。 -->
      <img
        :src="confettiLeft"
        alt=""
        class="pointer-events-none absolute object-contain"
        :class="
          variant === 'pc'
            ? 'left-[93px] top-[9px] h-[78px] w-[147px] rotate-[13deg]'
            : 'left-[16px] top-[22px] h-[43px] w-[64px]'
        "
      />
      <img
        :src="confettiRight"
        alt=""
        class="pointer-events-none absolute object-contain"
        :class="
          variant === 'pc'
            ? 'right-[99px] top-[31px] h-[87px] w-[131px]'
            : 'right-[22px] top-[28px] h-[29px] w-[44px]'
        "
      />

      <!-- 当前币种的输赢金额。 -->
      <div
        class="relative flex items-baseline justify-center whitespace-nowrap font-semibold"
        :class="
          variant === 'pc'
            ? 'gap-[15px] pt-[26px] leading-normal'
            : 'gap-[5px] pt-[8px] leading-none'
        "
      >
        <span class="text-text-1" :class="variant === 'pc' ? 'text-[18px]' : 'text-[20px]'">{{
          t(
            notice.status === 'WIN'
              ? 'hashGame.win'
              : notice.status === 'LOSE'
                ? 'hashGame.lose'
                : notice.status === 'REFUND'
                  ? 'hashGame.betDetailStatus.refund'
                  : 'hashGame.betDetailStatus.error'
          )
        }}</span>
        <span
          :class="[
            notice.amount > 0 ? 'text-secondary-4' : 'text-secondary-2',
            variant === 'pc' ? 'text-[40px]' : 'text-[35px]'
          ]"
        >
          {{ notice.amount > 0 ? '+' : notice.amount < 0 ? '−' : '' }}{{ currencySymbol
          }}{{ formatAmount(Math.abs(displayedAmount)) }}
        </span>
      </div>

      <!-- 有开奖哈希时展示哈希和结果；  -->
      <p
        v-if="notice.drawHash || localizedResultLabel"
        class="relative whitespace-nowrap leading-normal text-text-2"
        :class="variant === 'pc' ? 'mt-[15px] text-[14px]' : 'mt-[8px] text-[13px]'"
      >
        {{ t('hashGame.settlementDrawHash') }}:
        <span class="text-[14px] text-text-1">{{ notice.drawHash || '—' }}</span>
        <span
          v-if="localizedResultLabel"
          class="text-[14px]"
          :class="notice.status === 'WIN' ? 'text-secondary-4' : 'text-secondary-2'"
        >
          ({{ localizedResultLabel }})</span
        >
      </p>

      <!-- 点击提示可提前显示队列中的下一条。 -->
      <button
        type="button"
        class="absolute inset-0 h-full w-full cursor-pointer"
        :aria-label="t('hashGame.settlementClose')"
        @click.stop="emit('dismiss')"
      />
    </section>
  </Transition>
</template>

<script setup lang="ts">
import backgroundMask from '@/static/img/hash_game/settlement/background-mask.svg'
import pcBackgroundMask from '@/static/img/hash_game/settlement/pc-background-mask.svg'
import confettiLeft from '@/static/img/hash_game/settlement/confetti-left.png'
import confettiRight from '@/static/img/hash_game/settlement/confetti-right.png'
import settlementSound from '@/static/mp3/hash/zhongjiang.mp3?url'
import { getCurrencySymbol } from '@/utils/locale'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { BET_OPTIONS, chatOptionCode } from '../betOptions'
import type { HashSettlementNotice } from '../chat/types'

const props = withDefaults(
  defineProps<{
    notice: HashSettlementNotice | null
    soundEnabled?: boolean
    variant?: 'h5' | 'pc'
  }>(),
  { variant: 'h5' }
)
const { t } = useI18n()
function localizedOption(value: unknown) {
  const option = typeof value === 'string' ? chatOptionCode(value) : undefined
  return option ? t(`hashGame.${BET_OPTIONS[option].key}`) : undefined
}
const localizedResultLabel = computed(() => {
  const result = props.notice?.result
  if (result) {
    const values = [
      result.digit ?? result.sum ?? result.lastTwo,
      result.oddEven,
      result.bigSmall,
      result.winner,
      typeof result.win === 'boolean' ? (result.win ? 'WIN' : 'LOSE') : undefined
    ]
      .filter(value => value !== undefined && value !== null)
      .map(value => localizedOption(value) ?? String(value))
    if (values.length) return values.join(' · ')
  }
  return (props.notice?.resultLabel ?? '').replace(
    /\b(?:BIG|SMALL|ODD|EVEN|WIN|LOSE|BANKER|PLAYER|TIE)\b|[大小单双赢输庄闲和]/giu,
    value => localizedOption(value) ?? value
  )
})
const playedRounds = new Set<string>()
const displayedAmount = ref(0)
let amountFrame = 0
let audio: HTMLAudioElement | undefined
watch(
  () => [props.notice, props.soundEnabled] as const,
  ([notice, enabled]) => {
    if (!enabled) audio?.pause()
    if (
      !notice ||
      !enabled ||
      !['WIN', 'LOSE'].includes(notice.status) ||
      playedRounds.has(`${notice.gameCode}:${notice.anchorBlockNum}`)
    )
      return
    playedRounds.add(`${notice.gameCode}:${notice.anchorBlockNum}`)
    audio ??= new Audio(settlementSound)
    audio.currentTime = 0
    void audio.play().catch(() => {})
  },
  { immediate: true }
)
const emit = defineEmits<{ dismiss: [] }>()
const currencySymbol = computed(() => getCurrencySymbol(props.notice?.currency))
let dismissTimer: ReturnType<typeof setTimeout> | undefined

/** 同组结算追加时从当前数值滚动到新的净利润。 */
watch(
  () => [props.notice?.id, props.notice?.amount] as const,
  ([id, amount], previous) => {
    if (amountFrame) cancelAnimationFrame(amountFrame)
    if (!id || amount === undefined) {
      displayedAmount.value = 0
      return
    }
    const from = id === previous?.[0] ? displayedAmount.value : 0
    displayedAmount.value = from
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      displayedAmount.value = amount
      return
    }
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1200)
      displayedAmount.value = from + (amount - from) * progress
      if (progress < 1) amountFrame = requestAnimationFrame(tick)
    }
    amountFrame = requestAnimationFrame(tick)
  },
  { immediate: true }
)

/** 与参考组件一致，结算利润显示两位小数。 */
function formatAmount(amount: number) {
  return amount.toFixed(2)
}

/** 当前提示显示 3.6 秒后关闭，继续展示队列中的下一条。 */
watch(
  () => [props.notice?.id, props.notice?.amount] as const,
  ([id]) => {
    if (dismissTimer) clearTimeout(dismissTimer)
    if (id) dismissTimer = setTimeout(() => emit('dismiss'), 3600)
  },
  { immediate: true }
)

/** 组件卸载时清除自动关闭计时器。 */
onBeforeUnmount(() => {
  audio?.pause()
  if (amountFrame) cancelAnimationFrame(amountFrame)
  if (dismissTimer) clearTimeout(dismissTimer)
})
</script>
