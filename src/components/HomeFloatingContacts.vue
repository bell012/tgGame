<template>
  <Teleport to="body">
    <div
      v-if="items.length"
      class="pointer-events-none fixed z-50 flex flex-col gap-2 sm:gap-3"
      :style="floatingPositionStyle"
    >
      <button
        v-for="item in items"
        :key="item.rowId"
        type="button"
        class="pointer-events-auto flex size-12 items-center justify-center border-0 bg-transparent p-0 sm:size-14"
        :aria-label="item.label"
        @click="handleClick(item)"
      >
        <img
          :src="item.iconUrl"
          :alt="item.label"
          class="size-full object-contain"
          loading="lazy"
          draggable="false"
        />
      </button>
    </div>
    <AppInstallSheet
      v-if="installSheetReady && downloadLogoUrl && downloadSiteName"
      v-model="installVisible"
      :logo-url="downloadLogoUrl"
      :site-name="downloadSiteName"
    />
  </Teleport>
</template>

<script setup lang="ts">
import AppInstallSheet from '@/components/AppInstallSheet.vue'
import { useHomeFloatingContacts } from '@/composables/useHomeFloatingContacts'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import type { HomeFloatingContactView } from '@/composables/useHomeFloatingContacts'
import { handleHomeFloatingJump } from '@/utils/homeFloatingJump'
import { computed, onMounted, onUnmounted, ref, toRef, watch } from 'vue'

const props = defineProps<{
  active: boolean
  downloadLogoUrl?: string
  downloadSiteName?: string
}>()

const isMobile = useIsMobile()
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 0)
const homeContentRight = ref<number | null>(null)
const installVisible = ref(false)
const { open: openOnlineCustomer } = useOnlineCustomerService()

let homeResizeObserver: ResizeObserver | null = null

const measureHorizontalAnchor = () => {
  if (isMobile.value || !props.active) return
  viewportWidth.value = window.innerWidth
  const home = document.querySelector<HTMLElement>('.home')
  homeContentRight.value = home ? home.getBoundingClientRect().right : null
}

onMounted(() => {
  measureHorizontalAnchor()
  window.addEventListener('resize', measureHorizontalAnchor)
  window.addEventListener('scroll', measureHorizontalAnchor, { passive: true })

  const home = document.querySelector<HTMLElement>('.home')
  if (home) {
    homeResizeObserver = new ResizeObserver(measureHorizontalAnchor)
    homeResizeObserver.observe(home)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', measureHorizontalAnchor)
  window.removeEventListener('scroll', measureHorizontalAnchor)
  homeResizeObserver?.disconnect()
})

/** PC：贴在 .home 右外侧凹槽；H5：贴视口右侧（无凹槽，不能沿用 PC 大偏移否则会挤出屏外）。 */
const floatingPositionStyle = computed(() => {
  const iconWidth = isMobile.value ? 48 : 56
  const nudgeRightPx = 60
  const contentRight = homeContentRight.value
  const horizontal: Record<string, string> = {}

  if (isMobile.value) {
    horizontal.right = '8px'
  } else if (contentRight != null) {
    const outsideGutter = viewportWidth.value - contentRight
    if (outsideGutter >= iconWidth * 0.4) {
      horizontal.right = `${Math.max(8, outsideGutter - 2 - nudgeRightPx)}px`
    } else {
      const maxLeft = viewportWidth.value - iconWidth - 8
      horizontal.left = `${Math.max(8, Math.min(maxLeft, contentRight - iconWidth - 8 + nudgeRightPx))}px`
    }
  } else {
    horizontal.right = '16px'
  }

  // 固定在视口 65% 处，矮屏上避开底部导航和安全区。
  const bottomSpace = isMobile.value ? 'var(--mobile-bottom-tab-space, 0px)' : '0px'
  return {
    ...horizontal,
    top: '65%',
    transform: `translateY(min(-50%, 35vh - 100% - ${bottomSpace} - 8px))`,
    maxHeight: `calc(100vh - ${bottomSpace} - 16px)`
  }
})

const enabled = toRef(props, 'active')
const { items } = useHomeFloatingContacts({ enabled })

watch([enabled, () => items.value.length, isMobile], measureHorizontalAnchor, { flush: 'post' })

const installSheetReady = computed(
  () => Boolean(props.downloadLogoUrl?.trim()) && Boolean(props.downloadSiteName?.trim())
)

const handleClick = (item: HomeFloatingContactView) => {
  handleHomeFloatingJump(item, {
    isMobile: isMobile.value,
    openOnlineCustomer,
    openAppInstall: () => {
      if (!installSheetReady.value) {
        return
      }
      installVisible.value = true
    }
  })
}
</script>
