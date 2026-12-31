import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useLayoutStore } from '@/stores/layout'

/**
 * 项目响应式断点（CSS 视口宽度，与 Tailwind 默认断点一致）：
 * max-sm：< 640px           H5
 * sm：    640px ~ < 768px   Pad（小屏）
 * md：    768px ~ < 1024px  Pad
 * lg：    1024px ~ < 1280px PC（小屏）
 * xl：    1280px ~ < 1536px PC
 * 2xl：   >= 1536px         PC（大屏）
 *
 * sm、md 等最小宽度断点会继续作用于更宽的视口；例如 sm:max-lg 限定 Pad 区间。
 * 这里识别的是视口宽度对应的布局，不是物理设备型号。
 */

function isMediaQueryMatched(query: string) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia(query).matches
}

// 获取项目统一的移动端媒体查询条件
function getMobileMediaQuery() {
  const layoutStore = useLayoutStore()
  // 使用旧版 Safari 支持的语法，保持严格小于断点（含小数宽度）。
  return `not all and (min-width: ${layoutStore.MOBILE_BREAKPOINT}px)`
}

// 检测是否是 PWA / 添加到桌面
export function isPwaAppViewport() {
  if (typeof window === 'undefined') {
    return false
  }

  const isStandaloneDisplay = isMediaQueryMatched('(display-mode: standalone)')
  const isIosStandalone =
    typeof navigator !== 'undefined' &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true

  // 普通浏览器也能进入 fullscreen，不能据此认定为 PWA。
  return isStandaloneDisplay || isIosStandalone
}

// 同步检测当前视口是否为移动端/H5
export function isMobileViewport() {
  return isMediaQueryMatched(getMobileMediaQuery())
}

/**
 * 响应式媒体查询 Hook
 * @param query - CSS 媒体查询字符串
 * @returns 响应式的布尔值，表示媒体查询是否匹配
 */
export function useMediaQuery(query: string) {
  // 初始化时优先同步读取一次媒体查询结果，避免首屏必须等待 mounted 后再切换。
  const getInitialMatchState = () => {
    if (typeof window === 'undefined') {
      return false
    }

    return window.matchMedia(query).matches
  }

  const matches = ref(getInitialMatchState())

  let mediaQuery: MediaQueryList | null = null

  // 统一同步媒体查询结果，供初始化和后续 change 事件复用。
  const updateMatches = (e: MediaQueryListEvent | MediaQueryList) => {
    matches.value = e.matches
  }

  onMounted(() => {
    if (typeof window === 'undefined') {
      return
    }

    mediaQuery = window.matchMedia(query)
    updateMatches(mediaQuery)
    mediaQuery.addEventListener('change', updateMatches)
  })

  onUnmounted(() => {
    if (mediaQuery) {
      mediaQuery.removeEventListener('change', updateMatches)
    }
  })

  return matches
}

/**
 * 检测是否为移动端:639px <= 视口宽带 < 640px (max-sm）
 */
export function useIsMobile() {
  return useMediaQuery(getMobileMediaQuery())
}

/** 检测是否为 Pad 布局：640px <= 视口宽度 < 1024px（sm、md）。 */
export function useIsTablet() {
  const layoutStore = useLayoutStore()
  const isSmUp = useMediaQuery(`(min-width: ${layoutStore.MOBILE_BREAKPOINT}px)`)
  const isDesktop = useIsDesktop()
  return computed(() => isSmUp.value && !isDesktop.value)
}

/** 检测是否为 PC 布局：视口宽度 >= 1024px（lg、xl、2xl）。 */
export function useIsDesktop() {
  const layoutStore = useLayoutStore()
  return useMediaQuery(`(min-width: ${layoutStore.PC_BREAKPOINT}px)`)
}
