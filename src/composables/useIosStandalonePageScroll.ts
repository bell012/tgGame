import { computed, onBeforeUnmount, watch } from 'vue'
import { useIsMobile } from './useMediaQuery'
import { isIosWebBrowser } from './useIosFullscreenOverlay'

// 独立路由没有 MainLayout，由页面自身持有根文档滚动锁。
const owners = new Set<symbol>()

export function useIosStandalonePageScroll() {
  const isMobile = useIsMobile()
  const enabled = computed(() => isMobile.value && isIosWebBrowser())
  const owner = Symbol('ios-standalone-scroll')
  const update = (active: boolean) => {
    if (active) owners.add(owner)
    else owners.delete(owner)
    document.documentElement.classList.toggle('ios-standalone-scroll-open', owners.size > 0)
  }
  watch(enabled, update, { immediate: true, flush: 'sync' })
  onBeforeUnmount(() => update(false))
  return enabled
}
