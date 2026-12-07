<template>
  <div ref="root" class="hash-pc-composer shrink-0" @keydown.esc="panel = null">
    <div class="flex items-end gap-[10px]">
      <div
        class="relative min-w-0 flex-1 rounded-[10px] bg-bg-3 px-[12px] py-[10px]"
        :class="
          config?.unlocked && !errorMessage ? 'min-h-[44px]' : 'min-h-[89px]'
        "
      >
        <div
          v-if="errorMessage"
          class="flex min-h-[69px] items-center gap-[10px]"
        >
          <p class="m-0 min-w-0 flex-1 text-[13px] leading-[18px] text-text-2">
            {{ errorMessage }}
          </p>
          <button
            type="button"
            class="shrink-0 text-[12px] font-bold text-text-3"
            :aria-disabled="true"
            @click="showConfigError"
          >
            {{ t('hashGame.chatSend') }}
          </button>
        </div>
        <form
          v-else-if="config?.unlocked"
          class="flex items-center gap-2"
          @submit.prevent="sendDraft"
        >
          <input
            v-model="draft"
            :aria-label="t('hashGame.chatInput')"
            :placeholder="t('hashGame.chatInputPlaceholder')"
            :maxlength="config.lengthLimit"
            class="min-w-0 flex-1 bg-transparent text-[14px] text-text-1 outline-none placeholder:text-text-3"
            @keydown.enter="onEnter"
          />
          <button
            type="button"
            class="disabled:cursor-not-allowed disabled:opacity-40"
            :aria-label="t('hashGame.chatEmoji')"
            :aria-expanded="panel === 'emoji'"
            :disabled="!config || !!errorMessage"
            @click="toggle('emoji')"
          >
            <img :src="emojiIcon" alt="" class="size-[24px]" />
          </button>
          <!-- <button
            type="submit"
            :disabled="!draft.trim() || busy"
            class="text-[12px] font-bold text-theme-primary disabled:opacity-40"
          >
            {{ t('hashGame.chatSend') }}
          </button> -->
        </form>
        <template v-else>
          <div class="flex items-center gap-[10px] pr-[20px]">
            <img :src="lockIcon" alt="" class="size-[36px] shrink-0" />
            <div class="min-w-0">
              <p class="m-0 text-[14px] font-bold text-text-1">
                {{ t('hashGame.chatUnlockCustom') }}
              </p>
              <p class="m-0 mt-1 text-[12px] leading-[15px] text-text-2">
                {{
                  config?.unlockMode === 'amount'
                    ? t('hashGame.chatUnlockAmountHint', {
                        amount: config.unlockAmount
                      })
                    : t('hashGame.chatUnlockHint')
                }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="absolute bottom-[10px] right-[12px] disabled:cursor-not-allowed disabled:opacity-40"
            :aria-label="t('hashGame.chatEmoji')"
            :aria-expanded="panel === 'emoji'"
            :disabled="!config || !!errorMessage"
            @click="toggle('emoji')"
          >
            <img :src="emojiIcon" alt="" class="size-[24px]" />
          </button>
        </template>
      </div>
      <button
        type="button"
        class="grid size-[44px] shrink-0 place-items-center rounded-[10px] bg-bg-3 disabled:cursor-not-allowed disabled:opacity-40"
        :aria-label="t('hashGame.chatCommonExpressions')"
        :aria-expanded="panel === 'phrases'"
        :disabled="!config || !!errorMessage"
        @click="toggle('phrases')"
      >
        <img :src="phrasesIcon" alt="" class="size-[22px]" />
      </button>
    </div>
    <Transition name="hash-pc-panel" mode="out-in">
      <section
        v-if="panel === 'phrases'"
        class="mt-[12px] flex h-[288px] flex-col overflow-hidden rounded-[10px] bg-bg-3 px-[12px] pt-[12px] pb-[12px]"
        :aria-label="t('hashGame.chatCommonExpressions')"
      >
        <p class="m-0 shrink-0 text-[12px] text-text-2">
          {{ t('hashGame.chatCommonExpressions') }}
        </p>
        <div
          class="mt-[12px] flex min-h-0 flex-1 touch-pan-y flex-col items-start gap-[12px] overflow-y-auto overscroll-y-contain"
        >
          <button
            v-for="(phrase, index) in config?.phrases ?? []"
            :key="index"
            type="button"
            :disabled="busy"
            class="max-w-full shrink-0 rounded-[24px] bg-bg-2 px-[15px] py-[4px] text-left text-[14px] leading-[20px] text-text-2 hover:text-text-1 disabled:opacity-50"
            @click="send(phrase, false)"
          >
            {{ phrase }}
          </button>
          <p v-if="!config?.phrases.length" class="text-[12px] text-text-2">
            {{ t('hashGame.chatNoExpressions') }}
          </p>
        </div>
      </section>
      <EmojiPanel
        v-else-if="panel === 'emoji'"
        :has-emoji="false"
        display-mode="pc"
        :close-on-outside="false"
        picker-background="bg-3"
        class="mt-[12px] h-[288px] rounded-[10px] !bg-bg-3"
        @select="send($event, false)"
      />
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { sendHashChatMessage } from '@/api/modules/hash-game-chat'
import emojiIcon from '@/static/svg/hash_game/biaoqing.svg?url'
import lockIcon from '@/static/svg/hash_game/chat/lock.svg?url'
import phrasesIcon from '@/static/svg/hash_game/liaotian.svg?url'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { globalShowToast } from '@/utils/toast'
import EmojiPanel from '@/views/chat/chat-public/components/emoji-panel.vue'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HashChatConfig } from '../chat/config'

