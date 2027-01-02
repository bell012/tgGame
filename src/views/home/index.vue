<template>
  <div class="sm:contents">
    <div class="home mx-auto max-w-[1248px] bg-bg-1 py-2 sm:py-4">
      <div style="height: 55px" class="mb-2.5 sm:hidden" data-pull-bounce-anchor="primary"></div>

      <SkeletonTransition>
        <HomeCarouselImg
          v-if="isSlideshowLoading || querySlideshowList.length"
          :data-skeleton="isSlideshowLoading ? '' : undefined"
          :list="querySlideshowList"
          :loading="isSlideshowLoading"
          class="mb-2.5"
        />
      </SkeletonTransition>
      <div class="px-3.5 pb-2.5 sm:pb-0">
        <!--Favorites Games -->
        <SkeletonTransition>
          <div
            v-if="isLogin && (isHomeCollectionsLoading || favoriteHomeGames.length)"
            :data-skeleton="isHomeCollectionsLoading ? '' : undefined"
          >
            <GameList
              :title="t('home.favorites_games')"
              sysGameTypeCode="favorites"
              :list="favoriteHomeGames"
              :loading="isHomeCollectionsLoading"
            />
          </div>
        </SkeletonTransition>
        <RecentBigWins />

        <div class="mt-2 grid gap-2.5 sm:mt-4 lg:gap-4">
          <div class="grid grid-cols-2 gap-2.5 lg:gap-4">
            <button
              v-for="card in featureCards"
              :key="card.path"
              class="relative aspect-[507/333] min-w-0 overflow-hidden text-white [container-type:inline-size] sm:aspect-[660/220]"
              type="button"
              @click="navigateToCasinoCategory(card.path)"
            >
              <picture class="pointer-events-none absolute inset-0">
                <source media="(min-width: 640px)" :srcset="card.pcImage" />
                <img
                  :src="card.h5Image"
                  alt=""
                  class="block size-full object-contain"
                  draggable="false"
                />
              </picture>
              <div
                class="absolute left-[6%] top-[10%] flex flex-col sm:inset-y-0 sm:left-0 sm:w-2/3 sm:items-center sm:justify-center lg:w-[58%]"
              >
                <div class="flex items-center gap-[2.6cqw] sm:gap-[1.3cqw]">
                  <img
                    :src="card.icon"
                    alt=""
                    class="size-[10.5cqw] sm:size-[4.8cqw] lg:size-[5.32cqw]"
                  />
                  <h2 class="text-[7.2cqw] font-bold leading-none sm:text-[5cqw] lg:text-[4.3cqw]">
                    {{ card.name }}
                  </h2>
                </div>
                <p
                  class="mt-[2.1cqw] hidden whitespace-nowrap text-[3.25cqw] leading-tight sm:block lg:text-[2.45cqw]"
                >
                  {{ card.description }}
                </p>
              </div>
            </button>
          </div>

          <div class="grid grid-cols-5 gap-2 sm:gap-2.5 lg:gap-3">
            <button
              v-for="card in categoryCards"
              :key="card.path"
              class="relative aspect-[189/246] min-w-0 overflow-hidden text-white [container-type:inline-size] sm:aspect-[178/134] sm:max-lg:rounded-[10px] lg:aspect-[258/146]"
              type="button"
              @click="navigateToCasinoCategory(card.path)"
            >
              <picture class="pointer-events-none absolute inset-0">
                <source media="(min-width: 1024px)" :srcset="card.pcImage" />
                <source media="(min-width: 640px)" :srcset="card.ipadImage" />
                <img
                  :src="card.h5Image"
                  alt=""
                  class="block size-full object-contain"
                  draggable="false"
                />
              </picture>
              <div
                class="absolute inset-x-0 bottom-[11%] flex flex-col items-center sm:bottom-[12%] lg:inset-y-0 lg:right-auto lg:w-[48%] lg:justify-center lg:gap-[3.2cqw]"
              >
                <img :src="card.icon" alt="" class="hidden lg:block lg:size-[17.92cqw]" />
                <h2
                  class="whitespace-nowrap text-[16cqw] font-bold leading-none sm:text-[11.1cqw] lg:text-[6.55cqw]"
                >
                  <span class="lg:hidden">{{ card.compactName ?? card.name }}</span>
                  <span class="hidden lg:inline">{{ card.name }}</span>
                </h2>
              </div>
            </button>
          </div>
        </div>

        <div>
          <SkeletonTransition>
            <SkeletonBlock v-if="isGameDataLoading">
              <GameList
                v-for="index in homeGameSkeletonCount"
                :key="`game-skeleton-${index}`"
                loading
              />
            </SkeletonBlock>
            <div v-else>
              <GameList
                v-if="firstGameSection"
                :title="firstGameSection.sysGameTypeName"
                :sysGameTypeCode="firstGameSection.sysGameTypeCode"
                :list="firstGameSection.list"
                :brand-items="firstGameSection.brandItems"
              />
              <LazySection
                v-for="value in deferredGameSections"
                :key="value.sysGameTypeCode || value.sysGameTypeName"
              >
                <template #placeholder>
                  <GameList loading />
                </template>
                <GameList
                  :title="value.sysGameTypeName"
                  :sysGameTypeCode="value.sysGameTypeCode"
                  :list="value.list"
                  :brand-items="value.brandItems"
                />
              </LazySection>
            </div>
          </SkeletonTransition>
          <LazySection>
            <template #placeholder>
              <div class="mt-2">
                <div class="mt-2 flex h-8 items-center sm:mt-6">
                  <SkeletonBlock effect="pulse" class="h-5 w-24 rounded bg-bg-2"></SkeletonBlock>
                  <SkeletonBlock
                    effect="pulse"
                    class="ml-auto h-8 w-14 rounded-lg bg-bg-2"
                  ></SkeletonBlock>
                </div>
                <div class="mt-3 grid grid-flow-col gap-2 overflow-hidden">
                  <SkeletonBlock
                    effect="pulse"
                    v-for="index in 3"
                    :key="`event-skeleton-${index}`"
                    class="h-[174px] rounded-xl bg-bg-2 sm:h-[200px]"
                  ></SkeletonBlock>
                </div>
              </div>
            </template>
            <SkeletonTransition>
              <Suspense>
                <template #default>
                  <div><AsyncEventList /></div>
                </template>
                <template #fallback>
                  <div data-skeleton class="mt-2">
                    <div class="mt-2 flex h-8 items-center sm:mt-6">
                      <SkeletonBlock
                        effect="pulse"
                        class="h-5 w-24 rounded bg-bg-2"
                      ></SkeletonBlock>
                      <SkeletonBlock
                        effect="pulse"
                        class="ml-auto h-8 w-14 rounded-lg bg-bg-2"
                      ></SkeletonBlock>
                    </div>
                    <div class="mt-3 grid grid-flow-col gap-2 overflow-hidden">
                      <SkeletonBlock
                        effect="pulse"
                        v-for="index in 3"
                        :key="`event-fallback-${index}`"
                        class="h-[174px] rounded-xl bg-bg-2 sm:h-[200px]"
                      ></SkeletonBlock>
                    </div>
                  </div>
                </template>
              </Suspense>
            </SkeletonTransition>
          </LazySection>
        </div>

        <div class="mt-4 rounded-xl bg-[var(--color-background-level-2)] sm:mt-7">
          <div class="w-full items-center justify-between px-[22px] pb-4 pt-3 lg:!hidden flex">
            <img class="w-6" :src="BTC" alt="" />
            <img class="w-6" :src="ETH" alt="" />
            <img class="w-6" :src="BNB" alt="" />
            <img class="w-6" :src="XRP" alt="" />
            <img class="w-6" :src="USDT" alt="" />
            <img class="w-6" :src="USDC" alt="" />
            <img class="w-6" :src="SOL" alt="" />
            <img class="w-6" :src="ADA" alt="" />
            <img class="w-6" :src="DOGE" alt="" />
            <img class="w-6" :src="MATIC" alt="" />
            <img class="w-6" :src="TRX" alt="" />
          </div>

          <div class="relative h-20 rounded-xl bg-bg-2 lg:px-8">
            <div class="pointer-events-none absolute left-0 size-full overflow-hidden blur">
              <img class="absolute -top-3 left-4 scale-[2]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute left-24 top-14 scale-150" :src="dotC8z5Aoh" alt="" />
              <img class="absolute -top-2 left-40 scale-[2]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute -top-3 left-72 scale-[3]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute left-80 top-15 scale-150" :src="dotC8z5Aoh" alt="" />
              <img class="absolute -bottom-3 right-4 scale-[2]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute bottom-14 right-24 scale-150" :src="dotC8z5Aoh" alt="" />
              <img class="absolute -bottom-2 right-40 scale-[2]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute -bottom-3 right-72 scale-[3]" :src="dotC8z5Aoh" alt="" />
              <img class="absolute bottom-15 right-80 scale-150" :src="dotC8z5Aoh" alt="" />
            </div>
            <div
              class="relative z-10 flex h-full flex-col items-center justify-center sm:[container:payment/inline-size] lg:!flex-row-reverse"
            >
              <div class="max-lg:hidden lg:flex lg:items-center lg:justify-center">
                <img class="-ml-1 w-6" :src="BTC" alt="" />
                <img class="-ml-1 w-6" :src="ETH" alt="" />
                <img class="-ml-1 w-6" :src="BNB" alt="" />
                <img class="-ml-1 w-6" :src="XRP" alt="" />
                <img class="-ml-1 w-6" :src="USDT" alt="" />
                <img class="-ml-1 w-6" :src="USDC" alt="" />
                <img class="-ml-1 w-6" :src="SOL" alt="" />
                <img class="-ml-1 w-6" :src="ADA" alt="" />
                <img class="-ml-1 w-6" :src="DOGE" alt="" />
                <img class="-ml-1 w-6" :src="MATIC" alt="" />
                <img class="-ml-1 w-6" :src="TRX" alt="" />
              </div>
              <div
                class="mx-auto hidden min-w-0 max-w-full items-center justify-center gap-6 sm:flex [@container_payment_(max-width:29rem)]:gap-2 [&>img]:min-w-0"
              >
                <img class="w-14" :src="MAYA" alt="" />
                <img class="w-20" :src="GCASH" alt="" />
                <img class="w-14" :src="VISA" alt="" />
                <img class="w-13" :src="GROU" alt="" />
                <img class="w-23" :src="SHOPEE" alt="" />
              </div>
              <div class="mt-2 flex w-full items-center justify-between px-[10px] sm:hidden">
                <img class="h-[13px]" :src="MAYA" alt="" />
                <img class="h-[13px]" :src="GCASH" alt="" />
                <img class="h-[13px]" :src="VISA" alt="" />
                <img class="h-[13px]" :src="GROU" alt="" />
                <img class="h-[13px]" :src="SHOPEE" alt="" />
              </div>
              <div class="mt-4 flex items-center justify-center gap-11 lg:!mt-0">
                <div class="text-lg font-semibold sm:text-xl">
                  <span class="text-secondary-4">300%</span> {{ $t('home.DepositBonus') }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <LazySection class="mt-2">
          <template #placeholder>
            <div class="mt-2 rounded-xl bg-[var(--color-background-level-2)] p-3 sm:p-4">
              <div class="mb-3 flex items-center justify-between">
                <SkeletonBlock effect="pulse" class="h-5 w-32 rounded bg-bg-2"></SkeletonBlock>
                <div class="flex gap-2">
                  <SkeletonBlock effect="pulse" class="h-8 w-20 rounded-lg bg-bg-2"></SkeletonBlock>
                  <SkeletonBlock effect="pulse" class="h-8 w-20 rounded-lg bg-bg-2"></SkeletonBlock>
                </div>
              </div>
              <div class="space-y-2">
                <SkeletonBlock
                  effect="pulse"
                  v-for="index in 6"
                  :key="`latest-skeleton-${index}`"
                  class="h-10 rounded-lg bg-bg-2"
                ></SkeletonBlock>
              </div>
            </div>
          </template>
          <SkeletonTransition>
            <Suspense>
              <template #default>
                <AsyncNewEvent class="mt-2" />
              </template>
              <template #fallback>
                <div
                  data-skeleton
                  class="mt-2 rounded-xl bg-[var(--color-background-level-2)] p-3 sm:p-4"
                >
                  <div class="mb-3 flex items-center justify-between">
                    <SkeletonBlock effect="pulse" class="h-5 w-32 rounded bg-bg-2"></SkeletonBlock>
                    <div class="flex gap-2">
                      <SkeletonBlock
                        effect="pulse"
                        class="h-8 w-20 rounded-lg bg-bg-2"
                      ></SkeletonBlock>
                      <SkeletonBlock
                        effect="pulse"
                        class="h-8 w-20 rounded-lg bg-bg-2"
                      ></SkeletonBlock>
                    </div>
                  </div>
                  <div class="space-y-2">
                    <SkeletonBlock
                      effect="pulse"
                      v-for="index in 6"
                      :key="`latest-fallback-${index}`"
                      class="h-10 rounded-lg bg-bg-2"
                    ></SkeletonBlock>
                  </div>
                </div>
              </template>
            </Suspense>
          </SkeletonTransition>
        </LazySection>
      </div>
    </div>

    <H5HomePop v-if="shouldShowH5HomePop" :key="homePopupScope" @close="closeH5HomePop" />
    <CommonFooter class="hidden sm:block" />
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import Api from '@/api'
import CommonFooter from '@/components/commonFooter.vue'
import H5HomePop from '@/components/H5HomePop.vue'
import HomeCarouselImg from '@/components/homeCarouselImg.vue'
import type { GameBrandItem, GameDataItem } from '@/api/interface/game'
import type { CasinoLobbyButtonItem } from '@/composables/useCasinoTabButtons'
import type { QuerySlideshowItem } from '@/api/interface/home.interface'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useCasinoTabsStore } from '@/stores/casinoTabs'
import { useGameStore, type HomeCollectionDisplayItem } from '@/stores/game'
import { useLocaleStore } from '@/stores/locale'
import { useUserStore } from '@/stores/user'
import { getStorageLanguageCode } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import { maybeAutoOpenTicketActivity } from '@/utils/autoOpenTicketActivity'
import { homePopVisitState } from '@/utils/homePopVisit'
import { getPopupContext } from '@/utils/popupContext'
import { storeToRefs } from 'pinia'
import {
  computed,
  defineAsyncComponent,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch
} from 'vue'
import { useTabRevalidation } from '@/composables/useTabRevalidation'
import { HASH_CASINO_TAB_CODE, useHashGameCatalogStore } from '@/stores/hashGameCatalog'
import { useI18n } from 'vue-i18n'
import GameList from './components/gameList.vue'
import LazySection from './components/LazySection.vue'
import RecentBigWins from './components/RecentBigWins.vue'

