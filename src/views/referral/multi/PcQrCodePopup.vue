<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-[110] flex items-center justify-center bg-mask-60-1 p-4"
    @click.self="emit('close')"
  >
    <section
      role="dialog"
      aria-modal="true"
      :aria-label="t('referral.myQrCodeTitle')"
      class="w-[464px] max-w-full rounded-[24px] bg-bg-1 p-8 text-text-1"
    >
      <header class="flex items-center justify-between">
        <h2 class="text-xl font-bold">{{ t('referral.myQrCodeTitle') }}</h2>
        <button
          type="button"
          class="flex size-6 items-center justify-center rounded-[4px] bg-opacity-10"
          :aria-label="t('referral.closeDialog')"
          @click="emit('close')"
        >
          <img :src="closeIcon" alt="" class="size-3" />
        </button>
      </header>
      <div class="flex justify-center pb-8 pt-8">
        <div class="flex size-[280px] items-center justify-center rounded-[23px] bg-opacity-6">
          <img
            v-if="qrCodeUrl"
            :src="qrCodeUrl"
            :alt="t('referral.multi.qrCode')"
            class="size-[226px]"
          />
        </div>
      </div>
      <button
        type="button"
        class="h-[49px] w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4"
        @click="emit('save')"
      >
        {{ t('referral.saveQrCode') }}
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import closeIcon from '@/static/svg/referral/multi/pc-close.svg?url'
import { useI18n } from 'vue-i18n'

defineProps<{ visible: boolean; qrCodeUrl: string }>()
const emit = defineEmits<{ close: []; save: [] }>()
const { t } = useI18n()
</script>
