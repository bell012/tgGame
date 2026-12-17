import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * 布局状态与常量 Store
 */
export const useLayoutStore = defineStore('layout', () => {
  /** 侧边栏是否收起 */
  const isSidebarCollapsed = ref(false)

  /** 侧边栏展开宽度 (px) */
  const SIDEBAR_WIDTH_EXPANDED = 240

  /** 侧边栏收起宽度 (px) */
  const SIDEBAR_WIDTH_COLLAPSED = 72

  /** 顶部导航栏高度 (px) */
  const TOPNAV_HEIGHT = 60

  /** 底部 Tab 栏高度 (px) */
  const BOTTOM_TAB_HEIGHT = 80

  /** sm 起点 (px)：低于此宽度为 H5（max-sm）。 */
  const MOBILE_BREAKPOINT = 640

  /** lg 起点 (px)：sm、md 为平板，lg 及以上为 PC。 */
  const PC_BREAKPOINT = 1024

  /** 侧边栏自动折叠断点 (px) */
  const SIDEBAR_COLLAPSE_BREAKPOINT = 1284

  /** 侧边栏展开宽度  */
  const sidebarWidthExpandedClass = `w-[${SIDEBAR_WIDTH_EXPANDED}px]`

  /** 侧边栏收起宽度 */
  const sidebarWidthCollapsedClass = `w-[${SIDEBAR_WIDTH_COLLAPSED}px]`

  /** 主内容区左边距（展开） */
  const mainMarginLeftExpandedClass = `ml-[${SIDEBAR_WIDTH_EXPANDED}px]`

  /** 主内容区左边距（收起） */
  const mainMarginLeftCollapsedClass = `ml-[${SIDEBAR_WIDTH_COLLAPSED}px]`

  /** 顶部导航栏高度  */
  const topNavHeightClass = `h-[${TOPNAV_HEIGHT}px]`

  /** 主内容区顶部边距  */
  const mainMarginTopClass = `mt-[${TOPNAV_HEIGHT}px]`

  /** 底部 Tab 栏高度  */
  const bottomTabHeightClass = `h-[${BOTTOM_TAB_HEIGHT}px]`

  /** 主内容区底部边距 类名 */
  const mainMarginBottomClass = `mb-[${BOTTOM_TAB_HEIGHT}px]`

  // ========== H5/移动端 - CSS 媒体查询 ==========
  const mobileBreakpointMedia = `${MOBILE_BREAKPOINT}px`

  return {
    isSidebarCollapsed,
    SIDEBAR_WIDTH_EXPANDED,
    SIDEBAR_WIDTH_COLLAPSED,
    TOPNAV_HEIGHT,
    BOTTOM_TAB_HEIGHT,
    MOBILE_BREAKPOINT,
    PC_BREAKPOINT,
    SIDEBAR_COLLAPSE_BREAKPOINT,

    sidebarWidthExpandedClass,
    sidebarWidthCollapsedClass,
    mainMarginLeftExpandedClass,
    mainMarginLeftCollapsedClass,
    topNavHeightClass,
    mainMarginTopClass,
    bottomTabHeightClass,
    mainMarginBottomClass,

    mobileBreakpointMedia
  }
})