import ADA from '@/static/svg/coin/ADA.black.svg?url'
import BNB from '@/static/svg/coin/BNB.black.svg?url'
import BTC from '@/static/svg/coin/BTC.black.svg?url'
import DOGE from '@/static/svg/coin/DOGE.black.svg?url'
import dotC8z5Aoh from '@/static/svg/coin/dot-C8z5Aoh_.svg?url'
import ETH from '@/static/svg/coin/ETH.black.svg?url'
import GCASH from '@/static/svg/coin/gcash.svg?url'
import GROU from '@/static/svg/coin/GrouPay.svg?url'
import MATIC from '@/static/svg/coin/MATIC.black.svg?url'
import MAYA from '@/static/svg/coin/maya.svg?url'
import SHOPEE from '@/static/svg/coin/shopeePay.svg?url'
import SOL from '@/static/svg/coin/SOL.black.svg?url'
import TRX from '@/static/svg/coin/TRX.black.svg?url'
import USDC from '@/static/svg/coin/USDC.black.svg?url'
import USDT from '@/static/svg/coin/USDT.black.svg?url'
import VISA from '@/static/svg/coin/VISA.svg?url'
import XRP from '@/static/svg/coin/XRP.black.svg?url'

import casinoH5Image from '@/static/img/home/new-card/h5/casino.png'
import sportsH5Image from '@/static/img/home/new-card/h5/sports.png'
import slotsH5Image from '@/static/img/home/new-card/h5/slots.png'
import contractH5Image from '@/static/img/home/new-card/h5/contract.png'
import fishingH5Image from '@/static/img/home/new-card/h5/fishing.png'
import liveH5Image from '@/static/img/home/new-card/h5/live.png'
import hashH5Image from '@/static/img/home/new-card/h5/hash.png'
import slotsIpadImage from '@/static/img/home/new-card/ipad/slots.png'
import contractIpadImage from '@/static/img/home/new-card/ipad/contract.png'
import fishingIpadImage from '@/static/img/home/new-card/ipad/fishing.png'
import liveIpadImage from '@/static/img/home/new-card/ipad/live.png'
import hashIpadImage from '@/static/img/home/new-card/ipad/hash.png'
import casinoPcImage from '@/static/img/home/new-card/pc/casino.png'
import sportsPcImage from '@/static/img/home/new-card/pc/sports.png'
import slotsPcImage from '@/static/img/home/new-card/pc/slots.png'
import contractPcImage from '@/static/img/home/new-card/pc/contract.png'
import fishingPcImage from '@/static/img/home/new-card/pc/fishing.png'
import livePcImage from '@/static/img/home/new-card/pc/live-casino.png'
import hashPcImage from '@/static/img/home/new-card/pc/hash.png'
import casinoIcon from '@/static/img/home/xl/casino-icon.svg?url'
import sportsIcon from '@/static/img/home/xl/sports-icon.svg?url'
import slotsIcon from '@/static/img/home/xl/slots-icon.svg?url'
import contractIcon from '@/static/img/home/xl/contract-icon.svg?url'
import fishingIcon from '@/static/img/home/xl/fishing-icon.svg?url'
import liveIcon from '@/static/img/home/xl/live-icon.svg?url'
import hashIcon from './img/Image3.svg?url'

