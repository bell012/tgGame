<template>
  <div class="mx-auto w-full max-w-[1336px] px-[14px] pt-4 lg:pt-[14px]">
    <TabletPageHeader
      class="mb-4 mx-0.5"
      :title="currentTab === 'myVouchers' ? t('menu.my-vouchers') : t('vouchers.voucherHistory')"
    />
    <h2 class="sm:max-lg:hidden mb-4 text-xl font-bold text-text-1 max-lg:leading-6">
      {{ $t('menu.vouchers') }}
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
import { computed, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { navigateTo } from '@/utils/router'
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
type VouchersTab = 'myVouchers' | 'voucherHistory'

defineProps<{
  currentTab: VouchersTab
}>()

const { t } = useI18n()
const { menu } = useTabletMenuScroll()

// 动态导入图标
const getIcon = (iconNumber: number) => {
  return defineAsyncComponent(() => import(`@/static/svg/vouchers/icon${iconNumber}.svg?component`))
}

const menuItems = computed(() => [
  {
    path: '/myVouchers',
    tab: 'myVouchers' as VouchersTab,
    label: t('vouchers.myVouchers'),
    icon: getIcon(1)
  },
  {
    path: '/voucherHistory',
    tab: 'voucherHistory' as VouchersTab,
    label: t('vouchers.voucherHistory'),
    icon: getIcon(2)
  }
])

const handleMenuClick = (path: string) => {
  navigateTo(path)
}
</script>

<style scoped lang="scss"></style>
