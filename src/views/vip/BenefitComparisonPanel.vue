<!-- 权益说明组件 -->
<template>
  <section
    class="space-y-2.5 sm:space-y-3 sm:max-lg:font-inter [@container_vip_(width<40rem)]:space-y-2.5 lg:space-y-6"
  >
    <div :class="comparisonGridClass">
      <article v-if="currentColumn" class="min-w-0 rounded-[10px] bg-bg-2 sm:rounded-[16px]">
        <p
          class="py-2 px-5 sm:px-3 sm:max-lg:flex sm:max-lg:h-12 sm:max-lg:items-center sm:max-lg:justify-center [@container_vip_(width<40rem)]:h-9 [@container_vip_(width<40rem)]:px-1 [@container_vip_(width<40rem)]:py-0 lg:py-[15px]"
          :class="getTitleClass(currentColumn.key)"
        >
          {{ currentColumn.title }}
        </p>

        <div class="">
          <div
            v-for="row in currentDetailRows"
            :key="row.key"
            class="flex items-center border-t border-opacity-6 px-5 py-3 sm:max-lg:h-12 sm:max-lg:justify-between sm:max-lg:px-0 [@container_vip_(width<40rem)]:h-11 [@container_vip_(width<40rem)]:px-2.5 lg:px-3 lg:py-[15px]"
          >
            <span
              class="min-w-0 w-3/5 truncate text-sm text-text-2 sm:text-base [@container_vip_(width<40rem)]:text-sm sm:text-center sm:max-lg:w-auto sm:max-lg:min-w-[23%]"
              >{{ row.label }}</span
            >
            <span
              class="min-w-0 w-2/5 truncate text-right sm:text-center sm:max-lg:w-auto sm:max-lg:min-w-[23%]"
              :class="getDetailAmountClass(currentColumn.key)"
              >{{ row.amount }}</span
            >
          </div>
        </div>
      </article>

      <article v-if="nextColumn" class="min-w-0 rounded-[10px] bg-bg-2 sm:rounded-[16px]">
        <p
          class="py-2 px-1 sm:px-3 sm:max-lg:flex sm:max-lg:h-12 sm:max-lg:items-center sm:max-lg:justify-center [@container_vip_(width<40rem)]:h-9 [@container_vip_(width<40rem)]:px-1 [@container_vip_(width<40rem)]:py-0 lg:py-[15px]"
          :class="getTitleClass(nextColumn.key)"
        >
          {{ nextColumn.title }}
        </p>

        <div class="">
          <div
            v-for="row in nextDetailRows"
            :key="row.key"
            class="flex items-center justify-center border-t border-opacity-6 px-1 py-3 sm:px-3 sm:max-lg:h-12 [@container_vip_(width<40rem)]:h-11 [@container_vip_(width<40rem)]:px-1 lg:py-[15px]"
          >
            <span
              class="min-w-0 w-full truncate text-center"
              :class="getDetailAmountClass(nextColumn.key)"
              >{{ row.amount }}</span
            >
          </div>
        </div>
      </article>
    </div>

    <div class="relative" :class="comparisonGridClass">
      <article
        v-if="currentTotalRow"
        class="min-w-0 w-full rounded-[10px] bg-bg-2 px-5 h-[60px] flex items-center justify-between sm:rounded-[16px] sm:max-lg:px-0 [@container_vip_(width<40rem)]:px-2.5 sm:h-12 lg:px-6"
      >
        <div class="flex w-full items-center sm:max-lg:justify-between">
          <span
            class="min-w-0 w-1/2 truncate text-sm font-[400] text-text-1 sm:text-base [@container_vip_(width<40rem)]:text-sm sm:font-[700] sm:text-center sm:max-lg:w-auto sm:max-lg:min-w-[23%]"
          >
            {{ currentTotalRow.label }}
          </span>
          <span
            class="min-w-0 w-1/2 truncate text-right text-sm font-[700] text-secondary-7 sm:text-base [@container_vip_(width<40rem)]:text-sm sm:font-[700] sm:text-center sm:max-lg:w-auto sm:max-lg:min-w-[23%]"
            :class="
              hasNextColumn &&
              '[@container_vip_(width>=40rem)]:mr-6 [@container_vip_(width>=40rem)]:min-w-[calc(23%-3rem)]'
            "
          >
            {{ currentTotalRow.amount }}
          </span>
        </div>
      </article>

      <img
        :src="ArrowheadIcon"
        alt=""
        aria-hidden="true"
        v-if="hasNextColumn"
        class="pointer-events-none absolute left-[calc(220px+5px)] top-1/2 z-[1] size-[25px] -translate-x-1/2 -translate-y-1/2 sm:h-[26px] sm:w-[39px] sm:max-lg:col-start-2 sm:max-lg:-left-[33px] sm:max-lg:translate-x-0 [@container_vip_(width<40rem)]:size-[25px] [@container_vip_(width<40rem)]:-left-[18px] lg:left-[calc(864px+15px)]"
      />

      <article
        v-if="nextTotalRow"
        class="min-w-0 w-full rounded-[10px] bg-bg-2 px-[4px] h-[60px] flex items-center justify-between sm:rounded-[16px] sm:px-[24px] sm:h-[48px] [@container_vip_(width<40rem)]:px-1"
      >
        <div class="w-full flex items-center justify-center">
          <span
            class="min-w-0 w-full truncate text-center text-sm font-[700] text-secondary-7 sm:text-base [@container_vip_(width<40rem)]:text-sm"
          >
            {{ nextTotalRow.amount }}
          </span>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ArrowheadIcon from '@/static/svg/vip/arrowhead.svg?url'
import type { VipBenefitComparisonColumn } from './shared'

const props = defineProps<{
  columns: VipBenefitComparisonColumn[]
}>()

const currentColumn = computed(() => props.columns[0] ?? null)
const nextColumn = computed(() => props.columns[1] ?? null)
const hasNextColumn = computed(() => Boolean(nextColumn.value))
const currentDetailRows = computed(
  () => currentColumn.value?.rows.filter(row => !row.emphasized) ?? []
)
const nextDetailRows = computed(() => nextColumn.value?.rows.filter(row => !row.emphasized) ?? [])
const currentTotalRow = computed(
  () => currentColumn.value?.rows.find(row => row.emphasized) ?? null
)
const nextTotalRow = computed(() => nextColumn.value?.rows.find(row => row.emphasized) ?? null)
const comparisonGridClass = computed(() =>
  hasNextColumn.value
    ? 'grid grid-cols-[220px_minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,546fr)_minmax(0,178fr)] lg:gap-7 lg:grid-cols-[864px_minmax(0,1fr)]'
    : 'grid grid-cols-1'
)

const getTitleClass = (key: VipBenefitComparisonColumn['key']) => {
  return [
    'text-center text-xs font-normal sm:text-base sm:leading-5 sm:max-lg:font-bold [@container_vip_(width<40rem)]:text-xs lg:text-sm',
    key === 'unlock' ? 'text-secondary-7' : 'text-text-2'
  ]
}

const getDetailAmountClass = (key: VipBenefitComparisonColumn['key']) => {
  return key === 'unlock'
    ? 'text-sm font-[700] text-secondary-7 sm:text-base [@container_vip_(width<40rem)]:text-sm'
    : 'text-sm font-[700] text-text-1 sm:text-base [@container_vip_(width<40rem)]:text-sm'
}
</script>
