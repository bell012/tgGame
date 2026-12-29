<template>
  <div class="hidden items-center gap-3 sm:flex" :class="{ 'lg:hidden': !showOnDesktop }">
    <button
      type="button"
      class="flex size-[33px] shrink-0 items-center justify-center rounded-md bg-opacity-5"
      :aria-label="$t('hashGame.back')"
      @click="backAction ? backAction() : router.back()"
    >
      <ArrowLeftIcon class="size-3.5 text-text-1" />
    </button>
    <h1 class="min-w-0 font-inter text-xl font-extrabold text-text-1 [overflow-wrap:anywhere]">
      <template v-if="desktopTitle">
        <span class="lg:hidden">{{ title }}</span>
        <span class="hidden lg:inline lg:font-bold">{{ desktopTitle }}</span>
      </template>
      <template v-else>{{ title }}</template>
    </h1>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'

defineProps<{
  title: string
  showOnDesktop?: boolean
  desktopTitle?: string
  backAction?: () => void
}>()
const router = useRouter()
</script>
