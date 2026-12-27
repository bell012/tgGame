<template>
  <!-- 外层固定命中区域，避免 hover 上移后底边 mouseleave 循环爆闪 -->
  <a
    ref="cardElement"
    href="javascript:void(0);"
    class="group relative block h-full w-full"
    @click="doClick"
  >
    <div
      class="game-item relative flex h-full w-full flex-col items-center overflow-hidden rounded-[12px] transition-transform duration-200 ease-out group-active:translate-y-0 inactive"
      :class="{ 'sm:group-hover:-translate-y-2': hoverLift }"
    >
      <FavoritesGamesIcon
        v-if="showFavoriteBadge"
        class="pointer-events-none absolute left-2 top-2 z-[1] size-[14px] text-common-100 [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
        aria-hidden="true"
      />
      <gameRemoteImg class="h-full w-full" :img="gameImage" :alt="game.itemName" />
      <span
        v-if="showDemoBadge"
        class="pointer-events-none absolute left-0 top-0 inline-flex h-[calc(56px/3)] items-center justify-center whitespace-nowrap rounded-br-xl bg-secondary-2 px-[calc(20px/3)] text-xs font-medium leading-none text-common-100"
      >
        {{ $t('casino.demo_available') }}
      </span>
      <div
        v-if="gameCovernameShow"
        class="absolute inset-x-0 bottom-2 flex w-full min-w-0 flex-col items-center justify-center px-2 text-center font-impact-infoma-ultra"
        :class="{ 'transition-opacity sm:group-hover:opacity-0': fadeCaptionOnHover }"
      >
        <GameCoverNameText
          :name="game.itemName ?? ''"
          :pc-scale-element="responsivePc ? cardElement : null"
        />
        <div
          v-if="showPlatformLogo && platformLogoImg.src"
          class="mt-1 h-[14px] w-auto max-w-[70%] bg-transparent"
        >
          <gameRemoteImg
            :img="platformLogoImg"
            :alt="game.platformName || game.itemName"
            class="h-full w-full bg-transparent"
          />
        </div>
      </div>
      <div
        v-if="playerCount !== null"
        class="absolute right-1 top-1 flex h-5 min-w-[33px] items-center justify-center rounded-[6px] bg-mask-20 px-1"
      >
        <div class="icon mr-0.5 h-[16px] w-[16px] text-white">
          <svg
            class="h-[16px] w-[16px]"
            viewBox="0 0 32 32"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            style="color: #fff; fill: #fff"
          >
            <path
              fill="#fff"
              d="M26.1137 20.6693C26.6674 23.8341 24.4618 26.132 21.3885 26.6484C18.4196 27.1469 13.5818 27.1469 10.6138 26.6484C7.5397 26.132 5.3341 23.8349 5.88853 20.6702C6.35798 17.9846 8.63481 16.3107 11.4143 16.4548C13.4451 16.56 14.6923 16.8239 16.1371 16.8239C17.5981 16.8239 18.5718 16.5592 20.588 16.4548C23.3674 16.3091 25.6443 17.9838 26.1137 20.6693ZM16.1007 4.66211C19.021 4.66211 21.3885 7.02959 21.3885 9.9499C21.3885 12.8702 19.021 15.2377 16.1007 15.2377C13.1804 15.2377 10.8121 12.8694 10.8121 9.9499C10.8121 7.0304 13.1796 4.66211 16.1007 4.66211Z"
            />
          </svg>
        </div>
        <span
          class="text-white"
          :class="
            responsivePc && !isMobile
              ? 'text-[10px] font-medium lg:text-[11px] lg:font-bold'
              : 'text-[10px] sm:text-xs font-medium sm:font-semibold'
          "
          >{{ playerCount ?? initNum }}</span
        >
      </div>
      <div
        v-if="!showMaintenance || game.serviceStatus === 0"
        class="absolute left-0 top-0 z-[2] flex h-full w-full cursor-pointer items-center justify-center bg-mask-60-1 opacity-0 sm:group-hover:opacity-100"
      >
        <div
          v-if="gameCovernameShow"
          class="absolute inset-x-0 top-0 flex w-full items-start justify-center px-2 pt-2 text-center font-impact-infoma-ultra"
        >
          <GameCoverNameText
            :name="game.itemName ?? ''"
            :pc-scale-element="responsivePc ? cardElement : null"
          />
        </div>
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-mask-20 transition-all duration-300 sm:group-hover:scale-150"
        >
          <div class="icon size-full text-common-100">
            <component
              :is="casinoIcons.play_fill"
              class="size-full fill-current [&_path]:fill-current"
            />
          </div>
        </div>
      </div>
      <div
        v-if="showMaintenance && game.serviceStatus === 1"
        class="absolute left-0 top-0 z-[2] flex h-full w-full cursor-pointer items-center justify-center bg-mask-60-1"
      >
        <underMaintenanceIcon class="h-9 w-9 text-common-100" />
      </div>
    </div>
  </a>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { casinoIcons } from '@/static/svg/casino'
