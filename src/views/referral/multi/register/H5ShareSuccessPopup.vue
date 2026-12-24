<template>
  <!-- 复制邀请链接成功后提示用户粘贴分享。 -->
  <div
    v-if="visible"
    class="fixed inset-0 z-[110] flex items-end bg-black/70 sm:items-center sm:justify-center"
    @click.self="emit('update:visible', false)"
  >
    <div
      role="dialog"
      aria-modal="true"
      class="w-full rounded-t-[16px] bg-bg-1 px-[14px] pb-[42px] pt-4 text-center sm:max-w-[440px] sm:rounded-[16px]"
    >
      <div class="relative text-base font-bold">
        {{ t('referral.multi.register.share')
        }}<button
          type="button"
          class="absolute right-0 top-0 flex size-[30px] items-center justify-center rounded-[7px] bg-bg-3"
          @click="emit('update:visible', false)"
        >
          <img :src="closeIcon" alt="" class="size-[12px]" />
        </button>
      </div>
      <img :src="successIcon" alt="" class="mx-auto mt-9 size-[64px]" />
      <h2 class="mt-4 text-base font-bold text-theme-primary">
        {{ t('referral.multi.register.linkCopied') }}
      </h2>
      <p class="mx-auto mt-2 max-w-[330px] text-sm leading-5 text-text-2">
        {{ t('referral.multi.register.shareHint') }}
      </p>
      <button
        type="button"
        class="mt-7 h-[42px] w-[210px] rounded-[8px] bg-theme-primary font-bold text-text-4"
        @click="emit('update:visible', false)"
      >
        {{ t('referral.multi.register.confirm') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import closeIcon from '@/static/img/referral/multi/register/close.svg?url'
import successIcon from '@/static/img/referral/multi/register/success.svg?url'
import { useI18n } from 'vue-i18n'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'update:visible': [value: boolean] }>()
const { t } = useI18n()
</script>