interface HomeGameSection {
  sysGameTypeCode: string
  list: GameDataItem[]
  sysGameTypeName: string
  brandItems?: GameBrandItem[]
}

const userStore = useUserStore()
const gameStore = useGameStore()
const casinoTabsStore = useCasinoTabsStore()
const hashCatalog = useHashGameCatalogStore()
const AsyncEventList = defineAsyncComponent(() => import('./components/eventList.vue'))
const AsyncNewEvent = defineAsyncComponent(() => import('./components/newEvent.vue'))
const { userInfo, acctInfo } = storeToRefs(userStore)
const isLogin = computed(() => Boolean(userInfo.value?.traceId))
const { homeCollectionsData, isHomeCollectionsLoading } = storeToRefs(gameStore)
const { t, locale } = useI18n()
const isMobile = useIsMobile()
const { isSiteDefaultsReady } = storeToRefs(useLocaleStore())

const showH5HomePop = ref(true)
const homePopupScope = computed(() => JSON.stringify(getPopupContext()))
const shouldShowH5HomePop = computed(
  () => isMobile.value && homePopVisitState.isHome && showH5HomePop.value
)
const gameData = ref<HomeGameSection[]>([])
const querySlideshowList = ref<QuerySlideshowItem[]>([])
const isGameDataLoading = ref(false)
const isSlideshowLoading = ref(true)
const isHomeActive = ref(false)
const slideshowContext = computed(() => ({
  languageCode: getStorageLanguageCode(String(locale.value)),
  requireLogin: isLogin.value ? 1 : 0,
  channelId: isMobile.value ? '4' : '3'
}))
let loadedSlideshowContext: typeof slideshowContext.value | undefined
let pendingSlideshowContext: typeof slideshowContext.value | undefined
let slideshowRequestVersion = 0

