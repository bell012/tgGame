<template>
  <div>
    <div v-if="isMobile" class="min-h-svh bg-bg-1">
      <H5Header :title="t('menu.recently-played')" />
      <div class="px-[14px] pt-2.5 pb-4">
        <SkeletonTransition>
          <SkeletonBlock
            v-if="isPlayedLoading && playedGames.length === 0"
            class="grid w-full grid-cols-3 gap-2.5"
          >
            <SkeletonBlock
              effect="pulse"
              v-for="index in 27"
              :key="`recent-loading-mobile-${index}`"
              class="aspect-[330/438] rounded-lg bg-bg-2"
            />
          </SkeletonBlock>
          <div v-else-if="playedGames.length > 0" class="grid w-full grid-cols-3 gap-2.5">
            <div
              v-for="(game, index) in playedGames"
              :key="game.rowId ?? index"
              class="aspect-[330/438]"
            >
              <CasinoGameCard :game="game" @click="handleClick(game, $event)" />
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
      </div>
    </div>

    <div v-else class="w-full p-4">
      <div :class="PC_EIGHT_COL_CENTERED_WRAP_CLASS">
        <TabletPageHeader class="mb-4" show-on-desktop :title="t('menu.recently-played')" />

        <SkeletonTransition>
          <SkeletonBlock
            v-if="isPlayedLoading && playedGames.length === 0"
            class="grid w-full gap-2.5"
            :class="gridClass"
          >
            <SkeletonBlock
              effect="pulse"
              v-for="index in 32"
              :key="`recent-loading-pc-${index}`"
              class="aspect-[330/438] min-w-0 rounded-lg bg-bg-2"
            />
          </SkeletonBlock>
          <div v-else-if="playedGames.length > 0" class="grid w-full gap-2.5" :class="gridClass">
            <div
              v-for="(game, index) in playedGames"
              :key="game.rowId ?? index"
              class="aspect-[330/438] min-w-0"
            >
              <CasinoGameCard responsive-pc :game="game" @click="handleClick(game, $event)" />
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
import { inject, nextTick, onMounted, ref, watch } from 'vue'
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
import { openGameFromCard } from '@/utils/gameCardTransition'
import { readPlayedRowIdsFromStorage } from '@/utils/played-games-cache'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import CasinoGameCard from '@/components/common/CasinoGameCard.vue'

const { t } = useI18n()
const router = useRouter()
const route = inject(routerViewLocationKey, router.currentRoute)
const isMobile = useIsMobile()
const { gridClass } = usePcGameCardLayout()

const gameStore = useGameStore()
const playedGames = ref<GameDataItem[]>([])
const isPlayedLoading = ref(false)

const loadPlayedGames = async () => {
  isPlayedLoading.value = true
  try {
    const rowIds = readPlayedRowIdsFromStorage()
    playedGames.value = await gameStore.hydratePlayedRowIds(rowIds)
  } catch {
    playedGames.value = []
  } finally {
    isPlayedLoading.value = false
  }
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
  await loadPlayedGames()
  scrollPageToTop()
})

watch(
  () => route.value.fullPath,
  () => {
    void loadPlayedGames()
    scrollPageToTop()
  }
)
</script>
