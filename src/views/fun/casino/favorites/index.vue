<template>
  <div>
    <div v-if="isMobile" class="min-h-svh bg-bg-1">
      <H5Header :title="t('home.favorites_games')" />
      <div class="px-[14px] pt-2.5 pb-4">
        <SkeletonTransition>
          <SkeletonBlock
            v-if="isCollectionsListLoading && favoriteGames.length === 0"
            class="grid w-full grid-cols-3 gap-2.5"
          >
            <SkeletonBlock
              effect="pulse"
              v-for="index in 27"
              :key="`favorite-loading-mobile-${index}`"
              class="aspect-[330/438] rounded-lg bg-bg-2"
            />
          </SkeletonBlock>
          <div v-else-if="favoriteGames.length > 0" class="grid w-full grid-cols-3 gap-2.5">
            <div
              v-for="(game, index) in favoriteGames"
              :key="game.rowId ?? index"
              class="aspect-[330/438]"
            >
              <CasinoGameCard :game="game" show-favorite-badge @click="handleClick(game, $event)" />
            </div>
          </div>
          <ThemedEmptyState
            v-else
            :dark-image="defaultImgDark"
            :light-image="defaultImgLight"
            :message="t('search.stay')"
            container-class="mt-[17px]"
            image-class="w-[220px] h-[200px] object-contain mb-2.5"
            text-class="text-xs text-center text-text-1"
          />
        </SkeletonTransition>

        <SkeletonTransition>
          <div
            v-if="isRecommendedLoading || recommendedGames.length > 0"
            :key="isRecommendedLoading && !recommendedGames.length ? 'loading' : 'content'"
            :data-skeleton="isRecommendedLoading && !recommendedGames.length ? '' : undefined"
          >
            <h2 class="mt-5 mb-2.5 font-inter text-base font-bold text-text-1">
              {{ t('home.recommended_games') }}
            </h2>
            <SkeletonBlock
              v-if="isRecommendedLoading && recommendedGames.length === 0"
              class="grid w-full grid-cols-3 gap-2.5"
            >
              <SkeletonBlock
                effect="pulse"
                v-for="index in 27"
                :key="`recommended-loading-mobile-${index}`"
                class="aspect-[330/438] rounded-lg bg-bg-2"
              />
            </SkeletonBlock>
            <div v-else-if="recommendedGames.length > 0" class="grid w-full grid-cols-3 gap-2.5">
              <div
                v-for="(game, index) in recommendedGames"
                :key="`rec-${game.rowId ?? index}`"
                class="aspect-[330/438]"
              >
                <CasinoGameCard :game="game" @click="handleClick(game, $event)" />
              </div>
            </div>
          </div>
        </SkeletonTransition>
      </div>
    </div>

    <div v-else class="w-full p-4">
      <div :class="PC_EIGHT_COL_CENTERED_WRAP_CLASS">
        <TabletPageHeader
          class="mb-4"
          show-on-desktop
          :desktop-title="t('home.favorites_games')"
          :title="t('menu.favorites')"
        />

        <SkeletonTransition>
          <SkeletonBlock
            v-if="isCollectionsListLoading && favoriteGames.length === 0"
            class="grid w-full gap-2.5"
            :class="gridClass"
          >
            <SkeletonBlock
              effect="pulse"
              v-for="index in 32"
              :key="`favorite-loading-pc-${index}`"
              class="aspect-[330/438] min-w-0 rounded-lg bg-bg-2"
            />
          </SkeletonBlock>
          <div v-else-if="favoriteGames.length > 0" class="grid w-full gap-2.5" :class="gridClass">
            <div
              v-for="(game, index) in favoriteGames"
              :key="game.rowId ?? index"
              class="aspect-[330/438] min-w-0"
            >
              <CasinoGameCard
                responsive-pc
                :game="game"
                show-favorite-badge
                @click="handleClick(game, $event)"
              />
            </div>
          </div>
          <ThemedEmptyState
            v-else
            :dark-image="defaultImgDark"
            :light-image="defaultImgLight"
            :message="t('search.stay')"
            container-class="mt-[17px]"
            image-class="w-[220px] h-[200px] object-contain mb-2.5"
            text-class="text-xs text-center text-text-1"
          />
        </SkeletonTransition>

        <SkeletonTransition>
          <div
            v-if="isRecommendedLoading || recommendedGames.length > 0"
            :key="isRecommendedLoading && !recommendedGames.length ? 'loading' : 'content'"
            :data-skeleton="isRecommendedLoading && !recommendedGames.length ? '' : undefined"
          >
            <h2 class="mt-4 font-inter text-xl font-bold text-text-1">
              {{ t('home.recommended_games') }}
            </h2>
            <SkeletonBlock
              v-if="isRecommendedLoading && recommendedGames.length === 0"
              class="mt-2.5 grid w-full gap-2.5"
              :class="gridClass"
            >
              <SkeletonBlock
                effect="pulse"
                v-for="index in 32"
                :key="`recommended-loading-pc-${index}`"
                class="aspect-[330/438] min-w-0 rounded-lg bg-bg-2"
              />
            </SkeletonBlock>
            <div
              v-else-if="recommendedGames.length > 0"
              class="mt-2.5 grid w-full gap-2.5"
              :class="gridClass"
            >
              <div
                v-for="(game, index) in recommendedGames"
                :key="`rec-pc-${game.rowId ?? index}`"
                class="aspect-[330/438] min-w-0"
              >
                <CasinoGameCard responsive-pc :game="game" @click="handleClick(game, $event)" />
              </div>
            </div>
          </div>
        </SkeletonTransition>
      </div>

      <CommonFooter class="mt-[40px]" />
    </div>
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { scrollPageTo } from '@/utils/pageScroll'

