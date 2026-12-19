<template>
  <div class="min-h-screen bg-bg-1 pt-4 font-inter text-text-1">
    <div class="px-4 lg:px-[14px]">
      <div class="mx-auto w-full max-w-[1336px]">
        <h1 class="mb-4 text-xl font-bold leading-6 max-lg:sr-only">
          {{ t('referral.multi.title') }}
        </h1>
        <nav
          ref="menu"
          :aria-label="t('referral.multi.title')"
          class="scrollbar-none h-10 max-lg:flex max-lg:select-none max-lg:gap-2 max-lg:overflow-x-auto max-lg:text-[13px] max-lg:leading-4 lg:grid lg:grid-cols-5 lg:rounded-lg lg:bg-bg-8 lg:text-sm lg:font-bold"
        >
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            data-scroll-center
            class="min-w-0 rounded-lg text-center max-lg:shrink-0 max-lg:whitespace-nowrap max-lg:px-4 lg:px-2"
            :class="
              tab.key === currentTab
                ? 'max-lg:bg-theme-primary max-lg:font-extrabold max-lg:text-text-4 lg:bg-bg-7 lg:text-text-1'
                : 'text-text-2 max-lg:bg-bg-2 max-lg:font-normal'
            "
            :aria-current="tab.key === currentTab ? 'page' : undefined"
            @click="navigateTo(tab.path)"
          >
            {{ tab.label }}
          </button>
        </nav>
        <div class="pt-4 lg:pt-6"><slot /></div>
      </div>
    </div>
    <CommonFooter class="mt-10" />
  </div>
</template>

<script setup lang="ts">
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { navigateTo } from '@/utils/router'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

type PcAgentTab = 'home' | 'register' | 'performance' | 'report' | 'introduction'

defineProps<{ currentTab: PcAgentTab }>()

const { t } = useI18n()
const { menu } = useTabletMenuScroll()
const tabs = computed(
  () =>
    [
      { key: 'home', label: t('referral.multi.title'), path: '/referral' },
      {
        key: 'register',
        label: t('referral.multi.openAccount'),
        path: '/referral/multi/register'
      },
      {
        key: 'performance',
        label: t('referral.multi.performance'),
        path: '/referral/multi/performance'
      },
      {
        key: 'report',
        label: t('referral.multi.report'),
        path: '/referral/multi/report'
      },
      {
        key: 'introduction',
        label: t('referral.multi.introduction'),
        path: '/referral/multi/introduction'
      }
    ] as const
)
</script>
