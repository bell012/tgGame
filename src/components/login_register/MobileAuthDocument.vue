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
        :style="resetPassword ? undefined : { '--auth-page-gradient': 'none' }"
        :class="documentScroll ? 'relative min-h-dvh' : 'fixed inset-0 overflow-hidden'"
      >
        <AuthStatusBar v-if="documentScroll" />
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
import AuthStatusBar from './AuthStatusBar.vue'

const props = defineProps<{ visible: boolean; panel: string; resetPassword: boolean }>()
const route = useRoute()
const isMobile = useIsMobile()
const pageLock = usePageScrollLockState()
const documentScroll = ref(false)
let backgroundTop = 0
let backgroundPath = ''
let revision = 0
let leavingTop: number | undefined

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
  color: var(--color-text-level-1);
  color-scheme: dark;
  --auth-page-gradient: radial-gradient(
    102.8% 51.58% at 100% 0%,
    rgba(35, 238, 136, 0.06) 0%,
    rgba(35, 238, 136, 0) 100%
  );
}

html.light .auth-document-surface {
  color-scheme: light;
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
