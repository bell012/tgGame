<template>
  <button
    type="button"
    class="size-[33px] bg-opacity-5 rounded-md flex items-center justify-center cursor-pointer"
    :aria-label="$t('hashGame.back')"
  >
    <ArrowLeftIcon :class="iconClass || 'h-3.5 w-3.5 text-text-1'" />
  </button>
</template>

<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'

defineProps<{ iconClass?: string }>()
</script>
