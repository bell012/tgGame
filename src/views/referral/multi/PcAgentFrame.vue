<template>
  <div class="min-h-screen bg-bg-1 pt-4 font-inter text-text-1">
    <div class="px-[14px]">
      <div class="mx-auto w-full max-w-[1336px]">
        <h1 class="mb-4 text-xl font-bold leading-6">
          {{ t('referral.multi.title') }}
        </h1>
        <nav
          :aria-label="t('referral.multi.title')"
          class="grid h-10 grid-cols-5 rounded-[8px] bg-bg-8 text-sm font-bold"
        >
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="min-w-0 rounded-[8px] px-2 text-center"
            :class="
              tab.key === currentTab ? 'bg-bg-7 text-text-1' : 'text-text-2'
            "
            :aria-current="tab.key === currentTab ? 'page' : undefined"
            @click="navigateTo(tab.path)"
          >
            {{ tab.label }}
          </button>
        </nav>
        <div class="pt-6"><slot /></div>
      </div>
    </div>
    <CommonFooter class="mt-10" />
  </div>
</template>

<script setup lang="ts">
import CommonFooter from '@/components/commonFooter.vue'
import { navigateTo } from '@/utils/router'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

type PcAgentTab =
  'home' | 'register' | 'performance' | 'report' | 'introduction'

defineProps<{ currentTab: PcAgentTab }>()

const { t } = useI18n()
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
