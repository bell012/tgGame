<template>
  <!-- app 下载弹窗 -->
  <div
    class="fixed left-0 right-0 top-[var(--app-shell-top-safe-offset)] z-[51] flex h-[var(--home-download-bar-height)] items-center bg-bg-1 bg-[linear-gradient(var(--color-theme-level-3),var(--color-theme-level-3))] px-[14px]"
  >
    <img :src="logoUrl" :alt="siteName" class="h-[40px] w-[40px] shrink-0 rounded-[12px]" />
    <div class="ml-[8px] min-w-0 flex-1">
      <div class="truncate text-[15px] font-[700] text-text-1">{{ siteName }}</div>
      <RatingIcon class="mt-[2px] h-[14px] w-[69px]" aria-hidden="true" />
    </div>
    <button
      type="button"
      class="shrink-0 rounded-full bg-theme-primary h-[32px] px-[20px] text-[13px] font-[600] text-text-4"
      @click="handleDownload"
    >
      {{ t('home_download_bar.download') }}
    </button>
    <button
      type="button"
      class="ml-[14px] flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] bg-opacity-10"
      :aria-label="t('home_download_bar.close')"
      @click="$emit('close')"
    >
      <CloseIcon class="h-2.5 w-2.5 text-icon-1" />
    </button>
    <AppInstallSheet v-model="installVisible" :logo-url="logoUrl" :site-name="siteName" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInstallSheet from '@/components/AppInstallSheet.vue'
import RatingIcon from '@/static/svg/app_download/download_icon1.svg?skipsvgo'
import CloseIcon from '@/static/svg/close.svg?component'

defineProps<{ logoUrl: string; siteName: string }>()
defineEmits<{ close: [] }>()
const { t } = useI18n()
const installVisible = ref(false)

const handleDownload = () => {
  installVisible.value = true
}
</script>