const closeH5HomePop = () => {
  showH5HomePop.value = false
}

const featureCards = [
  {
    name: 'CASINO',
    description: 'Explore slots and live casino games',
    h5Image: casinoH5Image,
    pcImage: casinoPcImage,
    icon: casinoIcon,
    path: '/casino'
  },
  {
    name: 'SPORTS',
    description: 'Explore top football matches worldwide',
    h5Image: sportsH5Image,
    pcImage: sportsPcImage,
    icon: sportsIcon,
    path: '/casino/TY'
  }
]

const categoryCards = [
  {
    name: 'SLOTS',
    h5Image: slotsH5Image,
    ipadImage: slotsIpadImage,
    pcImage: slotsPcImage,
    icon: slotsIcon,
    path: '/casino/DZ'
  },
  {
    name: 'CONTRACT',
    h5Image: contractH5Image,
    ipadImage: contractIpadImage,
    pcImage: contractPcImage,
    icon: contractIcon,
    path: '/casino/QP'
  },
  {
    name: 'FISHING',
    h5Image: fishingH5Image,
    ipadImage: fishingIpadImage,
    pcImage: fishingPcImage,
    icon: fishingIcon,
    path: '/casino/BY'
  },
  {
    name: 'LIVE CASINO',
    compactName: 'LIVE',
    h5Image: liveH5Image,
    ipadImage: liveIpadImage,
    pcImage: livePcImage,
    icon: liveIcon,
    path: '/casino/live'
  },
  {
    name: 'HASH',
    h5Image: hashH5Image,
    ipadImage: hashIpadImage,
    pcImage: hashPcImage,
    icon: hashIcon,
    path: `/casino/${HASH_CASINO_TAB_CODE}`
  }
]

