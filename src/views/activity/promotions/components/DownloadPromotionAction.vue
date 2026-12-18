<template>
  <div
    :class="
      isDesktop
        ? 'flex items-center gap-3 text-[1.7cqw]'
        : 'flex flex-col items-center gap-2.5 text-xs'
    "
  >
    <button
      type="button"
      class="bg-theme-primary px-4 font-bold text-text-4"
      :class="
        isDesktop
          ? 'h-[3.9cqw] min-w-[11.6cqw] shrink-0 rounded-full text-[1.5cqw]'
          : 'h-10 w-full rounded-lg text-sm'
      "
      @click="installVisible = true"
    >
      {{ t('activityPromotions.download.downloadNow') }}
    </button>
    <span :class="isDesktop ? 'text-white/90' : 'text-text-2'">
      {{ t('activityPromotions.download.supportedPlatforms') }}
    </span>
  </div>
  <AppInstallSheet v-model="installVisible" :logo-url="logoUrl" :site-name="siteName" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInstallSheet from '@/components/AppInstallSheet.vue'
import fallbackLogo from '@/static/img/home/logo_h5.png'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { resolveGameImageUrl } from '@/utils/image'

defineProps<{ isDesktop: boolean }>()
const { t, locale } = useI18n()
const siteConfigStore = useSiteConfigStore()
const installVisible = ref(false)
const siteLanguage = computed(() => siteConfigStore.getSiteLanguageConfig(4, locale.value))
const siteName = computed(() => siteLanguage.value?.siteName?.trim() || 'TG Game')
const logoUrl = computed(() => resolveGameImageUrl(siteLanguage.value?.siteLogoUrl) || fallbackLogo)
</script>
