import { computed } from 'vue'
import { useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import { useLayoutStore } from '@/stores/layout'

export function useWalletTablet() {
  const isMobile = useIsMobile()
  const isDesktop = useMediaQuery(`(min-width: ${useLayoutStore().PC_BREAKPOINT}px)`)
  return computed(() => !isMobile.value && !isDesktop.value)
}

/** 平板筛选栏统一三列，长选项给右侧箭头留出空间。 */
export const WALLET_FILTER_CLASS =
  'mb-4 grid grid-cols-3 items-center gap-2 lg:flex lg:flex-wrap max-lg:[&_.select-box]:pr-10 max-lg:[&_.select-box>div:first-child]:min-w-0 max-lg:[&_.select-box_span]:truncate max-lg:[overflow-wrap:anywhere]'

/** 四列共享同一条对齐线，窄屏长金额及日期可以换行。 */
export const WALLET_TABLE_GRID_CLASS =
  'grid grid-cols-4 max-lg:items-center max-lg:gap-0.5 max-lg:[overflow-wrap:anywhere] max-lg:[&>:first-child]:pl-6 max-lg:[&>:last-child]:pr-6'

export const WALLET_TABS_CLASS = 'max-lg:h-[41px] max-lg:rounded-lg max-lg:p-0'

/** H5 钱包分段 Tab，与充值页 Crypto/Fiat 切换一致。 */
export const getWalletMobileSegmentedTabClass = (active: boolean) =>
  active
    ? 'flex items-center justify-center rounded-[8px] bg-bg-2 text-sm font-bold text-text-1'
    : 'flex items-center justify-center rounded-[8px] text-xs font-bold text-text-2'

export const WITHDRAW_ADD_CARD_CLASS =
  'flex h-[132px] w-[216px] lg:h-[154px] lg:w-[280px] shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-theme-primary text-sm lg:text-base font-bold text-theme-primary'
