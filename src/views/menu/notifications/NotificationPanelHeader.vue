<template>
  <header
    class="flex shrink-0 items-center justify-between"
    :class="showBack ? 'h-[49px] bg-bg-2 px-2.5' : 'h-[54px] gap-3 bg-bg-4 px-4'"
  >
    <button
      v-if="showBack"
      type="button"
      class="grid size-[33px] shrink-0 place-items-center rounded-md bg-opacity-5"
      :aria-label="$t('notifications.title')"
      @click="$emit('back')"
    >
      <ArrowLeftIcon class="size-3.5 text-text-1" />
    </button>
    <h1
      class="min-w-0 truncate font-bold text-text-1"
      :class="showBack ? 'flex-1 text-center text-base' : 'text-[18px] leading-tight'"
    >
      {{ title }}
    </h1>
    <button
      type="button"
      class="grid shrink-0 place-items-center rounded-md text-text-1"
      :class="showBack ? 'size-[33px] bg-opacity-5' : 'size-[30px] bg-opacity-10'"
      :aria-label="$t('chatPublic.close')"
      @click="$emit('close')"
    >
      <CloseIcon :class="showBack ? 'size-3.5' : 'size-3'" />
    </button>
  </header>
</template>

<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import CloseIcon from '@/static/svg/close.svg?component'

defineProps<{ title: string; showBack?: boolean }>()
defineEmits<{ back: []; close: [] }>()
</script>
