<template>
  <section
    class="promotion-banner relative shrink-0 overflow-hidden"
    :class="[
      isDesktop ? 'aspect-[1032/240] rounded-[20px]' : 'aspect-[1039/450] w-full rounded-[10px]',
      { 'registration-banner': artwork, 'registration-banner--desktop': artwork && isDesktop }
    ]"
  >
    <img
      v-if="background"
      :src="background"
      alt=""
      class="absolute inset-0 h-full w-full object-cover"
      :class="isDesktop ? 'object-right' : 'object-center'"
    />
    <img
      v-if="artwork"
      :src="artwork"
      alt=""
      class="registration-artwork absolute object-contain"
    />
    <div
      class="absolute left-0 top-0 z-[1] inline-flex w-fit items-center"
      :class="isDesktop ? 'h-[12.5%] min-h-[28px] max-w-[46%]' : 'h-[26px] min-w-[98px]'"
    >
      <StateLogo class="absolute inset-0 h-full w-full" preserveAspectRatio="none" />
      <span
        class="relative z-[1] flex items-center leading-none text-white"
        :class="
          isDesktop
            ? 'gap-1 pl-2.5 pr-7 text-[clamp(11px,1.15cqw,14px)] font-[500]'
            : 'gap-[5px] pl-2.5 pr-6 text-[10px] font-[700]'
        "
      >
        <component
          :is="icon"
          class="shrink-0"
          :class="isDesktop ? 'h-[1.1em] w-[1.1em]' : 'h-3.5 w-3.5'"
        />
        {{ badge }}
      </span>
    </div>
    <div v-if="isDesktop" class="absolute left-[13.7%] top-[27%] z-[1] w-[40%]">
      <h2 class="text-[3.1cqw] font-[700] leading-[1.2] text-white">
        {{ title }}
      </h2>
      <p class="mt-[1.6cqw] whitespace-pre-line text-[1.55cqw] leading-[1.5] text-white/90">
        {{ subtitle }}
      </p>
      <p v-if="extra" class="mt-1 text-[1.2cqw] text-white/70">
        {{ extra }}
      </p>
    </div>
    <div
      v-else
      class="absolute left-4 top-[calc(50%+11px)] z-[1] flex -translate-y-1/2 flex-col gap-[15px] text-white"
      :class="{ 'max-w-[56%]': artwork }"
    >
      <div class="flex flex-col gap-[5px]">
        <h2
          class="font-[600] leading-[1.2]"
          :class="artwork ? 'text-[clamp(17px,8cqw,28px)]' : 'whitespace-nowrap text-[28px]'"
        >
          {{ title }}
        </h2>
        <p
          class="max-w-full whitespace-pre-line text-xs font-[500] leading-[1.2]"
          :class="artwork ? 'w-[158px]' : 'w-[150px]'"
        >
          {{ subtitle }}
        </p>
      </div>
      <p v-if="extra" class="text-[10px] leading-[1.2]">
        {{ extra }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import StateLogo from '@/static/svg/promotions/state-logo.svg?component'

defineProps<{
  background?: string
  artwork?: string
  icon: Component
  badge: string
  title: string
  subtitle: string
  extra?: string
  isDesktop: boolean
}>()
</script>

<style scoped>
.promotion-banner {
  container-type: inline-size;
}

.registration-banner {
  background:
    conic-gradient(
      from 38deg at 62% 48%,
      #ffffff06,
      transparent 17%,
      #ffffff08 17%,
      transparent 39%,
      #00000018 39%,
      transparent 64%,
      #00000021 64%,
      transparent 84%,
      #ffffff06
    ),
    linear-gradient(112deg, #332e31, #303335 54%, #453445);
}

.registration-banner--desktop {
  background:
    conic-gradient(
      from 38deg at 62% 48%,
      #ffffff06,
      transparent 17%,
      #ffffff08 17%,
      transparent 39%,
      #00000018 39%,
      transparent 64%,
      #00000021 64%,
      transparent 84%,
      #ffffff06
    ),
    linear-gradient(112deg, #212323, #303535 50%, #133d21);
}

.registration-banner :deep(svg > path[fill='#6A306B']) {
  fill: #544854;
}

.registration-banner--desktop :deep(svg > path[fill='#6A306B']) {
  fill: #164122;
}

.registration-artwork {
  right: -5%;
  bottom: -9%;
  width: 52%;
  height: 92%;
}

.registration-banner--desktop .registration-artwork {
  right: 4%;
  bottom: -4%;
  width: 31%;
  height: 105%;
}
</style>
