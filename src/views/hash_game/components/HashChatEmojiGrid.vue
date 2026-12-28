<template>
  <div
    class="grid min-h-0 text-center font-inter text-text-2"
    :class="
      variant === 'pc'
        ? 'grid-cols-5 grid-rows-4 gap-y-4 text-xs leading-[14px]'
        : 'grid-cols-4 grid-rows-5 gap-y-[clamp(4px,2dvh,18px)] text-[11px] leading-[13px]'
    "
    role="group"
    :aria-label="t('hashGame.chatEmojiList')"
  >
    <button
      v-for="emoji in hashChatEmojis"
      :key="emoji.id"
      type="button"
      class="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-lg px-0.5 hover:bg-opacity-6 focus-visible:outline-theme-primary disabled:cursor-not-allowed"
      :class="variant === 'pc' ? 'gap-1' : 'gap-0.5'"
      :disabled="disabled"
      @click="emit('select', emoji.id)"
    >
      <span
        class="relative min-h-0 max-w-full flex-1"
        :class="variant === 'pc' ? 'max-h-12 w-12' : 'max-h-[50px] w-[50px]'"
      >
        <img
          :src="emoji.src"
          alt=""
          class="absolute inset-0 size-full object-contain"
        />
      </span>
      <span class="max-w-full shrink-0 break-words">
        {{ t(`hashGame.chatEmojiNames.${emoji.id}`) }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { hashChatEmojis, type HashChatEmojiId } from '../chat/emojis'

defineProps<{ variant: 'h5' | 'pc'; disabled?: boolean }>()
const emit = defineEmits<{ select: [id: HashChatEmojiId] }>()
const { t } = useI18n()
</script>