const navigateToCasinoCategory = (path: string) => {
  if (path === '/casino') {
    navigateTo(path)
    return
  }

  const tabs = casinoTabsStore.tabButtons
  const tab =
    tabs.find(item => path === `/casino/${item.sysGameTypeCode}`) ??
    tabs.find(item => path.toLowerCase() === `/casino/${item.sysGameTypeCode}`.toLowerCase())
  if (!tab) return
  navigateTo(`/casino/${tab.sysGameTypeCode}`)
}

const homeGameSkeletonCount = computed(() => (isMobile.value ? 2 : 3))

const HOME_LOBBY_EXCLUDED_CODES = new Set(['', 'hot_games', 'providers'])

const isHomeCollectionDisplayItem = (
  item: GameDataItem | HomeCollectionDisplayItem
): item is HomeCollectionDisplayItem => {
  return typeof item === 'object' && item !== null && 'source' in item && 'game' in item
}

/** 与娱乐城大厅 `loadCasinoLobbyButtons` 同源；首页不展示 hot_games、providers */
const mapLobbyButtonsToHomeSections = (buttons: CasinoLobbyButtonItem[]): HomeGameSection[] => {
  return buttons
    .filter(btn => {
      const code = String(btn.sysGameTypeCode ?? '').trim()
      return !HOME_LOBBY_EXCLUDED_CODES.has(code)
    })
    .map(btn => ({
      sysGameTypeCode: String(btn.sysGameTypeCode ?? '').trim(),
      sysGameTypeName: String(btn.sysGameTypeName ?? '').trim(),
      list: (btn.items ?? [])
        .map((item): GameDataItem => (isHomeCollectionDisplayItem(item) ? item.game : item))
        .slice(0, 10)
    }))
    .filter(section => section.list.length > 0)
}

