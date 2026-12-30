import {
  computed,
  onActivated,
  onDeactivated,
  ref,
  shallowRef,
  watch,
  type CSSProperties
} from 'vue'
import { isAppShell } from '@/utils/app-shell'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'
import { useIsMobile } from './useMediaQuery'
import { usePageScrollLock } from './usePageScrollLock'

export const isIosWebBrowser = () => getWebRuntimeEnvironment() === 'ios-web' && !isAppShell()

/** iOS 浏览器中，全屏弹层随文档定位，背景覆盖到工具栏下方。 */
export function useIosFullscreenOverlay(
  visible: () => boolean,
  nested?: () => boolean,
  preventTouchMove = false
) {
  const isMobile = useIsMobile()
  const active = ref(true)
  const enabled = computed(() => active.value && visible() && isMobile.value && isIosWebBrowser())
  onDeactivated(() => {
    active.value = false
  })
  onActivated(() => {
    active.value = true
  })
  usePageScrollLock(enabled, { rootOnly: true, preventTouchMove })

  const style = shallowRef<CSSProperties>()
  watch(
    [enabled, () => nested?.() ?? false],
    ([open, embedded], _, onCleanup) => {
      if (!open) {
        style.value = undefined
        return
      }
      const update = () => {
        const height = `max(100vh, ${window.screen.height}px)`
        style.value = {
          position: 'absolute',
          inset: `${embedded ? 0 : Math.max(0, window.scrollY)}px 0 auto`,
          height,
          '--ios-overlay-tail': `max(0px, calc(${height} - 100dvh))`
        }
      }
      update()
      window.addEventListener('resize', update)
      if (!embedded) window.addEventListener('scroll', update)
      onCleanup(() => {
        window.removeEventListener('resize', update)
        window.removeEventListener('scroll', update)
      })
    },
    { immediate: true, flush: 'sync' }
  )
  return style
}

/** 退场结束后再释放文档定位和滚动锁，重新打开时忽略上一次的退场回调。 */
export function useIosTransitionOverlay(
  visible: () => boolean,
  enabled: () => boolean = () => true,
  nested?: () => boolean
) {
  const rendered = ref(visible())
  watch(visible, open => {
    if (open) rendered.value = true
  })
  const overlayStyle = useIosFullscreenOverlay(
    () => (visible() || rendered.value) && enabled(),
    nested,
    true
  )
  const afterLeave = () => {
    if (!visible()) rendered.value = false
  }
  return { overlayStyle, afterLeave }
}
