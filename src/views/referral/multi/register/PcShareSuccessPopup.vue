<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-[110] flex items-center justify-center bg-mask-60-1 p-4"
    @click.self="emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pc-share-title"
      class="max-h-full w-full max-w-[400px] overflow-y-auto rounded-2xl [overflow-wrap:anywhere] bg-bg-1 px-8 py-6 text-text-1"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 id="pc-share-title" class="min-w-0 text-xl font-bold">
          {{ t('referral.multi.register.share')
          }}<span v-if="channelName"> · {{ channelName }}</span>
        </h2>
        <button
          type="button"
          class="flex size-6 shrink-0 items-center justify-center rounded-[4px] bg-opacity-10"
          :aria-label="t('referral.closeDialog')"
          @click="emit('close')"
        >
          <img :src="closeIcon" alt="" class="size-3" />
        </button>
      </div>
      <div class="mt-6 flex flex-col items-center text-center">
        <img :src="successIcon" alt="" class="size-[81px]" />
        <h3 class="mt-4 text-lg font-bold text-theme-primary">
          {{ t('referral.multi.register.pcShareCopied') }}
        </h3>
        <p class="mt-2 text-base">
          {{ t('referral.multi.register.shareHint') }}
        </p>
      </div>
      <button
        type="button"
        class="mt-6 min-h-12 w-full px-3 py-2 rounded-[8px] bg-theme-primary text-sm font-bold text-text-4"
        @click="emit('close')"
      >
        {{ t('referral.multi.register.confirm') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import closeIcon from '@/static/svg/referral/multi/pc-close.svg?url'
import successIcon from '@/static/svg/referral/multi/pc-share-success.svg?url'
import { useI18n } from 'vue-i18n'

defineProps<{ visible: boolean; channelName: string }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>