const firstGameSection = computed<HomeGameSection | null>(() => gameData.value[0] ?? null)
const deferredGameSections = computed<HomeGameSection[]>(() => gameData.value.slice(1))
const favoriteHomeGames = computed(() => {
  return homeCollectionsData.value.filter(item => Number(item.game?.rowId) > 0)
})

const fetchHomeFavoritesModule = async () => {
  if (!isLogin.value) {
    return
  }

  const memberRowId = Number(acctInfo.value?.memberRowId)
  if (!Number.isFinite(memberRowId) || memberRowId <= 0) {
    return
  }

  await gameStore.fetchHomeCollectionsData(memberRowId)
}

const fetchGameData = async (refresh = false) => {
  if (!refresh) isGameDataLoading.value = true
  try {
    await Promise.all([gameStore.ensureGameData(), casinoTabsStore.loadCasinoLobbyButtons(refresh)])
    gameData.value = mapLobbyButtonsToHomeSections(casinoTabsStore.lobbyButtons)
  } catch (error) {
    console.error('getGameData failed', error)
  } finally {
    isGameDataLoading.value = false
  }
}

const getQuerySlideshow = async (refresh = false) => {
  if (!isHomeActive.value || !isSiteDefaultsReady.value) return

  const context = slideshowContext.value
  if (pendingSlideshowContext === context || (!refresh && loadedSlideshowContext === context))
    return

  const version = ++slideshowRequestVersion
  pendingSlideshowContext = context
  if (loadedSlideshowContext !== context) {
    loadedSlideshowContext = undefined
    querySlideshowList.value = []
    isSlideshowLoading.value = true
  }
  try {
    const response = await Api.home.getQuerySlideshow({
      ...context,
      deploymentPath: 1,
      page: {
        current: 1,
        size: 30
      }
    })
    if (version !== slideshowRequestVersion || context !== slideshowContext.value) return
    if (response?.success === false && !response.result) {
      throw new Error(response.message || 'Unable to load home slideshow')
    }
    querySlideshowList.value = Array.isArray(response?.result?.records)
      ? response.result.records
      : []
    loadedSlideshowContext = context
  } catch (error) {
    if (version === slideshowRequestVersion) console.error('getQuerySlideshow failed', error)
  } finally {
    if (version === slideshowRequestVersion) {
      pendingSlideshowContext = undefined
      isSlideshowLoading.value = false
    }
  }
}

