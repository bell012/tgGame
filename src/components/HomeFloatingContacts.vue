<template>
  <Teleport to="body">
    <div
      v-if="items.length"
      class="home-floating-contacts pointer-events-none fixed z-50 flex flex-col gap-2 sm:gap-3"
      :class="isMobile ? 'home-floating-contacts--mobile' : 'home-floating-contacts--desktop'"
    >
      <button
        v-for="item in items"
        :key="item.rowId"
        type="button"
        class="home-floating-contacts__button pointer-events-auto flex size-12 items-center justify-center overflow-hidden rounded-full bg-bg-2 sm:size-14"
        :aria-label="item.label"
        @click="handleClick(item)"
      >
        <img :src="item.iconUrl" :alt="item.label" class="size-full object-cover" loading="lazy" />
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
import { computed, ref, toRef } from 'vue'

const props = defineProps<{
  active: boolean
  downloadLogoUrl?: string
  downloadSiteName?: string
}>()

const isMobile = useIsMobile()
const installVisible = ref(false)
const { open: openOnlineCustomer } = useOnlineCustomerService()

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
.home-floating-contacts--mobile {
  right: 8px;
  bottom: calc(
    var(--mobile-bottom-tab-offset, 0px) + var(--mobile-bottom-tab-height, 49px) + 12px +
      env(safe-area-inset-bottom, 0px)
  );
}

.home-floating-contacts--desktop {
  right: 16px;
  top: 50%;
  transform: translateY(-40%);
}

.home-floating-contacts__button {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
}
</style>
