<template>
  <img
    v-if="emoji"
    :src="emoji.src"
    :alt="t(`hashGame.chatEmojiNames.${emoji.id}`)"
    class="size-10 shrink-0 object-contain"
  />
  <span v-else>{{ content }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { resolveHashChatEmoji } from '../chat/emojis'

const props = defineProps<{ content: string }>()
const { t } = useI18n()
const emoji = computed(() => resolveHashChatEmoji(props.content))
</script>
