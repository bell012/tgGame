<template>
  <Teleport to="body">
    <Transition
      name="auth-document"
      @before-enter="prepareEnter"
      @before-leave="freezeLeavingPage"
      @after-leave="finishLeave"
    >
      <div
        v-if="visible"
        class="auth-document-surface bg-bg-1 bg-[image:var(--auth-page-gradient)] z-[10000] w-full"
        :class="documentScroll ? 'relative min-h-dvh' : 'fixed inset-0 overflow-hidden'"
      >
        <div
          v-if="documentScroll"
          class="ios-status-bar-tint"
          :style="{ '--tint-color': statusBarColor || 'var(--color-background-level-1)' }"
          aria-hidden="true"
        />
        <slot :document-scroll="documentScroll" />
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLockState } from '@/composables/usePageScrollLock'
import { useThemeStore } from '@/stores/theme'
import { syncIdleStatusBarColor } from '@/utils/sheetStatusBar'

const props = defineProps<{ visible: boolean; panel: string }>()
const route = useRoute()
const isMobile = useIsMobile()
const pageLock = usePageScrollLockState()
const themeStore = useThemeStore()
const documentScroll = ref(false)
const statusBarColor = ref('')
let backgroundTop = 0
let backgroundPath = ''
let revision = 0
let leavingTop: number | undefined

const syncStatusBarColor = (variable: string) => {
  syncIdleStatusBarColor(
    getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  )
}

const getAuthStatusBarColor = () => {
  const base = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-background-level-1')
    .trim()
  const hex = /^#([\da-f]{6})$/i.exec(base)
  if (!hex) return base

  // 取下方径向渐变的顶部中点：距右侧圆心 50% 宽度，横向半径为 102.8%。
  // theme-color 仅接收实色，因此将该点的绿色透明度与当前主题底色合成。
  const alpha = 0.06 * (1 - 0.5 / 1.028)
  const channels = [35, 238, 136].map((channel, index) => {
    const background = Number.parseInt(hex[1].slice(index * 2, index * 2 + 2), 16)
    return Math.round(channel * alpha + background * (1 - alpha))
  })
  return `rgb(${channels.join(', ')})`
}

watch(
  [documentScroll, () => themeStore.theme],
  (_, __, onCleanup) => {
    if (!documentScroll.value) return
    statusBarColor.value = getAuthStatusBarColor()
    // 等主题 Store 的同步完成，沿用蒙层取色工具，关闭二级弹层后仍恢复认证页颜色。
    const timer = window.setTimeout(() => syncIdleStatusBarColor(statusBarColor.value), 0)
    onCleanup(() => window.clearTimeout(timer))
  },
  { flush: 'post' }
)

const openDocument = async () => {
  // 其他弹层仍持有锁时保留原来的固定层，解锁后再接管文档。
  if (!props.visible || documentScroll.value || pageLock.isLocked.value) return
  const currentRevision = ++revision
  backgroundTop = window.scrollY
  backgroundPath = route.fullPath
  document.body.style.setProperty('--auth-background-top', `${-backgroundTop}px`)
  document.body.classList.add('mobile-auth-document-active')
  documentScroll.value = true
  await nextTick()
  if (currentRevision === revision && props.visible)
    window.scrollTo({ top: 0, behavior: 'instant' })
}

const releaseDocument = async () => {
  if (!documentScroll.value) return
  const currentRevision = ++revision
  document.body.classList.remove('mobile-auth-document-active')
  document.body.style.removeProperty('--auth-background-top')
  documentScroll.value = false
  syncStatusBarColor('--color-background-level-2')
  // 关闭后紧接菜单等路由跳转时，守卫必须读取底页位置，而不是认证表单位置。
  if (isMobile.value && route.fullPath === backgroundPath && !pageLock.isLocked.value) {
    window.scrollTo({ top: backgroundTop, behavior: 'instant' })
  }
  await nextTick()
  if (
    currentRevision === revision &&
    isMobile.value &&
    route.fullPath === backgroundPath &&
    !pageLock.isLocked.value
  ) {
    window.scrollTo({ top: backgroundTop, behavior: 'instant' })
  }
}

const freezeLeavingPage = (element: Element) => {
  if (leavingTop === undefined || !(element instanceof HTMLElement)) return
  Object.assign(element.style, { position: 'fixed', top: `${-leavingTop}px`, width: '100%' })
}

const prepareEnter = (element: Element) => {
  leavingTop = undefined
  if (!(element instanceof HTMLElement)) return
  for (const property of ['position', 'top', 'width']) element.style.removeProperty(property)
}

const finishLeave = () => {
  if (!props.visible) void releaseDocument()
}

watch(
  () => props.visible,
  visible => {
    if (!visible && documentScroll.value) {
      leavingTop = pageLock.isLocked.value ? pageLock.scrollTop.value : window.scrollY
      void releaseDocument()
    }
  },
  { flush: 'sync' }
)

watch(
  [() => props.visible, pageLock.isLocked],
  () => {
    if (props.visible) void openDocument()
  },
  { immediate: true, flush: 'post' }
)

watch(
  () => props.panel,
  async () => {
    if (!props.visible || !documentScroll.value || pageLock.isLocked.value) return
    const currentRevision = ++revision
    await nextTick()
    if (currentRevision === revision && props.visible) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  },
  { flush: 'post' }
)

onBeforeUnmount(() => {
  void releaseDocument()
})
</script>

<style scoped>
.auth-document-surface {
  --auth-page-gradient: radial-gradient(
    102.8% 51.58% at 100% 0%,
    rgba(35, 238, 136, 0.06) 0%,
    rgba(35, 238, 136, 0) 100%
  );
}

/* 常态只由外层绘制一份渐变；滑动中的卡片保留不透明底色，避免文字互相透出。 */
.auth-document-surface :deep(.drawer-slide-enter-active),
.auth-document-surface :deep(.drawer-slide-leave-active) {
  background: var(--auth-page-gradient), var(--color-background-level-1, #242626);
}

/* 底页保留实例和布局尺寸，只退出文档流并隐藏，关闭认证页后恢复。 */
:global(body.mobile-auth-document-active #app) {
  position: fixed;
  top: var(--auth-background-top);
  width: 100%;
}

:global(body.mobile-auth-document-active #app),
:global(body.mobile-auth-document-active #app *),
:global(body.mobile-auth-document-active > [data-route-drawer]),
:global(body.mobile-auth-document-active > [data-route-drawer] *),
:global(body.mobile-auth-document-active > .bottom-tab-bar) {
  visibility: hidden !important;
}

:global(body.mobile-auth-document-active > [data-route-drawer]) {
  position: fixed !important;
  inset: 0;
}

:global(html:has(body.mobile-auth-document-active)) {
  overflow-x: clip;
}

:global(html:not(.ios-mask-status-active):has(body.mobile-auth-document-active)),
:global(html:not(.ios-mask-status-active) body.mobile-auth-document-active) {
  background-color: var(--color-background-level-1) !important;
}

.auth-document-leave-active {
  transition: opacity 0.3s ease;
}

.auth-document-leave-to {
  opacity: 0;
}
</style>
