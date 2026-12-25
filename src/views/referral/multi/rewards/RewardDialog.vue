<template>
  <!-- PC 居中与 H5 底部弹窗共用内容区域，长记录和规则可滚动。 -->
  <Teleport to="body">
    <Transition name="reward-sheet" :css="!desktop">
      <div
        v-if="visible"
        class="fixed inset-0 z-[10010] flex justify-center bg-mask-60-1"
        :class="desktop ? 'items-center p-4' : 'items-end overflow-hidden'"
        @click.self="emit('close')"
      >
        <section
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          class="flex w-full flex-col bg-bg-1 text-text-1"
          :class="
            desktop
              ? 'h-[704px] max-h-full max-w-[480px] overflow-hidden rounded-lg'
              : 'h-[min(424px,80dvh)] rounded-t-[12px] pb-[max(env(safe-area-inset-bottom,0px),var(--app-shell-bottom-safe-offset,0px))]'
          "
        >
          <header
            class="relative flex shrink-0 items-center justify-center px-12 text-base font-bold"
            :class="desktop ? 'h-14 bg-bg-2' : 'h-12'"
          >
            {{ title }}
            <button
              type="button"
              :aria-label="t('referral.multi.rewards.close')"
              class="absolute top-1/2 flex -translate-y-1/2 items-center justify-center bg-opacity-10 text-text-1"
              :class="desktop ? 'right-4 size-6 rounded' : 'right-[14px] size-7 rounded-md'"
              @click="emit('close')"
            >
              <PcCloseIcon v-if="desktop" class="[&_path]:fill-current" aria-hidden="true" />
              <CloseIcon v-else class="size-2.5 [&_path]:fill-current" aria-hidden="true" />
            </button>
          </header>
          <div
            class="flex min-h-0 flex-1 flex-col overflow-y-auto"
            :class="desktop ? 'p-4' : 'px-[14px] pb-[14px] pt-2.5'"
          >
            <slot />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import CloseIcon from '@/static/img/referral/multi/rewards/close-icon.svg?component'
import PcCloseIcon from '@/static/img/referral/multi/rewards/pc-close-icon.svg?component'
import { useI18n } from 'vue-i18n'

defineProps<{ title: string; desktop: boolean; visible: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .reward-sheet-enter-active,
  .reward-sheet-leave-active {
    transition: opacity 250ms ease;
  }

  .reward-sheet-enter-active > section,
  .reward-sheet-leave-active > section {
    transition: transform 250ms ease;
  }

  .reward-sheet-enter-from,
  .reward-sheet-leave-to {
    opacity: 0;
  }

  .reward-sheet-enter-from > section,
  .reward-sheet-leave-to > section {
    transform: translateY(100%);
  }

  .reward-sheet-leave-active {
    touch-action: none;
  }
}
</style>
