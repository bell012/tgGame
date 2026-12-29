<template>
  <div
    ref="root"
    class="pointer-events-none relative flex justify-end font-inter"
    @keydown.esc.stop="open = false"
  >
    <button
      type="button"
      class="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-[10px] bg-bg-3 disabled:cursor-not-allowed disabled:opacity-40"
      :aria-label="t('hashGame.chatSendEmoji')"
      :aria-expanded="open"
      :disabled="!available"
      @click="open = !open"
    >
      <img :src="phrasesIcon" alt="" class="size-6" />
    </button>

    <Transition name="hash-pc-panel">
      <section
        v-if="open"
        class="pointer-events-auto absolute bottom-[calc(100%+8px)] left-1/2 z-10 flex h-[367px] w-full max-w-[380px] -translate-x-1/2 flex-col gap-3 rounded-xl bg-bg-3 p-3 shadow-[0_4px_10px_#0000000f]"
        :aria-label="t('hashGame.chatSendEmoji')"
      >
        <p class="shrink-0 text-xs leading-[14px] text-text-2">
          {{ t('hashGame.chatTapToSendEmoji') }}
        </p>
        <HashChatEmojiGrid
          variant="pc"
          class="flex-1"
          :disabled="busy || !available"
          @select="send"
        />
      </section>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import phrasesIcon from '@/static/svg/hash_game/liaotian.svg?url'

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HashChatEmojiId } from '../chat/emojis'
import { useHashChatEmojiSend } from '../chat/useHashChatEmojiSend'
import HashChatEmojiGrid from './HashChatEmojiGrid.vue'

const props = defineProps<{ gameCode: string; enabled: boolean }>()
const emit = defineEmits<{ sent: [] }>()
const { t } = useI18n()
const root = ref<HTMLElement | null>(null)
const open = ref(false)
const available = computed(() => !!props.gameCode && props.enabled)
const { busy, sendEmoji } = useHashChatEmojiSend(
  () => props.gameCode,
  () => available.value
)

async function send(id: HashChatEmojiId) {
  if (await sendEmoji(id)) {
    open.value = false
    emit('sent')
  }
}

function closeOutside(event: PointerEvent) {
  if (root.value && !event.composedPath().includes(root.value)) open.value = false
}

watch([() => props.gameCode, available], () => {
  open.value = false
})
onMounted(() => document.addEventListener('pointerdown', closeOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOutside))
</script>

<style scoped>
.hash-pc-panel-enter-active,
.hash-pc-panel-leave-active {
  transition: opacity 180ms ease;
}

.hash-pc-panel-enter-from,
.hash-pc-panel-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .hash-pc-panel-enter-active,
  .hash-pc-panel-leave-active {
    transition: none;
  }
}
</style>
