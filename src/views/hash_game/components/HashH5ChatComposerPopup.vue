<template>
  <Teleport to="body">
    <Transition name="hash-chat-popup">
      <div
        v-if="visible"
        class="fixed inset-0 z-[1100] flex items-end bg-mask-60-1"
        @click.self="emit('close')"
        @keydown.esc.stop="emit('close')"
      >
        <section
          class="flex h-[calc(512px+env(safe-area-inset-bottom,0px))] max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-xl bg-bg-1 pb-[env(safe-area-inset-bottom,0px)] font-inter"
          role="dialog"
          aria-modal="true"
          :aria-label="t('hashGame.chatSendEmoji')"
        >
          <header
            class="relative flex h-12 shrink-0 items-center justify-center px-12"
          >
            <h2
              class="text-center text-base font-bold leading-tight text-text-1"
            >
              {{ t('hashGame.chatSendEmoji') }}
            </h2>
            <button
              type="button"
              class="absolute right-3.5 grid size-7 place-items-center rounded-md bg-opacity-10 text-[24px] leading-none text-text-1"
              :aria-label="t('common.close')"
              @click="emit('close')"
            >
              ×
            </button>
          </header>
          <div
            class="flex min-h-0 flex-1 flex-col gap-2.5 px-3.5 pb-[clamp(6px,4dvh,28px)] pt-2.5"
          >
            <p class="text-xs font-bold leading-[14px] text-text-2">
              {{ t('hashGame.chatTapToSendEmoji') }}
            </p>
            <HashChatEmojiGrid
              variant="h5"
              class="flex-1"
              :disabled="disabled"
              @select="emit('send', $event)"
            />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { HashChatEmojiId } from '../chat/emojis'
import HashChatEmojiGrid from './HashChatEmojiGrid.vue'

defineProps<{ visible: boolean; disabled: boolean }>()
const emit = defineEmits<{ close: []; send: [id: HashChatEmojiId] }>()
const { t } = useI18n()
</script>

<style scoped>
.hash-chat-popup-enter-active > section,
.hash-chat-popup-leave-active > section {
  transition: transform 220ms ease;
}

.hash-chat-popup-enter-from > section,
.hash-chat-popup-leave-to > section {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .hash-chat-popup-enter-active > section,
  .hash-chat-popup-leave-active > section {
    transition: none;
  }
}
</style>
