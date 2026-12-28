<template>
  <span
    class="hash-bet-result-glow pointer-events-none absolute -inset-px z-[3] rounded-[inherit] border border-secondary-10"
    aria-hidden="true"
  />
</template>

<style scoped>
.hash-bet-result-glow {
  box-shadow: 0 0 3.33px
    color-mix(in srgb, var(--color-secondary-level-10) 50%, transparent);
  animation: hash-bet-result-flash 1000ms ease-in-out 2 both;
}

@keyframes hash-bet-result-flash {
  0%,
  100% {
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
}
</style>
