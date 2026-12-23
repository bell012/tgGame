<template>
  <!-- 底部弹窗共用标题和关闭按钮，长记录与规则正文在内容区内滚动。 -->
  <Teleport to="body">
    <div class="fixed inset-0 z-[10010] flex items-end bg-mask-60-1" @click.self="emit('close')">
      <section
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        class="flex h-[min(424px,80dvh)] w-full flex-col rounded-t-[12px] bg-bg-1 pb-[max(env(safe-area-inset-bottom,0px),var(--app-shell-bottom-safe-offset,0px))] text-text-1"
      >
        <header
          class="relative flex h-12 shrink-0 items-center justify-center px-12 text-base font-bold"
        >
          {{ title }}
          <button
            type="button"
            :aria-label="t('referral.multi.rewards.close')"
            class="absolute right-[14px] top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md bg-opacity-10 text-text-1"
            @click="emit('close')"
          >
            <CloseIcon class="size-2.5 [&_path]:fill-current" aria-hidden="true" />
          </button>
        </header>
        <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-[14px] pb-[14px] pt-2.5">
          <slot />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import CloseIcon from '@/static/img/referral/multi/rewards/close-icon.svg?component'
import { useI18n } from 'vue-i18n'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>
