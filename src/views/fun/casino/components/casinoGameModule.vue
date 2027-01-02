<template>
  <SkeletonTransition>
    <div
      :key="props.loading ? 'loading' : 'content'"
      :data-skeleton="props.loading ? '' : undefined"
      class="modules mb-2.5 sm:mb-4"
    >
      <template v-if="props.loading">
        <div class="mt-2 flex h-8 items-center font-inter sm:mt-6">
          <SkeletonBlock effect="pulse" class="h-5 w-24 rounded bg-bg-2 sm:h-6 sm:w-32" />
          <SkeletonBlock effect="pulse" class="ml-auto h-8 w-16 rounded-lg bg-bg-2 sm:w-20" />
          <div class="ml-2 hidden gap-x-1 sm:flex">
            <SkeletonBlock effect="pulse" class="h-8 w-8 rounded-lg bg-bg-2" />
            <SkeletonBlock effect="pulse" class="h-8 w-8 rounded-lg bg-bg-2" />
          </div>
        </div>
        <div
          class="grid grid-flow-col overflow-hidden pt-3"
          :class="mobileLobbyProviders ? providerRailClasses : [gameRailGap, desktopGameColumns]"
        >
          <SkeletonBlock
            effect="pulse"
            v-for="cardIndex in mobileLobbyProviders
              ? Math.min(props.module?.brandItems?.length ?? 0, 10)
              : skeletonCardCount"
            :key="cardIndex"
            class="rounded-lg bg-bg-2"
            :class="isCasinoProviderModule ? 'aspect-square' : 'aspect-[330/438]'"
          />
        </div>
      </template>

      <template v-else-if="props.module">
        <div class="mt-2 flex h-8 items-center font-inter sm:mt-6">
          <h2
            class="flex h-8 items-center font-bold leading-none text-text-1"
            :class="
              props.module.sysGameTypeCode === 'providers' ? 'text-base sm:text-xl' : titleClass
            "
          >
            {{ props.module.sysGameTypeName }}
          </h2>
          <button
            type="button"
            class="button inactive ml-auto flex h-8 shrink-0 items-center justify-center gap-0.5 rounded-lg bg-bg-2 px-2 font-bold leading-none text-text-1 whitespace-nowrap max-sm:min-w-[52px] max-sm:px-3"
            :class="props.module.sysGameTypeCode === 'providers' ? 'text-xs sm:text-sm' : allClass"
            @click="handleViewAll(props.module)"
          >
            {{ t('casino.all') }}
            <div class="hidden size-4 shrink-0 rotate-180 text-text-1 sm:block">
              <component :is="casinoIcons.chevron_left" class="size-4 fill-current" />
            </div>
          </button>
          <div class="ml-2 hidden shrink-0 gap-x-1 sm:flex">
            <button
              type="button"
              class="button inactive flex size-8 shrink-0 items-center justify-center rounded-lg p-0"
              :class="canScrollLeft ? 'bg-bg-2' : 'bg-bg-2'"
              :disabled="!canScrollLeft"
              @click="scrollLeft"
            >
              <div class="icon size-4" :class="canScrollLeft ? 'text-text-1' : 'text-icon-3'">
                <component :is="casinoIcons.chevron_left" class="size-4 fill-current" />
              </div>
            </button>
            <button
              type="button"
              class="button inactive flex size-8 shrink-0 items-center justify-center rounded-lg p-0"
              :class="canScrollRight ? 'bg-bg-2' : 'bg-bg-2'"
              :disabled="!canScrollRight"
              @click="scrollRight"
            >
              <div
                class="icon size-4 rotate-180"
                :class="canScrollRight ? 'text-text-1' : 'text-icon-3'"
              >
                <component :is="casinoIcons.chevron_left" class="size-4 fill-current" />
              </div>
            </button>
          </div>
        </div>
        <div class="relative z-[2] w-full">
          <div
            v-if="
              props.module.sysGameTypeCode === 'providers' &&
              props.module.brandItems &&
              props.module.brandItems.length > 0
            "
            ref="scrollRef"
            class="relative grid snap-x snap-mandatory grid-flow-col overflow-x-scroll overflow-y-hidden scroll-smooth pt-2.5 sm:pt-3 hide-scroll"
            :class="
              mobileLobbyProviders
                ? providerRailClasses
                : isCasinoProviderModule
                  ? ['gap-2', railClass]
                  : '-mx-[14px] auto-cols-[31.2%] gap-2 px-[14px] [scroll-padding-inline:14px] sm:mx-0 sm:auto-cols-[11.82%] sm:px-0 sm:[scroll-padding-inline:0]'
            "
          >
            <div
              v-for="(brand, i) in getDisplayBrandList(props.module.brandItems)"
              :key="brand.rowId ?? i"
              class="flex shrink-0 snap-start items-center justify-center rounded-lg bg-bg-2"
              :class="isCasinoProviderModule ? 'aspect-square' : 'h-16'"
              @click="handleBrandClick(brand)"
            >
              <div
                :class="
                  mobileLobbyProviders
                    ? 'h-6 w-[35px]'
                    : isCasinoProviderModule
                      ? 'size-[62.5%]'
                      : 'h-6 w-4/5 sm:h-11'
                "
              >
                <gameRemoteImg
                  :img="getBrandImg(brand)"
                  :alt="brand.brandName"
                  :class="{
                    '!rounded-none': mobileLobbyProviders,
                    'sm:!rounded-lg sm:!bg-transparent sm:[&>img.object-contain]:size-full':
                      isCasinoProviderModule
                  }"
                />
              </div>
            </div>
          </div>
          <div
            v-else-if="props.module.items && props.module.items.length > 0"
            ref="scrollRef"
            class="relative -mx-[14px] grid snap-x snap-mandatory grid-flow-col overflow-x-scroll overflow-y-hidden scroll-smooth px-[14px] pt-2.5 hide-scroll [scroll-padding-inline:14px] sm:mx-0 sm:px-0 sm:[scroll-padding-inline:0]"
            :class="[
              gameRailGap,
              desktopGameColumns,
              { 'sm:!-mr-4 sm:!pr-4': isMobile && props.viewAllMode === 'casino' }
            ]"
          >
            <div
              v-for="(game, i) in getDisplayList(props.module.items)"
              :key="resolveModuleGame(game).rowId ?? i"
              class="aspect-[330/438] snap-start"
            >
              <CasinoGameCard
                responsive-pc
                :game="resolveModuleGame(game)"
                :show-favorite-badge="resolveFavoriteBadge(game)"
                @click="handleClick(resolveModuleGame(game), $event)"
              />
            </div>
          </div>
        </div>
      </template>
    </div>
  </SkeletonTransition>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { computed, inject, nextTick, onUnmounted, ref, watch, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePcGameCardLayout } from '@/composables/usePcGameCardLayout'
