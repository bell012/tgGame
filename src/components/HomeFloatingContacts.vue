<template>
  <!-- 仅桌面端预留联系列，平板和手机直接悬浮在首页内容上。 -->
  <div
    v-if="active && items.length"
    :class="[
      overlay ? 'contents' : 'contact-column w-16 shrink-0',
      { 'with-notification-panel': notificationOpen }
    ]"
  >
    <Teleport to="body" :disabled="!isMobile">
      <div
        class="pointer-events-none fixed z-50 flex flex-col gap-2 sm:gap-3"
        :class="{ 'contact-overlay': overlay && !isMobile }"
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
    </Teleport>
  </div>
  <Teleport to="body">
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
import { useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import type { HomeFloatingContactView } from '@/composables/useHomeFloatingContacts'
import { handleHomeFloatingJump } from '@/utils/homeFloatingJump'
import { computed, ref, toRef } from 'vue'

const props = defineProps<{
  active: boolean
  notificationOpen: boolean
  downloadLogoUrl?: string
  downloadSiteName?: string
}>()

const isMobile = useIsMobile()
// 横屏 iPad 会超过 PC 断点，仍需覆盖游戏卡片。
const overlay = useMediaQuery('(max-width: 1023px), (any-pointer: coarse) and (max-width: 1400px)')
const installVisible = ref(false)
const { open: openOnlineCustomer } = useOnlineCustomerService()

const floatingPositionStyle = computed(() => {
  // 固定在视口 65% 处，矮屏上避开底部导航和安全区。
  const bottomSpace = isMobile.value ? 'var(--mobile-bottom-tab-space, 0px)' : '0px'
  return {
    right: isMobile.value ? '8px' : undefined,
    top: '65%',
    transform: `translateY(min(-50%, 35vh - 100% - ${bottomSpace} - 8px))`,
    maxHeight: `calc(100vh - ${bottomSpace} - 16px)`
  }
})

const enabled = toRef(props, 'active')
const { items } = useHomeFloatingContacts({ enabled })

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

<style scoped>
.contact-overlay {
  right: calc(14px + var(--panel-space, 0%));
}

.contact-column {
  /* 将居中主体右侧的留白移到按钮外侧，保留原有列宽和主体位置。 */
  /* 0% 避免构建时被转成无单位的 0。另扣除首页卡片容器的 14px 内边距。 */
  --content-gutter: calc(14px + max(0%, (100% - 1248px - 80px - var(--panel-space, 0%)) / 2));
  margin-left: calc(-1 * var(--content-gutter));
  margin-right: var(--content-gutter);
}

.with-notification-panel {
  --panel-space: 328px;
}
</style>
