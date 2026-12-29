import type { Router } from 'vue-router'
import { reactive } from 'vue'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { createPopupId } from './popupSession'

// 模块状态在组件重新挂载后仍然保留；整页刷新时会重新初始化。
// 公共访问标识驱动各弹窗检查；首页语言切换和组件重挂载沿用同一次访问。
export const homePopVisitState = reactive({
  hasShown: false,
  id: '',
  isHome: false,
  overlayVersion: 0
})

const beginVisit = () => {
  homePopVisitState.id = createPopupId()
  homePopVisitState.hasShown = false
}

export const initHomePopupVisits = (router: Router) => {
  let homeBehindDesktopOverlay = false
  const removeHomePopRouteGuard = router.afterEach((to, from, failure) => {
    if (failure) return

    const isHome = to.name === 'Home' || to.name === 'LocaleHome'
    const desktopViewport = !isMobileViewport()
    if (desktopViewport && to.meta.desktopOverlay === true) {
      // PC 客服覆盖原页面。直达客服地址时，首页是抽屉背后的默认页面。
      if (homePopVisitState.isHome || !from.matched.length) {
        homeBehindDesktopOverlay = true
        homePopVisitState.overlayVersion++
      }
      if (homeBehindDesktopOverlay) {
        homePopVisitState.isHome = false
        return
      }
    }

    if (isHome && !homePopVisitState.isHome && !(desktopViewport && homeBehindDesktopOverlay)) {
      beginVisit()
    }
    homeBehindDesktopOverlay = false
    homePopVisitState.isHome = isHome
    if (!isHome) {
      homePopVisitState.hasShown = false
    }
  })

  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted && homePopVisitState.isHome) beginVisit()
  }
  window.addEventListener('pageshow', handlePageShow)

  // 开发环境热更新时移除旧监听，避免重复注册路由钩子。
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      removeHomePopRouteGuard()
      window.removeEventListener('pageshow', handlePageShow)
    })
  }
}