import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import { computed, inject, nextTick, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import type { GameDataItem } from '@/api/interface/game'
import H5Header from '@/components/common/H5Header.vue'
import CommonFooter from '@/components/commonFooter.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import {
  PC_EIGHT_COL_CENTERED_WRAP_CLASS,
  usePcGameCardLayout
} from '@/composables/usePcGameCardLayout'
import { useGameStore } from '@/stores/game'
import { useUserStore } from '@/stores/user'
import { openGameFromCard } from '@/utils/gameCardTransition'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import CasinoGameCard from '@/components/common/CasinoGameCard.vue'
import { getCasinoQueryOptions } from '../casinoPageConfig'

const { t } = useI18n()
const router = useRouter()
const route = inject(routerViewLocationKey, router.currentRoute)
const isMobile = useIsMobile()
const { gridClass } = usePcGameCardLayout()

const gameStore = useGameStore()
const userStore = useUserStore()
const { acctInfo } = storeToRefs(userStore)
const { collectionsListData, isCollectionsListLoading } = storeToRefs(gameStore)
const favoriteGames = computed<GameDataItem[]>(() => collectionsListData.value as GameDataItem[])

const recommendedGames = ref<GameDataItem[]>([])
const isRecommendedLoading = ref(false)

const fetchRecommendedHotGames = async () => {
  const opts = getCasinoQueryOptions('hot_games', { isMobile: isMobile.value })
  if (!opts) {
    recommendedGames.value = []
    return
  }
  isRecommendedLoading.value = true
  try {
    const { list } = await gameStore.queryGameDataPage({ ...opts, page: 1 })
    recommendedGames.value = list
  } catch {
    recommendedGames.value = []
  } finally {
    isRecommendedLoading.value = false
  }
}

const fetchFavoritesData = async () => {
  const memberRowId = Number(acctInfo.value?.memberRowId)
  if (!Number.isFinite(memberRowId) || memberRowId <= 0) {
    return
  }

  await gameStore.fetchCollectionsListData(memberRowId)
}

const handleClick = (game: GameDataItem, event: MouseEvent) => {
  if (!game.rowId) return
  void openGameFromCard(game, event)
}

const scrollPageToTop = () => {
  nextTick(() => {
    scrollPageTo({
      top: 0,
      behavior: 'auto'
    })
  })
}

onMounted(async () => {
  await Promise.all([fetchFavoritesData(), fetchRecommendedHotGames()])
  scrollPageToTop()
})

watch(
  () => route.value.fullPath,
  () => {
    scrollPageToTop()
  }
)
</script>
