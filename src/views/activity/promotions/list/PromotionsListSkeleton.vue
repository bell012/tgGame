<template>
  <!-- H5：单列卡片 -->
  <div v-if="variant === 'mobile'" class="flex flex-col gap-3">
    <div
      v-for="index in mobileCount"
      :key="`promotions-skeleton-mobile-${index}`"
      class="overflow-hidden rounded-lg bg-bg-2 animate-pulse"
    >
      <div class="aspect-[1039/450] w-full bg-bg-3" />
    </div>
  </div>

  <!-- PC：单列卡片 -->
  <div v-else>
    <div class="flex flex-col gap-[10px]">
      <div
        v-for="index in desktopCount"
        :key="`promotions-skeleton-desktop-${index}`"
        class="overflow-hidden rounded-[20px] bg-bg-2 animate-pulse"
      >
        <div class="aspect-[1032/265] w-full bg-bg-3" />
      </div>
    </div>
    <!-- 分页 -->
    <div class="flex items-center justify-center gap-2 mt-4">
      <div
        v-for="index in 8"
        :key="`promotions-skeleton-pagination-${index}`"
        class="size-10 rounded-lg bg-bg-3 animate-pulse"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'mobile' | 'desktop'
    mobileCount?: number
    desktopCount?: number
  }>(),
  {
    variant: 'mobile',
    mobileCount: 6,
    desktopCount: 4
  }
)
</script>
