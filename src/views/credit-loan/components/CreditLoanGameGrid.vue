<template>
  <div class="w-full">
    <SkeletonTransition>
      <SkeletonBlock
        v-if="(props.loading || isLoading) && games.length === 0"
        class="grid w-full grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3"
      >
        <SkeletonBlock
          effect="pulse"
          v-for="index in PAGE_SIZE"
          :key="index"
          class="aspect-[330/438] rounded-lg bg-bg-2"
        />
      </SkeletonBlock>
      <div
        v-else-if="games.length > 0"
        class="grid w-full grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3"
        :class="{ 'opacity-60': isLoading && !isMobile }"
      >
        <div v-for="(game, index) in games" :key="game.rowId ?? index" class="aspect-[330/438]">
          <CasinoGameCard :game="game" @click="handleClick(game, $event)" />
        </div>
      </div>
      <ThemedEmptyState
        v-else
        :dark-image="defaultImgDark"
        :light-image="defaultImgLight"
        :message="t('creditLoan.empty')"
        container-class="mt-[17px]"
        image-class="w-[220px] h-[200px] object-contain mb-2.5"
        text-class="text-xs text-center text-text-1"
      />
    </SkeletonTransition>

    <template v-if="isMobile">
      <SkeletonTransition>
        <SkeletonBlock
          effect="pulse"
          v-if="isLoading && games.length > 0"
          class="mt-2 h-10 rounded-lg bg-bg-2"
        />
      </SkeletonTransition>
      <div v-if="hasMore" ref="loadMoreRef" class="h-1 w-full" />
    </template>
    <DesktopPagination
      v-else
      class="mt-4"
      :current-page="page"
      :total-pages="totalPages"
      @change="page = $event"
    />
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { GameDataItem } from '@/api/interface/game'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useGameStore } from '@/stores/game'
import { openGameFromCard } from '@/utils/gameCardTransition'
import CasinoGameCard from '@/components/common/CasinoGameCard.vue'
import DesktopPagination from '@/components/common/DesktopPagination.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import { filterLoanGameSections } from '../platform-game-codes'

const props = withDefaults(
  defineProps<{
    /** 借呗配置中的可玩游戏 "游戏类型|游戏平台|游戏编码" */
    platformGameCodes: string[]
    /** 当前要展示的游戏类型 sysGameTypeCode */
    gameTypeCodes: string[]
    loading?: boolean
  }>(),
  {
    loading: false
  }
)

const PAGE_SIZE = 24

const { t } = useI18n()
const gameStore = useGameStore()
const isMobile = useIsMobile()

const games = ref<GameDataItem[]>([])
const page = ref(1)
const totalPages = ref(1)
const isLoading = ref(false)
const loadMoreRef = ref<HTMLElement | null>(null)
const hasMore = computed(() => page.value < totalPages.value)
let requestToken = 0
let loadMoreObserver: IntersectionObserver | null = null

const fetchGames = async () => {
  if (props.loading) return

  const currentToken = ++requestToken
  const isAppend = isMobile.value && page.value > 1
  isLoading.value = true

  try {
    const gameSections = await gameStore.ensureGameData()
    const sourceNodes = filterLoanGameSections(
      gameSections,
      props.platformGameCodes,
      props.gameTypeCodes
    )
    const res = gameStore.queryGameRecordsPage(
      {
        sortByOrderId: true,
        sortDirection: 'asc',
        rowType: 3,
        page: page.value,
        pageSize: PAGE_SIZE
      },
      sourceNodes
    )
    const list = res.list.map(record => record.node)

    if (currentToken !== requestToken) return
    games.value = isAppend ? [...games.value, ...list] : list
    totalPages.value = res.totalPages
  } catch (error) {
    if (currentToken !== requestToken) return
    console.error('credit loan games failed', error)
    if (!isAppend) {
      games.value = []
      totalPages.value = 1
    }
  } finally {
    if (currentToken === requestToken) {
      isLoading.value = false
      void nextTick(setupLoadMoreObserver)
    }
  }
}

const setupLoadMoreObserver = () => {
  loadMoreObserver?.disconnect()
  loadMoreObserver = null

  if (!isMobile.value || !hasMore.value || !loadMoreRef.value) return

  loadMoreObserver = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting) || isLoading.value || !hasMore.value) {
        return
      }
      page.value += 1
    },
    { root: null, rootMargin: '200px 0px 200px 0px' }
  )
  loadMoreObserver.observe(loadMoreRef.value)
}

const handleClick = (game: GameDataItem, event: MouseEvent) => {
  if (!game.rowId) return
  void openGameFromCard(game, event)
}

const reload = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }
  void fetchGames()
}

watch(page, () => {
  void fetchGames()
})

watch(
  [
    () => props.platformGameCodes.join(','),
    () => props.gameTypeCodes.join(','),
    () => props.loading
  ],
  reload,
  { immediate: true }
)

watch(isMobile, reload)

onUnmounted(() => {
  loadMoreObserver?.disconnect()
  loadMoreObserver = null
})
</script>
