<template>
  <!-- H5：单列卡片 -->
  <div
    v-if="variant === 'mobile'"
    ref="mobileList"
    aria-hidden="true"
    class="mobile-skeleton flex flex-col gap-2.5"
  >
    <div
      v-for="index in mobileCount"
      :key="index"
      class="skeleton-card relative overflow-hidden rounded-[10px]"
    >
      <svg
        viewBox="0 0 1041 450"
        preserveAspectRatio="none"
        fill="currentColor"
        class="block aspect-[1039/450] w-full bg-bg-2 text-bg-3"
      >
        <rect x="48" y="48" width="213" height="54" rx="24" />
        <rect x="48" y="146" width="513" height="72" rx="24" />
        <rect x="48" y="262" width="468" height="33" rx="16.5" />
        <rect x="48" y="370" width="321" height="30" rx="15" />
        <path
          d="M766.427 242.919C818.138 211.025 872.084 182.906 927.845 158.781C984.053 134.384 1034.66 115.696 1079.61 102.676C1045.11 74.2318 1004.92 60.0003 959.143 60.0003C907.74 60.0003 863.545 77.662 826.64 113.067C790.433 146.864 768.832 193.448 766.427 242.919ZM779.653 327.037C780.491 331.956 782.584 336.576 785.732 340.448C796.965 364.845 814.627 387.189 838.716 407.52C873.217 435.963 913.366 450.195 959.184 450.195C1010.59 450.195 1054.78 432.534 1091.69 397.129C1127.89 363.331 1149.49 316.748 1151.9 267.276V255.098C1152.02 230.505 1147.54 206.106 1138.69 183.158C1137.87 178.242 1135.79 173.623 1132.66 169.748C1124.81 170.926 1117.13 172.972 1109.74 175.847C1058.04 190.878 1007.35 209.2 957.993 230.7C889.688 259.965 830.296 292.064 779.715 327.017H779.653V327.037ZM1168.76 219.734C1240.21 175.005 1272.72 141.695 1266.31 119.762C1261.48 105.941 1243.86 99.0198 1213.32 99.0198C1146.68 99.0198 1053.92 125.019 935.053 177.059C850.75 214.476 780.885 254.071 725.477 295.945C670.07 337.819 645.611 369.302 651.998 390.475C657.645 408.321 675.306 415.242 704.982 411.176C733.117 407.11 762.443 399.798 792.96 389.243C791.318 386.778 785.732 377.866 776.1 362.381C746.363 368.891 722.705 372.156 705.002 372.156H697.774C698.595 371.335 699.971 369.692 702.004 367.248C704.017 364.845 705.824 362.792 707.426 361.19C721.083 347.369 739.565 332.336 762.834 316.051C811.813 281.097 874.45 246.575 950.743 212.423C1003.73 188.826 1055.15 170.138 1104.93 156.317C1148.26 144.139 1184.41 138.039 1213.28 138.039H1220.55C1219.08 139.622 1217.67 141.259 1216.32 142.947C1214.61 145.046 1212.8 147.067 1210.9 149.006C1197.24 162.827 1180.77 176.648 1161.53 190.49C1165.49 201.846 1167.96 211.622 1168.76 219.734Z"
        />
      </svg>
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
import { onActivated, onBeforeUnmount, onMounted, ref } from 'vue'

withDefaults(
  defineProps<{
    variant?: 'mobile' | 'desktop'
    desktopCount?: number
  }>(),
  {
    variant: 'mobile',
    desktopCount: 4
  }
)

const mobileList = ref<HTMLElement | null>(null)
const mobileCount = ref(1)

function fitMobileCards() {
  const list = mobileList.value
  const card = list?.firstElementChild
  if (!list?.isConnected || !card) return

  const height = card.getBoundingClientRect().height
  if (!height) return
  const gap = parseFloat(getComputedStyle(list).rowGap)
  const listTop = list.getBoundingClientRect().top + window.scrollY
  mobileCount.value = Math.max(1, Math.ceil((window.innerHeight - listTop + gap) / (height + gap)))
}

onMounted(() => {
  if (!mobileList.value) return
  fitMobileCards()
  window.addEventListener('resize', fitMobileCards)
})
onActivated(fitMobileCards)
onBeforeUnmount(() => window.removeEventListener('resize', fitMobileCards))
</script>

<style scoped>
.light .skeleton-card svg {
  color: color-mix(in srgb, var(--color-background-level-11) 81%, var(--color-text-level-2));
  background-image: linear-gradient(
    125deg,
    var(--color-background-level-11),
    color-mix(in srgb, var(--color-background-level-8) 80%, var(--color-background-level-11))
  );
}

.light .skeleton-card path {
  opacity: 0.2;
}

@media (prefers-reduced-motion: no-preference) {
  .skeleton-card {
    --sweep-opacity: 0.65;
    isolation: isolate;
  }

  .light .skeleton-card {
    --sweep-opacity: 0.5;
  }

  .skeleton-card::after {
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
