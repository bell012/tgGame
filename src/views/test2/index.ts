import { onMounted, onUnmounted, ref } from 'vue'
import { useIsDesktop, useIsMobile, useIsTablet } from '@/composables/useMediaQuery'

export function useResponsiveTestPage() {
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()
  const isDesktop = useIsDesktop()
  const viewportWidth = ref(typeof window === 'undefined' ? 0 : window.innerWidth)

  const updateViewportWidth = () => {
    viewportWidth.value = window.innerWidth
  }

  onMounted(() => window.addEventListener('resize', updateViewportWidth))
  onUnmounted(() => window.removeEventListener('resize', updateViewportWidth))

  return { isMobile, isTablet, isDesktop, viewportWidth }
}
