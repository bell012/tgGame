<template>
  <!-- pc和H5共用游戏规则 -->
  <Teleport to="body" :disabled="variant === 'h5'">
    <Transition name="bottom-sheet">
      <div
        v-if="variant === 'h5' || visible"
        :class="
          variant === 'pc'
            ? 'fixed inset-0 z-[1100] grid place-items-center bg-mask-60-1 p-[12px]'
            : 'flex min-h-svh flex-col bg-bg-1 sm:fixed sm:inset-0 sm:min-h-0 sm:overflow-hidden'
        "
        @click.self="close"
        @keydown.esc.stop.prevent="close"
      >
        <section
          class="relative"
          :class="
            variant === 'pc'
              ? 'bottom-sheet-panel flex max-h-[85vh] min-h-[85vh] w-full max-w-[480px] flex-col overflow-hidden rounded-[8px] bg-bg-1 text-text-1'
              : 'flex min-w-0 flex-1 flex-col sm:min-h-0 sm:overflow-hidden'
          "
          :role="variant === 'pc' ? 'dialog' : undefined"
          :aria-modal="variant === 'pc' ? 'true' : undefined"
          :aria-labelledby="variant === 'pc' ? 'hash-game-rules-title' : undefined"
        >
          <header
            v-if="variant === 'pc'"
            class="grid h-[56px] shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-bg-2 px-[16px]"
          >
            <span aria-hidden="true" />
            <h2 id="hash-game-rules-title" class="text-[18px] font-[700] text-text-1">
              {{ t('hashGame.rules.title') }}
            </h2>
            <button
              type="button"
              class="ml-auto grid size-[24px] place-items-center rounded-[4px] bg-opacity-10"
              :aria-label="t('common.close')"
              @click="close"
            >
              <CloseIcon class="size-[12px] text-icon-1" />
            </button>
          </header>
          <H5Header v-else :title="t('hashGame.rules.title')" />

          <main
            :class="
              variant === 'pc'
                ? 'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-[16px]'
                : 'flex flex-1 flex-col p-[12px] sm:min-h-0 sm:overflow-y-auto sm:overscroll-contain'
            "
          >
            <div
              v-if="games.length"
              ref="tabsViewport"
              class="scrollbar-none mb-[20px] flex shrink-0 select-none items-center overflow-x-auto overscroll-x-contain"
              :class="[
                variant === 'pc' ? 'gap-[8px]' : 'gap-[10px]',
                { 'cursor-grabbing': draggingTabs }
              ]"
              role="tablist"
              :aria-label="t('hashGame.rules.title')"
            >
              <button
                v-for="game in games"
                :key="game.gameCode"
                data-scroll-center
                type="button"
                role="tab"
                class="shrink-0 whitespace-nowrap"
                :class="[
                  variant === 'pc'
                    ? 'h-[32px] rounded-[16px] px-[24px] text-[14px]'
                    : 'h-[30px] rounded-[8px] px-[6px] text-[13px]',
                  selectedGameCode === game.gameCode
                    ? 'bg-theme-primary font-[600] text-text-4'
                    : 'bg-bg-2 font-[400] text-text-2'
                ]"
                :aria-selected="selectedGameCode === game.gameCode"
                @click="switchGame(game.gameCode)"
              >
                {{ game.gameName }}
              </button>
            </div>

            <div
              class="filter-slide-stage"
              :class="variant === 'pc' ? 'flex-[1_0_auto]' : 'flex-1'"
            >
              <Transition :name="slideName">
                <HashGameRulesContent
                  v-if="selectedGame?.content"
                  :key="selectedGame.code"
                  :game="selectedGame"
                  class="filter-slide-pane"
                />
              </Transition>
            </div>
          </main>

          <div class="pointer-events-none absolute inset-0 overflow-hidden">
            <Transition :name="slideName">
              <ThemedEmptyState
                v-if="!selectedGame?.content && !gamesLoading"
                :key="selectedGameCode"
                :dark-image="defaultImgDark"
                :light-image="defaultImgLight"
                :image-alt="t('hashGame.rules.empty')"
                :message="t('hashGame.rules.empty')"
                container-class="absolute inset-0 justify-center"
                image-class="h-[160px] w-auto object-contain"
              />
            </Transition>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, toRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HashGameLotteryGame } from '@/api/interface/hash_game.interface'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useHorizontalScroll } from '@/composables/useHorizontalScroll'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import CloseIcon from '@/static/svg/close.svg?component'
import { useUserStore } from '@/stores/user'
import HashGameRulesContent from './components/HashGameRulesContent.vue'
import { requestHashGames } from './gameList'
import { RULES_GAMES } from './rulesContent'

const props = withDefaults(
  defineProps<{
    variant?: 'h5' | 'pc'
    initialGameCode?: string
    currencyCode?: string
    games?: readonly HashGameLotteryGame[]
  }>(),
  { variant: 'h5' }
)
const visible = defineModel<boolean>('visible', { default: false })
const { t, locale } = useI18n()
const {
  viewport: tabsViewport,
  dragging: draggingTabs,
  centerItem: centerTab
} = useHorizontalScroll({ centerOnClick: true })

const routeGames = shallowRef<HashGameLotteryGame[]>([])
const gamesLoading = ref(false)

if (props.variant === 'h5') {
  useUserStore().syncStoredUserData()
  const { currentCurrencyCode } = useDisplayCurrency(toRef(props, 'currencyCode'))
  watch(
    [currentCurrencyCode, locale],
    async ([currency, language], _, onCleanup) => {
      let current = true
      onCleanup(() => {
        current = false
      })
      routeGames.value = []
      gamesLoading.value = Boolean(currency)
      if (!currency) return
      try {
        const list = await requestHashGames(currency, language)
        if (current) routeGames.value = list
      } catch (error) {
        if (current) console.error(error)
      } finally {
        if (current) gamesLoading.value = false
      }
    },
    { immediate: true }
  )
}

const games = computed(() => props.games ?? routeGames.value)
const preferredGameCode = ref(props.initialGameCode)
const selectedGameCode = computed(
  () =>
    (games.value.find(game => game.gameCode === preferredGameCode.value) ?? games.value[0])
      ?.gameCode
)
const selectedGame = computed(() => RULES_GAMES.find(game => game.code === selectedGameCode.value))
const slideName = ref<'filter-slide-left' | 'filter-slide-right'>('filter-slide-left')

const switchGame = (gameCode: string) => {
  if (gameCode === selectedGameCode.value) return
  const before = games.value.findIndex(game => game.gameCode === selectedGameCode.value)
  const after = games.value.findIndex(game => game.gameCode === gameCode)
  slideName.value = after > before ? 'filter-slide-left' : 'filter-slide-right'
  preferredGameCode.value = gameCode
}

watch([() => props.initialGameCode, visible], ([gameCode, isVisible], [, wasVisible]) => {
  if (props.variant === 'h5' || (isVisible && !wasVisible)) {
    preferredGameCode.value = gameCode
  }
})

watch(
  [tabsViewport, selectedGameCode, games],
  ([viewport]) => {
    const tab = viewport?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (tab) void centerTab(tab)
  },
  { flush: 'post' }
)

const close = () => {
  if (props.variant === 'pc') visible.value = false
}

const handleDocumentKeydown = (event: KeyboardEvent) => {
  if (props.variant === 'pc' && visible.value && event.key === 'Escape') close()
}

onMounted(() => document.addEventListener('keydown', handleDocumentKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', handleDocumentKeydown))
</script>
