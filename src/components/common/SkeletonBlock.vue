<template>
  <component
    :is="as"
    data-skeleton
    :class="{
      'animate-pulse': effect === 'pulse',
      'skeleton-breathe': effect === 'breathe',
      'skeleton-sweep relative overflow-hidden': effect === 'sweep'
    }"
  >
    <slot />
  </component>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    as?: 'div' | 'span' | 'section' | 'article' | 'tbody'
    effect?: 'none' | 'pulse' | 'breathe' | 'sweep'
  }>(),
  { as: 'div', effect: 'none' }
)
</script>

<style scoped>
.skeleton-breathe {
  background: var(--color-opacity-10);
  animation: skeleton-breathe 1.4s ease-in-out infinite;
}

@keyframes skeleton-breathe {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .skeleton-sweep {
    --sweep-opacity: 0.65;
    isolation: isolate;
  }

  .light .skeleton-sweep {
    --sweep-opacity: 0.5;
  }

  .skeleton-sweep::after {
    --sweep-color: var(--color-background-level-2);
    --sweep-shoulder: color-mix(in srgb, var(--sweep-color) 20%, transparent);
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      90deg,
      transparent 30%,
      var(--sweep-shoulder) 41%,
      var(--sweep-color) 50%,
      var(--sweep-shoulder) 59%,
      transparent 70%
    );
    mix-blend-mode: screen;
    opacity: var(--sweep-opacity);
    animation: skeleton-sweep 1.8s linear infinite;
  }
}

@keyframes skeleton-sweep {
  from {
    transform: translateX(-100%) skewX(-16deg);
  }
  to {
    transform: translateX(100%) skewX(-16deg);
  }
}
</style>
