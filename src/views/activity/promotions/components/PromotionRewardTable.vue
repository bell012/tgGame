<template>
  <div
    class="overflow-hidden"
    :class="isDesktop ? 'rounded-2xl' : 'rounded-xl border border-opacity-10'"
  >
    <table
      class="promotion-reward-table w-full border-separate border-spacing-0 text-center"
      :class="{ 'text-sm': isDesktop }"
    >
      <thead
        class="bg-theme-3 text-theme-primary"
        :class="isDesktop ? 'font-[700]' : 'text-[11px]'"
      >
        <slot name="head" />
      </thead>
      <tbody class="bg-bg-4 text-text-1">
        <slot />
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
defineProps<{ isDesktop: boolean }>()
</script>

<style scoped>
.promotion-reward-table :deep(th),
.promotion-reward-table :deep(td) {
  border-right: 1px solid var(--color-opacity-10);
  border-bottom: 1px solid var(--color-opacity-10);
}

.promotion-reward-table :deep(tr > :last-child) {
  border-right: none;
}

.promotion-reward-table :deep(tbody tr:last-child td) {
  border-bottom: none;
}
</style>
