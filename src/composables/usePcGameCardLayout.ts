import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useLayoutStore } from '@/stores/layout'
import { useIsMobile } from './useMediaQuery'

export const PC_GAME_GRID_CLASS_WITHOUT_SIDEBAR =
  'sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 2xl:grid-cols-8'

// 厂商卡片以 80px 为最小参考宽度。每列至少占 1/8，加上列间距后最多排 7 列。
export const PROVIDER_GRID_CLASS =
  'grid w-full grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,max(80px,12.5%)),1fr))]'

/** 独立列表的最大内容宽度（8×160 + 7×gap-2.5 = 1350px） */
export const PC_EIGHT_COL_CENTERED_WRAP_CLASS = 'mx-auto w-full max-w-[1350px]'

const gridClasses = {
  expanded: 'sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 2xl:grid-cols-8',
  collapsed: PC_GAME_GRID_CLASS_WITHOUT_SIDEBAR
} as const

const railClasses = {
  expanded:
    'sm:auto-cols-[calc((100%-3*theme(spacing.2))/4)] md:auto-cols-[calc((100%-4*theme(spacing.2))/5)] lg:auto-cols-[calc((100%-6*theme(spacing.2))/7)] xl:auto-cols-[calc((100%-7*theme(spacing.2))/8)] 2xl:auto-cols-[calc((100%-7*theme(spacing.2))/8)]',
  collapsed:
    'sm:auto-cols-[calc((100%-4*theme(spacing.2))/5)] md:auto-cols-[calc((100%-5*theme(spacing.2))/6)] lg:auto-cols-[calc((100%-6*theme(spacing.2))/7)] xl:auto-cols-[calc((100%-7*theme(spacing.2))/8)] 2xl:auto-cols-[calc((100%-7*theme(spacing.2))/8)]'
} as const

// 娱乐城大厅游戏横排使用与分类网格相同的 10px 间距。
const casinoGameRailClasses = {
  expanded:
    'sm:auto-cols-[calc((100%-3*0.625rem)/4)] md:auto-cols-[calc((100%-4*0.625rem)/5)] lg:auto-cols-[calc((100%-6*0.625rem)/7)] xl:auto-cols-[calc((100%-7*0.625rem)/8)] 2xl:auto-cols-[calc((100%-7*0.625rem)/8)]',
  collapsed:
    'sm:auto-cols-[calc((100%-4*0.625rem)/5)] md:auto-cols-[calc((100%-5*0.625rem)/6)] lg:auto-cols-[calc((100%-6*0.625rem)/7)] xl:auto-cols-[calc((100%-7*0.625rem)/8)] 2xl:auto-cols-[calc((100%-7*0.625rem)/8)]'
} as const

/** 仅输出展示规则，不参与查询条件或分页。 */
export function usePcGameCardLayout() {
  const isMobile = useIsMobile()
  const { isSidebarCollapsed: collapsed } = storeToRefs(useLayoutStore())
  const menuState = computed(() => (collapsed.value ? 'collapsed' : 'expanded'))

  return {
    gridClass: computed(() => (isMobile.value ? '' : gridClasses[menuState.value])),
    railClass: computed(() => (isMobile.value ? '' : railClasses[menuState.value])),
    casinoGameRailClass: computed(() =>
      isMobile.value ? '' : casinoGameRailClasses[menuState.value]
    ),
    titleClass: computed(() =>
      isMobile.value
        ? 'text-base sm:text-xl'
        : collapsed.value
          ? 'text-base'
          : 'text-sm lg:text-base'
    ),
    allClass: computed(() => (isMobile.value ? 'text-xs sm:text-sm' : 'text-xs lg:text-sm'))
  }
}
