<template>
  <div
    class="overflow-hidden rounded-[10px] bg-bg-2 p-2 animate-pulse"
    role="status"
    :aria-busy="true"
  >
    <div class="grid grid-cols-3 gap-2 px-1 py-2" aria-hidden="true">
      <div v-for="index in 3" :key="`head-${index}`" class="mx-auto h-3 w-14 rounded bg-bg-4" />
    </div>
    <div
      v-for="row in 6"
      :key="row"
      class="grid grid-cols-3 gap-2 px-1 py-[9px]"
      :class="row % 2 === 0 ? 'bg-bg-3' : ''"
      aria-hidden="true"
    >
      <div v-for="col in 3" :key="col" class="mx-auto h-3 w-16 rounded bg-bg-4" />
    </div>
  </div>
</template>