onMounted(async () => {
  isHomeActive.value = true
  void hashCatalog.load(true)
  await Promise.allSettled([fetchGameData(), fetchHomeFavoritesModule()])
})

onActivated(() => {
  isHomeActive.value = true
  void hashCatalog.load()
})

onDeactivated(() => {
  isHomeActive.value = false
})

onBeforeUnmount(() => {
  slideshowRequestVersion += 1
})

// 首次打开时，站点配置和默认语言在首页挂载之后才完成初始化。
watch([isHomeActive, isSiteDefaultsReady, slideshowContext], () => void getQuerySlideshow())

useTabRevalidation(5 * 60_000, async () => {
  await Promise.allSettled([
    fetchGameData(true),
    getQuerySlideshow(true),
    fetchHomeFavoritesModule(),
    hashCatalog.load(true)
  ])
})

watch(
  () => isLogin.value,
  isNowLogin => {
    if (!isNowLogin) {
      return
    }
    void fetchHomeFavoritesModule()
  }
)

watch(
  homePopupScope,
  () => {
    if (!homePopVisitState.isHome) return
    homePopVisitState.hasShown = false
    showH5HomePop.value = true
    void maybeAutoOpenTicketActivity()
  },
  // 统一由账号/首页访问变化创建新弹窗，避免缓存激活钩子再次启用已关闭的旧实例。
  { immediate: true, flush: 'pre' }
)
</script>