const props = defineProps<{
  gameCode: string
  config: HashChatConfig | null
  errorMessage: string
}>()
const emit = defineEmits<{ sent: [] }>()
const auth = useAuthModalStore()
const user = useUserStore()
const { t } = useI18n()
const root = ref<HTMLElement | null>(null)
const draft = ref('')
const panel = ref<'emoji' | 'phrases' | null>(null)
const busy = ref(false)
let roomGeneration = 0
function toggle(value: 'emoji' | 'phrases') {
  if (props.errorMessage || !props.config) return
  panel.value = panel.value === value ? null : value
}
async function send(content: string, custom: boolean) {
  if (props.errorMessage) {
    showConfigError()
    return false
  }
  if (!props.config) return false
  content = content.trim()
  if (!content || !props.gameCode) return false
  if (busy.value) {
    globalShowToast({ message: t('hashGame.chatTooFrequent'), type: 'fail' })
    return false
  }
  if (!user.userInfo?.traceId) {
    auth.openLoginModal()
    return false
  }
  if (
    custom &&
    (!props.config?.unlocked || content.length > props.config.lengthLimit)
  )
    return false
  const generation = roomGeneration
  busy.value = true
  try {
    const response = await sendHashChatMessage({
      gameCode: props.gameCode,
      content,
      custom
    })
    const accepted =
      generation === roomGeneration &&
      response.code === 'C2' &&
      response.success
    if (accepted) emit('sent')
    return accepted
  } catch {
    return false
  } finally {
    busy.value = false
  }
}
function showConfigError() {
  if (props.errorMessage)
    globalShowToast({ message: props.errorMessage, type: 'fail' })
}
async function sendDraft() {
  const content = draft.value
  if (await send(content, true)) {
    if (draft.value === content) draft.value = ''
  }
}
function onEnter(event: KeyboardEvent) {
  if (event.isComposing) event.preventDefault()
}
function closeOutside(event: PointerEvent) {
  if (root.value && !event.composedPath().includes(root.value))
    panel.value = null
}
watch(
  () => props.gameCode,
  () => {
    roomGeneration++
    draft.value = ''
    panel.value = null
  }
)
watch(
  () => props.errorMessage,
  error => {
    if (error) panel.value = null
  }
)
onMounted(() => document.addEventListener('pointerdown', closeOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOutside))
</script>

<style scoped>
.hash-pc-panel-enter-active,
.hash-pc-panel-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.hash-pc-panel-enter-from,
.hash-pc-panel-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .hash-pc-panel-enter-active,
  .hash-pc-panel-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
