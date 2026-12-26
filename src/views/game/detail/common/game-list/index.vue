<template>
  <div class="gameList">
    <div class="game-list-header mt-[14px] flex h-[24px] items-center md:h-[30px] sm:mt-6">
      <h2 class="flex items-center text-[14px] font-extrabold text-primary leading-none">
        {{ props.title }}
      </h2>
      <button
        type="button"
        class="game-list-all-btn button ml-auto box-border flex h-[24px] min-h-[24px] max-h-[24px] items-center justify-center gap-0.5 rounded-[6px] bg-bg-3 px-[6px] text-[12px] font-extrabold leading-none md:h-[30px] md:min-h-[30px] md:max-h-[30px]"
        @click="handleAllClick"
      >
        {{ $t('home.All') }}
        <div class="hidden sm:block size-4 rotate-180">
          <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" class="size-4">
            <path
              fill="currentColor"
              d="M20.9717 9.59292L15.2482 15.3155L20.9717 21.0389L18.5143 23.4972L10.3325 15.3164L18.5143 7.1355L20.9717 9.59292Z"
            />
          </svg>
        </div>
      </button>
      <div v-if="!isMobile" class="ml-2 flex gap-x-1">
        <button
          @click="scrollPrev"
          :disabled="prevDisabled"
          :class="['game-list-scroll-btn', { 'is-disabled': prevDisabled }]"
          type="button"
        >
          <div class="icon size-4">
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <path
                fill="currentColor"
                d="M20.9717 9.59292L15.2482 15.3155L20.9717 21.0389L18.5143 23.4972L10.3325 15.3164L18.5143 7.1355L20.9717 9.59292Z"
              ></path>
            </svg>
          </div>
        </button>
        <button
          @click="scrollNext"
          :disabled="nextDisabled"
          :class="['game-list-scroll-btn', { 'is-disabled': nextDisabled }]"
          type="button"
        >
          <div class="icon size-4 rotate-180">
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <path
                fill="currentColor"
                d="M20.9717 9.59292L15.2482 15.3155L20.9717 21.0389L18.5143 23.4972L10.3325 15.3164L18.5143 7.1355L20.9717 9.59292Z"
              ></path>
            </svg>
          </div>
        </button>
      </div>
    </div>
    <div
      class="game-list-grid grid snap-x relative snap-mandatory grid-flow-col overflow-x-scroll overflow-y-hidden scroll-smooth hide-scroll gap-2 pt-[14px]"
      :class="isMobile ? 'grid-col-3 -mx-3 px-3 scroll-px-3 md:gap-[10px]' : ['mx-0', railClass]"
      ref="listWrap"
      style="--grid-gap: 0.5rem; --aspect-ratio: 0.75"
    >
      <div
        v-for="(value, index) in normalizedList"
        :key="`${value.rowId ?? 'game'}-${index}`"
        class="game-list-card aspect-[330/438] snap-start rounded-lg transition-transform duration-200 ease-out transform-gpu sm:hover:-translate-y-2 active:translate-y-0 inactive"
        :class="{ 'min-w-0': !isMobile }"
      >
        <CasinoGameCard
          :responsive-pc="!isMobile"
          fade-caption-on-hover
          class="size-full sm:hover:after:absolute sm:hover:after:inset-x-0 sm:hover:after:top-full sm:hover:after:h-2"
          :game="value"
          :hover-lift="false"
          @click="handleGameClick(value, $event)"
        />
      </div>
      <button
        type="button"
        class="game-list-card relative flex aspect-[330/438] snap-start flex-col items-center justify-center rounded-lg transition-transform duration-200 ease-out sm:hover:-translate-y-2 active:translate-y-0 inactive"
        @click="handleAllClick"
      >
        <SmartImage :src="viewAllLightIcon" alt="view all" class="dark:!hidden w-full h-full" />
        <SmartImage
          :src="viewAllDarkIcon"
          alt="view all"
          class="!hidden dark:!block w-full h-full"
        />
        <span
          class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-bold text-common-100 sm:text-base whitespace-nowrap"
        >
          {{ t('casino.view_all') }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import SmartImage from '@/components/common/SmartImage.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePcGameCardLayout } from '@/composables/usePcGameCardLayout'
import { openGameFromCard } from '@/utils/gameCardTransition'
import viewAllDarkIcon from '@/static/img/casino/all_view_dark.png'
import viewAllLightIcon from '@/static/img/casino/all_view_light.png'
import CasinoGameCard from '@/components/common/CasinoGameCard.vue'
import type { GameDataItem } from '@/api/interface/game'

interface RawGameItem {
  rowId?: string | number
  itemName?: string
  platformName?: string
  initScoreNum?: number | string
  initScoreStar?: number | string
  icon2?: string
  conUrl?: string
  icon1?: string
  icon3?: string
  [key: string]: unknown
}

interface Props {
  title: string
  list: RawGameItem[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'all-click': []
}>()
const { t } = useI18n()
const listWrap = ref<HTMLElement | null>(null)
const isMobile = useIsMobile()
const { railClass } = usePcGameCardLayout()
let resizeObserver: ResizeObserver | undefined

const prevDisabled = ref(true)
const nextDisabled = ref(false)

const normalizedList = computed<GameDataItem[]>(() => {
  return (Array.isArray(props.list) ? props.list : []).map(item => {
    return {
      ...(item as Record<string, unknown>),
      itemName: String(item.itemName ?? item.platformName ?? '').trim(),
      icon2: String(item.icon2 ?? item.conUrl ?? '').trim(),
      conUrl: String(item.conUrl ?? '').trim()
    } as GameDataItem
  })
})

const updateButtons = () => {
  const el = listWrap.value
  if (!el) return
  const left = el.scrollLeft
  const max = el.scrollWidth - el.clientWidth
  prevDisabled.value = left <= 1
  nextDisabled.value = left >= Math.max(0, max - 1)
}

onMounted(async () => {
  await nextTick()
  updateButtons()
  const el = listWrap.value
  if (el) {
    el.addEventListener('scroll', updateButtons, { passive: true })
    window.addEventListener('resize', updateButtons)
    resizeObserver = new ResizeObserver(() => {
      if (!isMobile.value) updateButtons()
    })
    resizeObserver.observe(el)
  }
})

watch(
  () => normalizedList.value.length,
  async () => {
    await nextTick()
    updateButtons()
  }
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  const el = listWrap.value
  if (el) el.removeEventListener('scroll', updateButtons)
  window.removeEventListener('resize', updateButtons)
})

const getScrollUnit = (el: HTMLElement) => {
  return Math.round(el.clientWidth)
}

const scrollNext = () => {
  const el = listWrap.value
  if (!el || nextDisabled.value) return
  const unit = getScrollUnit(el)
  el.scrollBy({ left: unit, behavior: 'smooth' })
  // 延迟更新以配合平滑滚动
  setTimeout(updateButtons, 350)
}

const scrollPrev = () => {
  const el = listWrap.value
  if (!el || prevDisabled.value) return
  const unit = getScrollUnit(el)
  el.scrollBy({ left: -unit, behavior: 'smooth' })
  setTimeout(updateButtons, 350)
}

const handleAllClick = () => {
  emit('all-click')
}

const handleGameClick = (item: GameDataItem, event: MouseEvent) => {
  const rowId = String(item.rowId ?? '').trim()
  if (!rowId) {
    return
  }

  void openGameFromCard({ rowId, platformCode: item.platformCode }, event)
}
</script>

<style scoped lang="scss">
.gameList {
  .button-icon {
    display: flex;
    width: 32px;
    height: 32px;
    justify-content: center;
    align-items: center;
    border-radius: 8px;
  }
}

@media (min-width: 768px) {
  .game-list-all-btn {
    border: none;
    font-weight: 700;
    background: var(--color-background-level-3);
    color: var(--color-text-level-1);
  }

  .game-list-scroll-btn {
    display: flex;
    width: 30px;
    height: 30px;
    min-width: 30px;
    min-height: 30px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    border-radius: 8px;
    background: var(--color-background-level-3);
    color: var(--color-text-level-1);
    cursor: pointer;
    opacity: 1;

    &.is-disabled,
    &:disabled {
      background: var(--color-background-level-4);
      color: var(--color-text-level-3);
      cursor: not-allowed;
      opacity: 1;
    }
  }
}

.grid-col-3 {
  --grid-column: 4;
  grid-auto-flow: column;
  grid-auto-columns: calc((100% - (var(--grid-column) - 1) * var(--grid-gap)) / var(--grid-column));
  gap: var(--grid-gap);
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x pan-y;
}

@media (min-width: 1280px) {
  .grid-col-3 {
    --grid-column: 8;
  }
}
@media (min-width: 1024px) and (max-width: 1279px) {
  .grid-col-3 {
    --grid-column: 7;
  }
}
@media (min-width: 768px) and (max-width: 1023px) {
  .grid-col-3 {
    --grid-column: 5;
  }
}
@media (max-width: 767px) {
  .grid-col-3 {
    --grid-column: 3.15;
  }
}

@media (max-width: 639px) {
  /* 关闭平滑滚动（手机滑动使用原生体验） */
  .grid-col-3 {
    scroll-behavior: auto !important;
    -webkit-overflow-scrolling: touch;
  }
}

.button[disabled] {
  pointer-events: none;
  opacity: 0.6;
}
</style>
