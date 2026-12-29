<template>
  <!-- app 下载弹窗 -->
  <div
    class="fixed left-0 right-0 top-[var(--app-shell-top-safe-offset)] z-[51] flex h-[var(--home-download-bar-height)] items-center"
  >
    <button
      type="button"
      class="h-[60px] w-full min-w-0"
      :aria-label="t('home_download_bar.download')"
      @click="handleDownload"
    >
      <img :src="logoUrl" :alt="siteName" class="h-full w-full object-fill" />
    </button>
    <button
      type="button"
      class="absolute right-[14px] top-1/2 z-10 flex h-[20px] w-[20px] -translate-y-1/2 items-center justify-center rounded-[6px] bg-opacity-10"
      :aria-label="t('home_download_bar.close')"
      @click.stop="$emit('close')"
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
import CloseIcon from '@/static/svg/close.svg?component'

defineProps<{ logoUrl: string; siteName: string }>()
defineEmits<{ close: [] }>()
const { t } = useI18n()
const installVisible = ref(false)

const handleDownload = () => {
  installVisible.value = true
}
</script>
