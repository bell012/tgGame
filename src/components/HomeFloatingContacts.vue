<template>
  <!-- PC 在主内容旁占一列，fixed 沿用该列的水平位置。H5 仍挂到 body。 -->
  <div
    v-if="active && (items.length || promotions.length)"
    class="contents sm:block sm:w-16 sm:shrink-0"
    :class="{ 'contact-column': !isMobile, 'with-notification-panel': notificationOpen }"
  >
    <Teleport to="body" :disabled="!isMobile">
      <div
        class="pointer-events-none fixed z-50 flex w-12 flex-col items-center gap-2 sm:w-14 sm:gap-3"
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
        <HomeFloatingPromotion
          v-if="promotions.length"
          :items="promotions"
          :is-mobile="isMobile"
          @select="openPromotion"
          @close="closePromotion"
          @image-error="markImageFailed"
        />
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
import HomeFloatingPromotion from '@/components/HomeFloatingPromotion.vue'
import { useHomeFloatingContacts } from '@/composables/useHomeFloatingContacts'
import { useHomeFloatingPromotions } from '@/composables/useHomeFloatingPromotions'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import type { HomeFloatingContactView } from '@/composables/useHomeFloatingContacts'
import { handleHomeFloatingJump } from '@/utils/homeFloatingJump'
import { usePromotionsStore } from '@/stores/promotions'
import { navigateTo } from '@/utils/router'
import {
  PROMOTION_COMPREHENSIVE_GROUP_CODE,
  resolvePromotionActivityGroupRouteKey,
  type HomePromotionEntry
} from '@/views/activity/promotions/shared'
import { computed, ref, toRef } from 'vue'

const props = defineProps<{
  active: boolean
  notificationOpen: boolean
  downloadLogoUrl?: string
  downloadSiteName?: string
}>()

const isMobile = useIsMobile()
const installVisible = ref(false)
const { open: openOnlineCustomer } = useOnlineCustomerService()
const promotionsStore = usePromotionsStore()
const {
  items: promotions,
  close: closePromotion,
  markImageFailed
} = useHomeFloatingPromotions(isMobile)

const floatingPositionStyle = computed(() => {
  // 固定在视口 65% 处，矮屏上避开底部导航和安全区。
  const bottomSpace = isMobile.value ? 'var(--mobile-bottom-tab-space, 0px)' : '0px'
  return {
    right: isMobile.value ? (promotions.value.length ? '18px' : '8px') : undefined,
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

const openPromotion = ({ activity }: HomePromotionEntry) => {
  if (!props.active || activity.rowId == null) return
  promotionsStore.saveActivityItem(activity)
  const groupCode =
    resolvePromotionActivityGroupRouteKey(activity, promotionsStore.groups) ||
    PROMOTION_COMPREHENSIVE_GROUP_CODE
  void navigateTo(`/promotions/${groupCode}/${activity.rowId}`)
}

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