import { openGameFromCard } from '@/utils/gameCardTransition'
import { navigateTo, navigateToName } from '@/utils/router'
import { casinoIcons } from '@/static/svg/casino'
import type { CasinoLobbyButtonItem } from '@/composables/useCasinoTabButtons'
import type { GameBrandItem, GameDataItem } from '@/api/interface/game'
import type { HomeCollectionDisplayItem } from '@/stores/game'
import gameRemoteImg from '@/components/common/gameRemoteImg.vue'
import { getGameListTabSlug } from '../casinoPageConfig'
import CasinoGameCard from '@/components/common/CasinoGameCard.vue'
import { resolveGameImageUrl } from '@/utils/image'

const props = withDefaults(
  defineProps<{
    module?: CasinoLobbyButtonItem
    loading?: boolean
    viewAllMode?: 'casino' | 'home'
    /** 收藏横滑等：卡片左上角收藏图标 */
    showFavoriteCardBadge?: boolean
  }>(),
  {
    viewAllMode: 'casino',
    showFavoriteCardBadge: false
  }
)

const { t } = useI18n()
const isMobile = useIsMobile()
const { railClass, casinoGameRailClass, titleClass, allClass } = usePcGameCardLayout()
const providerRailClasses = '-mr-3.5 auto-cols-[47.3333px] gap-[5px] pr-3.5 sm:-mr-4 sm:pr-4'
const mobileLobbyProviders = computed(
  () =>
    isMobile.value &&
    props.viewAllMode === 'casino' &&
    props.module?.sysGameTypeCode === 'providers'
)
const isCasinoProviderModule = computed(
  () => props.viewAllMode === 'casino' && props.module?.sysGameTypeCode === 'providers'
)
const isCasinoGameModule = computed(
  () => props.viewAllMode === 'casino' && !isCasinoProviderModule.value
)
const gameRailGap = computed(() => (isCasinoGameModule.value ? 'gap-2.5' : 'gap-2'))
const desktopGameColumns = computed(() => {
  if (isMobile.value) {
    return isCasinoGameModule.value
      ? 'auto-cols-[calc((100%-1.25rem)/3)]'
      : 'auto-cols-[31.2%] sm:auto-cols-[11.82%]'
  }
  return isCasinoGameModule.value ? casinoGameRailClass.value : railClass.value
})
const skeletonCardCount = computed(() => (isMobile.value ? 4 : 8))
const closeDesktopModalFlag = inject<Ref<boolean> | null>('search-close-desktop-modal', null)
const scrollRef = ref<HTMLElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
const SCROLL_EDGE_EPS_PX = 2

const closeDesktopModal = () => {
  if (closeDesktopModalFlag) {
    closeDesktopModalFlag.value = true
  }
}

const updateScrollState = () => {
  const el = scrollRef.value
  if (!el) return
  const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth)
  const sl = el.scrollLeft
  const eps = SCROLL_EDGE_EPS_PX
  canScrollLeft.value = sl > eps
  canScrollRight.value = maxScrollLeft > eps && maxScrollLeft - sl > eps
}

