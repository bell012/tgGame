<template>
  <div class="mx-auto w-full max-w-[1336px] px-4 pt-4 lg:px-[14px] lg:pt-[14px]">
    <TabletPageHeader class="mb-4" :title="tabletTitle" />
    <h2 class="sm:max-lg:hidden mb-4 text-xl font-bold text-text-1 max-lg:leading-6">
      {{ t('wallet.title') }}
    </h2>
    <div class="flex flex-col gap-4 lg:flex-row lg:justify-center lg:gap-6">
      <aside class="min-w-0 shrink-0 lg:w-[calc(100%*280/1308)]">
        <nav
          ref="menu"
          class="scrollbar-none flex gap-2 overflow-x-auto max-lg:select-none lg:block lg:space-y-2.5 lg:overflow-visible lg:rounded-xl lg:bg-bg-2 lg:p-4"
        >
          <div
            v-for="item in menuItems"
            :key="item.tab"
            data-scroll-center
            class="flex shrink-0 cursor-pointer items-center gap-1 overflow-hidden rounded-lg px-4 text-[13px] leading-4 transition-all max-lg:h-10 max-lg:font-inter lg:gap-4 lg:py-2 lg:text-base"
            :class="
              currentTab === item.tab
                ? 'bg-theme-primary font-extrabold text-text-4 lg:font-bold'
                : 'text-text-2 max-lg:bg-bg-2 max-lg:font-normal'
            "
            :aria-current="currentTab === item.tab ? 'page' : undefined"
            :title="item.label"
            @click="handleMenuClick(item.path)"
          >
            <component
              :is="item.icon"
              class="size-[18px] shrink-0 lg:size-6"
              :class="currentTab === item.tab ? 'text-text-4' : 'text-text-2'"
            />
            <span class="truncate">{{ item.label }}</span>
          </div>
        </nav>
      </aside>
      <main class="min-w-0 lg:flex-1">
        <slot />
      </main>
    </div>
  </div>

  <CommonFooter class="mt-[40px]" />
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import { computed, markRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { useWalletTablet } from './shared'
import { navigateTo } from '@/utils/router'
import CommonFooter from '@/components/commonFooter.vue'
import BetSvg from '@/static/svg/bet.svg?component'
import DepositIcon from '@/static/svg/personalCenter/icon1.svg?component'
import WithdrawIcon from '@/static/svg/personalCenter/icon2.svg?component'
import OrderIcon from '@/static/svg/deposit/record.svg?component'
import Transaction from '@/static/svg/personalCenter/icon6.svg?component'
import Rollover from '@/static/svg/personalCenter/icon7.svg?component'
type WalletTab = 'bet-history' | 'deposit' | 'withdraw' | 'my-orders' | 'transaction' | 'rollover'

const props = defineProps<{
  currentTab: WalletTab
}>()

const { t } = useI18n()

const { menu } = useTabletMenuScroll()
const isTablet = useWalletTablet()

const menuItems = computed(() => {
  const bets = {
    path: '/bet-history',
    tab: 'bet-history' as const,
    label: t('wallet.betHistory'),
    icon: markRaw(BetSvg)
  }
  const items = [
    {
      path: '/deposit',
      tab: 'deposit' as const,
      label: t('wallet.deposit'),
      icon: markRaw(DepositIcon)
    },
    {
      path: '/withdraw',
      tab: 'withdraw' as const,
      label: t('wallet.withdraw'),
      icon: markRaw(WithdrawIcon)
    },
    {
      path: '/my-orders',
      tab: 'my-orders' as const,
      label: t('wallet.myOrders'),
      icon: markRaw(OrderIcon)
    },
    {
      path: '/transaction',
      tab: 'transaction' as const,
      label: isTablet.value ? t('userMenu.transactions') : t('personalCenter.transaction'),
      icon: markRaw(Transaction)
    },
    {
      path: '/rollover',
      tab: 'rollover' as const,
      label: t('wallet.rollover'),
      icon: markRaw(Rollover)
    }
  ]
  return isTablet.value ? [...items, bets] : [bets, ...items]
})

const handleMenuClick = (path: string) => {
  navigateTo(path)
}

const tabletTitle = computed(() =>
  props.currentTab === 'deposit' || props.currentTab === 'withdraw'
    ? t(`wallet.${props.currentTab}`)
    : t(`menu.${props.currentTab}`)
)
</script>
