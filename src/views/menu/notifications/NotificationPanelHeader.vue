<template>
  <header
    class="relative flex shrink-0 items-center justify-center bg-bg-2 px-12"
    :style="{ height: layoutStore.TOPNAV_HEIGHT + 'px' }"
  >
    <button
      v-if="showBack"
      type="button"
      class="absolute left-4 grid size-6 place-items-center rounded bg-opacity-10"
      :aria-label="$t('notifications.title')"
      @click="$emit('back')"
    >
      <ArrowLeftIcon class="size-3 text-text-1" />
    </button>
    <h2 class="truncate text-sm font-bold text-text-1">{{ title }}</h2>
    <button
      type="button"
      class="absolute right-4 grid size-6 place-items-center rounded bg-opacity-10"
      :aria-label="$t('common.close')"
      @click="$emit('close')"
    >
      <CloseIcon class="size-2.5 text-text-1" />
    </button>
  </header>
</template>

<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import CloseIcon from '@/static/svg/close.svg?component'
import { useLayoutStore } from '@/stores/layout'

defineProps<{ title: string; showBack?: boolean }>()
defineEmits<{ back: []; close: [] }>()
const layoutStore = useLayoutStore()
</script>