const scrollLeft = () => {
  const el = scrollRef.value
  if (!el) return
  const eps = SCROLL_EDGE_EPS_PX
  const sl = el.scrollLeft
  if (sl <= eps) return
  const target = sl - el.clientWidth
  el.scrollTo({ left: Math.max(target, 0), behavior: 'smooth' })
}

const scrollRight = () => {
  const el = scrollRef.value
  if (!el) return
  const eps = SCROLL_EDGE_EPS_PX
  const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth)
  const sl = el.scrollLeft
  if (maxScrollLeft <= eps || maxScrollLeft - sl <= eps) return
  const target = sl + el.clientWidth
  el.scrollTo({ left: Math.min(target, maxScrollLeft), behavior: 'smooth' })
}

type ModuleGameItem = GameDataItem | HomeCollectionDisplayItem

const isHomeCollectionItem = (item: ModuleGameItem): item is HomeCollectionDisplayItem => {
  return typeof item === 'object' && item !== null && 'source' in item && 'game' in item
}

const resolveModuleGame = (item: ModuleGameItem): GameDataItem => {
  return isHomeCollectionItem(item) ? item.game : item
}

const resolveFavoriteBadge = (item: ModuleGameItem): boolean => {
  if (!props.showFavoriteCardBadge) {
    return false
  }

  if (isHomeCollectionItem(item)) {
    return item.source === 'favorite'
  }

  return true
}

const getDisplayList = (list: ModuleGameItem[]) => {
  return list.slice(0, 10)
}

const getDisplayBrandList = (list: GameBrandItem[]) => {
  return list.slice(0, 10)
}

const getBrandImg = (item: GameBrandItem) => {
  const imagePath = item.banner || item.icon || item.icon2
  const src = resolveGameImageUrl(imagePath)
  return {
    maintain: false,
    src,
    fit: 'contain' as const
  }
}

const handleClick = (game: GameDataItem, event: MouseEvent) => {
  if (!game.rowId) return
  closeDesktopModal()
  void openGameFromCard(game, event)
}

const handleBrandClick = (brand: GameBrandItem) => {
  const brandCode = String(brand.brandCode || '').trim()
  if (!brandCode) return
  closeDesktopModal()
  navigateToName('brandGameList', {
    params: { brandCode },
    query: {
      brandName: brand.brandName?.trim() || undefined
    }
  })
}

const handleViewAll = (item: CasinoLobbyButtonItem) => {
  const sysGameTypeCode = String(item.sysGameTypeCode ?? '').trim()
  if (!sysGameTypeCode) return

  if (props.viewAllMode === 'home' && sysGameTypeCode === 'favorites') {
    navigateTo('/favorites-games')
    return
  }

  const tabSlug = getGameListTabSlug(sysGameTypeCode)
  if (!tabSlug) return
  if (props.viewAllMode !== 'home') {
    closeDesktopModal()
  }
  navigateTo(`/gamelist/${tabSlug}`)
}

const onScroll = () => updateScrollState()
let resizeObserver: ResizeObserver | undefined
let resizeFrame = 0

const updateRailLayout = () => {
  cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(() => {
    const el = scrollRef.value
    if (!el) return
    if (
      !isMobile.value &&
      (props.viewAllMode === 'casino' || props.module?.sysGameTypeCode !== 'providers')
    ) {
      const first = el.firstElementChild
      if (first instanceof HTMLElement) {
        const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0
        const step = first.getBoundingClientRect().width + gap
        const max = Math.max(0, el.scrollWidth - el.clientWidth)
        if (step > 0) {
          el.scrollTo({
            left: Math.min(max, Math.round(el.scrollLeft / step) * step),
            behavior: 'instant'
          })
        }
      }
    }
    updateScrollState()
  })
}

watch(
  () =>
    [
      props.loading,
      props.module?.sysGameTypeCode,
      props.module?.items?.length,
      props.module?.brandItems?.length
    ] as const,
  () => {
    nextTick(() => {
      updateScrollState()
      requestAnimationFrame(() => updateScrollState())
    })
  }
)

watch(
  scrollRef,
  (element, previous) => {
    previous?.removeEventListener('scroll', onScroll)
    resizeObserver?.disconnect()
    if (!element) return
    element.addEventListener('scroll', onScroll, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateRailLayout)
      resizeObserver.observe(element)
      if (element.firstElementChild) resizeObserver.observe(element.firstElementChild)
    }
    updateRailLayout()
  },
  { flush: 'post' }
)

watch(railClass, () => void nextTick(updateRailLayout))

onUnmounted(() => {
  cancelAnimationFrame(resizeFrame)
  scrollRef.value?.removeEventListener('scroll', onScroll)
  resizeObserver?.disconnect()
})
</script>
