<!-- 规则组件 -->
<template>
  <section
    class="space-y-2.5 sm:bg-bg-2 sm:p-[24px] sm:rounded-[10px] [@container_vip_(width<40rem)]:p-3.5"
  >
    <div class="rounded-[10px] bg-bg-2 pb-[0px] sm:p-0 sm:pb-0">
      <h3
        class="text-sm font-[700] py-3.5 px-3.5 text-text-1 border-b border-opacity-6 sm:border-b-0 sm:py-0 sm:px-0 sm:text-base [@container_vip_(width<40rem)]:text-sm"
      >
        {{ $t('vipPage.retention.title') }}
      </h3>

      <div
        class="sm:mt-[8px] sm:grid sm:grid-cols-1 sm:gap-4 sm:space-y-0 lg:grid-cols-2 [@container_vip_(width<40rem)]:gap-2.5"
      >
        <article
          v-for="card in retentionCards"
          :key="card.key"
          class="py-3.5 mx-3.5 flex items-center justify-between border-b border-opacity-6 last:border-b-0 sm:border-b-0 sm:mx-0 sm:h-[80px] sm:p-6 sm:bg-opacity-5 sm:rounded-[16px] [@container_vip_(width<40rem)]:h-auto [@container_vip_(width<40rem)]:flex-wrap [@container_vip_(width<40rem)]:gap-1 [@container_vip_(width<40rem)]:p-3.5"
        >
          <div
            class="flex items-center gap-2.5 sm:gap-[16px] [@container_vip_(width<40rem)]:gap-2.5"
          >
            <img
              :src="card.icon"
              alt=""
              aria-hidden="true"
              class="h-[25px] w-[25px] sm:h-8 sm:w-8 [@container_vip_(width<40rem)]:size-[25px] [@container_vip_(width<40rem)]:shrink-0"
            />
            <p
              class="text-sm font-[400] text-text-1 sm:text-base [@container_vip_(width<40rem)]:text-sm sm:font-[700]"
            >
              {{ card.label }}
            </p>
          </div>
          <p
            class="flex items-center text-base font-[700] text-text-1 sm:text-2xl [@container_vip_(width<40rem)]:ml-auto [@container_vip_(width<40rem)]:text-base"
          >
            {{ card.amount }}
          </p>
        </article>
      </div>
    </div>

    <div class="rounded-[10px] bg-bg-2 p-3.5 pt-[0px] sm:mt-[8px] sm:p-0">
      <article v-for="rule in rules" :key="rule.key" class="pt-[14px] sm:first:pt-0">
        <h3
          class="text-sm font-[400] text-text-1 sm:text-base [@container_vip_(width<40rem)]:text-sm sm:font-[700]"
        >
          {{ rule.title }}
        </h3>
        <p
          class="mt-[7px] text-xs text-text-2 sm:mt-2 sm:text-sm [@container_vip_(width<40rem)]:mt-[7px] [@container_vip_(width<40rem)]:text-xs"
        >
          {{ rule.description }}
        </p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { VipRetentionCard } from './shared'

defineProps<{
  retentionCards: VipRetentionCard[]
  rules: Array<{ key: string; title: string; description: string }>
}>()
</script>
