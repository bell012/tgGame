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
import { computed, nextTick, onMounted, onUnmounted, ref, toRef, watch } from 'vue'

const props = defineProps<{
  active: boolean
  downloadLogoUrl?: string
  downloadSiteName?: string
}>()

const isMobile = useIsMobile()
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 0)
const homeContentRight = ref<number | null>(null)
const verticalAnchorY = ref<number | null>(null)
const installVisible = ref(false)
const { open: openOnlineCustomer } = useOnlineCustomerService()

let homeResizeObserver: ResizeObserver | null = null
let measureRetryTimer: number | undefined

const measureHorizontalAnchor = () => {
  viewportWidth.value = window.innerWidth
  const home = document.querySelector<HTMLElement>('.home')
  homeContentRight.value = home ? home.getBoundingClientRect().right : null
}

/** H5：靠右偏下（Casino/Sports 大卡一带）；PC：首行 Slots 游戏列表。 */
const measureVerticalAnchor = () => {
  measureHorizontalAnchor()

  if (isMobile.value) {
    const featureRow = document.querySelector<HTMLElement>(
      '.home [data-home-floating-h5-anchor-part]'
    )
    const recentWins = document.querySelector<HTMLElement>('.home [data-home-floating-h5-anchor]')

    if (featureRow) {
      const rowRect = featureRow.getBoundingClientRect()
      const winsRect = recentWins?.getBoundingClientRect()
      const winsBottom = winsRect && winsRect.height > 0 ? winsRect.bottom : rowRect.top
      verticalAnchorY.value =
        winsBottom + (rowRect.bottom - winsBottom) * 0.76 + rowRect.height * 0.1
      return
    }

    if (recentWins) {
      const rect = recentWins.getBoundingClientRect()
      verticalAnchorY.value = rect.bottom - rect.height * 0.12
      return
    }

    verticalAnchorY.value = null
    return
  }

  const gameGrid = document.querySelector<HTMLElement>('.home .modules .snap-x')
  if (!gameGrid) {
    verticalAnchorY.value = null
    return
  }

  const rect = gameGrid.getBoundingClientRect()
  const rowBandHeight = Math.min(rect.height, 216)
  verticalAnchorY.value = rect.top + rowBandHeight / 2
}

const scheduleMeasureRetries = () => {
  if (measureRetryTimer) {
    window.clearTimeout(measureRetryTimer)
  }
  void nextTick(() => {
    measureVerticalAnchor()
    window.setTimeout(measureVerticalAnchor, 400)
    measureRetryTimer = window.setTimeout(measureVerticalAnchor, 1500)
  })
}

onMounted(() => {
  scheduleMeasureRetries()
  window.addEventListener('resize', measureVerticalAnchor)
  window.addEventListener('scroll', measureHorizontalAnchor, { passive: true })

  const home = document.querySelector<HTMLElement>('.home')
  if (home) {
    homeResizeObserver = new ResizeObserver(measureVerticalAnchor)
    homeResizeObserver.observe(home)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', measureVerticalAnchor)
  window.removeEventListener('scroll', measureHorizontalAnchor)
  homeResizeObserver?.disconnect()
  if (measureRetryTimer) {
    window.clearTimeout(measureRetryTimer)
  }
})

/** PC：贴在 .home 右外侧凹槽；H5：贴视口右侧（无凹槽，不能沿用 PC 大偏移否则会挤出屏外）。 */
const floatingPositionStyle = computed(() => {
  const iconWidth = isMobile.value ? 48 : 56
  const nudgeRightPx = 60
  const nudgeDownPx = isMobile.value ? 24 : 28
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

  const vertical: Record<string, string> =
    verticalAnchorY.value != null
      ? {
          top: `${verticalAnchorY.value + nudgeDownPx}px`,
          transform: 'translateY(-50%)'
        }
      : isMobile.value
        ? { bottom: 'calc(var(--mobile-bottom-tab-space) + 4rem)' }
        : { bottom: `${Math.max(8, 24 - nudgeDownPx)}px` }

  return {
    ...horizontal,
    ...vertical
  }
})

const enabled = toRef(props, 'active')
const { items } = useHomeFloatingContacts({ enabled })

watch(
  () => [props.active, items.value.length] as const,
  ([active]) => {
    if (active) {
      scheduleMeasureRetries()
    }
  }
)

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