import { StringExtension } from '@/utils/string-extension'
import type { GameDataItem } from '@/api/interface/game'
import gameRemoteImg from '@/components/common/gameRemoteImg.vue'
import GameCoverNameText from '@/components/common/GameCoverNameText.vue'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useGameStore } from '@/stores/game'
import { useUserStore } from '@/stores/user'
import underMaintenanceIcon from '@/static/svg/game/under_maintenance.svg'
import FavoritesGamesIcon from '@/static/svg/game/favorites_games.svg?component'
import { resolveReactiveGameImageUrl } from '@/utils/image'

const props = withDefaults(
  defineProps<{
    game: Partial<
      Pick<
        GameDataItem,
        | 'itemName'
        | 'platformName'
        | 'platformCode'
        | 'enableDemo'
        | 'serviceStatus'
        | 'icon1'
        | 'icon2'
        | 'icon3'
        | 'conUrl'
        | 'initScoreNum'
        | 'initScoreStar'
      >
    >
    /** 收藏模块等场景：左上角收藏角标 */
    showFavoriteBadge?: boolean
    hoverLift?: boolean
    fadeCaptionOnHover?: boolean
    responsivePc?: boolean
    showPlatformLogo?: boolean
    showMaintenance?: boolean
    playerCount?: number | null
  }>(),
  {
    showFavoriteBadge: false,
    hoverLift: true,
    fadeCaptionOnHover: false,
    responsivePc: false,
    showPlatformLogo: true,
    showMaintenance: true
  }
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const siteConfigStore = useSiteConfigStore()
const cardElement = ref<HTMLElement | null>(null)
const isMobile = useIsMobile()
const gameStore = useGameStore()
const userStore = useUserStore()
const showDemoBadge = computed(
  () =>
    String(props.game.enableDemo) === '1' &&
    (!userStore.userInfo?.traceId || userStore.isTrialAccount)
)

const gameImage = computed(() => {
  const imagePath = props.game.icon2 || props.game.conUrl || props.game.icon1 || props.game.icon3
  const src = resolveReactiveGameImageUrl(imagePath)

  return {
    maintain: false,
    src: String(src)
  }
})

const initNum = computed(() => {
  return StringExtension.getRandomInt(props.game.initScoreNum ?? 0, props.game.initScoreStar ?? 0)
})

const platformLogoImg = reactive<{
  maintain: boolean
  src: string
  fit: 'contain'
}>({
  maintain: false,
  src: '',
  fit: 'contain'
})

const resolvePlatformLogo = async () => {
  const platformCode = String(props.game.platformCode ?? '').trim()
  if (!props.showPlatformLogo || !platformCode) {
    platformLogoImg.src = ''
    return
  }

  const src = await gameStore.getPlatformLogoByPlatformCode(platformCode)
  if (props.showPlatformLogo && String(props.game.platformCode ?? '').trim() === platformCode) {
    platformLogoImg.src = src
  }
}

/** | 游戏封面名称显示 | `0` 不显示，`1` 显示 | */
const gameCovernameShow = computed(() => {
  const value = Number(
    (
      siteConfigStore.config as
        | {
            baseSiteConfig?: {
              game_covername_show?: string | number
            }
          }
        | null
        | undefined
    )?.baseSiteConfig?.game_covername_show ?? 0
  )

  return Number.isFinite(value) && value > 0
})

const doClick = (event: MouseEvent) => {
  if (props.showMaintenance && props.game.serviceStatus === 1) return
  emit('click', event)
}

watch([() => props.game.platformCode, () => props.showPlatformLogo], () => {
  void resolvePlatformLogo()
})

onMounted(() => {
  void resolvePlatformLogo()
})
</script>
