<template>
  <div class="min-h-svh min-w-0 bg-bg-1 pb-10 font-inter text-text-1">
    <H5Header
      :title="t(`${prefix}.title`)"
      show-sort
      :right-icon="CustomerServiceIcon"
      disable-default-back
      @back="handleBack"
      @sort="openOnlineCustomer"
    />

    <main class="min-w-0 space-y-5 px-[14px] pt-[14px]">
      <div
        class="intro-tabs flex gap-2 overflow-x-auto overscroll-x-contain"
        role="tablist"
        :aria-label="t('referral.multi.introduction')"
      >
        <button
          v-for="tab in tabs"
          :id="`intro-tab-${tab.value}`"
          :key="tab.value"
          type="button"
          role="tab"
          aria-controls="intro-content"
          :aria-selected="activeTab === tab.value"
          :tabindex="activeTab === tab.value ? 0 : -1"
          class="min-h-[30px] min-w-[88px] shrink-0 rounded-full px-4 py-1.5 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-theme-primary"
          :class="activeTab === tab.value ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
          @click="activeTab = tab.value"
          @keydown="handleTabKeydown($event, tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <div
        id="intro-content"
        role="tabpanel"
        :aria-labelledby="`intro-tab-${activeTab}`"
        class="space-y-5"
      >
        <section aria-labelledby="commission-example-title">
          <h2 id="commission-example-title" class="mb-2 text-sm font-bold">
            {{ t(`${prefix}.tableTitle`) }}
          </h2>
          <div class="overflow-hidden rounded-[10px] bg-bg-2">
            <table class="w-full table-fixed text-center text-xs leading-[18px]">
              <thead class="text-text-2">
                <tr>
                  <th
                    v-for="column in ['level', 'performance', 'rebate']"
                    :key="column"
                    scope="col"
                    class="px-1 py-[9px] font-normal"
                  >
                    {{ t(`${prefix}.${column}`) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(rebate, index) in rebates" :key="index" class="odd:bg-bg-3">
                  <td class="break-words px-1 py-[9px]">{{ t(`${prefix}.tiers.${index}`) }}</td>
                  <td class="break-words px-1 py-[9px]">
                    {{ t(`${prefix}.thresholds.${index}`) }}
                  </td>
                  <td class="break-words px-1 py-[9px]">
                    {{ t(`${prefix}.rebateAmount`, { amount: rebate }) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="commission-calculation-title">
          <h2 id="commission-calculation-title" class="mb-2 text-sm font-bold">
            {{ t(`${prefix}.calculationTitle`) }}
          </h2>
          <div class="space-y-4 rounded-[10px] bg-bg-2 p-[14px] text-xs leading-4">
            <div v-for="formula in ['direct', 'agent', 'a', 'b']" :key="formula">
              <p>{{ t(`${prefix}.${formula}Title`) }}</p>
              <p class="break-words text-text-2">{{ t(`${prefix}.${formula}Formula`) }}</p>
            </div>
          </div>
        </section>

        <figure class="relative aspect-[580/283] overflow-hidden rounded-[8px] bg-[#191919]">
          <img :src="commissionCover" alt="" class="absolute inset-0 size-full object-cover" />
          <div
            class="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent"
            aria-hidden="true"
          />
          <figcaption class="absolute left-[10px] top-[10px] max-w-[55%] text-white">
            <p class="text-lg font-bold leading-6">{{ t(`${prefix}.coverTitle`) }}</p>
            <p class="mt-1 text-sm">{{ t(`${prefix}.coverSubtitle`) }}</p>
          </figcaption>
          <div class="absolute inset-x-[14px] bottom-[10px] opacity-60" aria-hidden="true">
            <span
              class="mb-2 block size-0 border-y-[7px] border-l-[12px] border-y-transparent border-l-white"
            />
            <span class="block h-0.5 rounded-full bg-white" />
          </div>
        </figure>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import commissionCover from '@/static/img/referral/multi/commission-cover.webp'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { navigateTo } from '@/utils/router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const prefix = 'referral.multi.introductionPage'
const { t } = useI18n()
const router = useRouter()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const categories = ['sports', 'live', 'slots', 'cards'] as const
type Category = (typeof categories)[number]
const activeTab = ref<Category>('sports')
const tabs = computed(() =>
  categories.map(value => ({
    value,
    label: t(`${prefix}.${value}`)
  }))
)
// All four categories intentionally share the supplied static commission example.
const rebates = [20, 25, 30, 40, 45, 50, 55, 60, 70, 80, 90, 120, 200]

function handleTabKeydown(event: KeyboardEvent, current: Category) {
  const index = categories.indexOf(current)
  let nextIndex: number
  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (index + 1) % categories.length
      break
    case 'ArrowLeft':
      nextIndex = (index + categories.length - 1) % categories.length
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = categories.length - 1
      break
    default:
      return
  }
  event.preventDefault()
  activeTab.value = categories[nextIndex]!
  const button = (
    event.currentTarget as HTMLElement
  ).parentElement?.querySelector<HTMLButtonElement>(`#intro-tab-${activeTab.value}`)
  button?.focus()
  button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function handleBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void navigateTo('/referral', { replace: true })
  }
}
</script>

<style scoped>
.intro-tabs {
  scrollbar-width: none;
}

.intro-tabs::-webkit-scrollbar {
  display: none;
}
</style>
