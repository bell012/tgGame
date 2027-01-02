<template>
  <!-- H5布局 -->
  <section v-if="isMobile" class="bg-bg-1">
    <div class="min-h-screen bg-bg-1">
      <H5Header :title="resolvedMobileTitle" />

      <main class="p-3.5">
        <section
          v-if="showMobileMenu"
          class="rounded-[16px] bg-bg-2 px-[12px]"
          data-bottom-bounce-surface
        >
          <nav class="">
            <button
              v-for="item in H5MenuItems"
              :key="item.tab"
              type="button"
              class="flex w-full items-center text-left py-[14px]"
              @click="handleH5MenuClick(item.path)"
            >
              <component :is="item.icon" class="h-5 w-5 shrink-0 text-text-2" />
              <span class="min-w-0 flex-1 text-sm font-[400] text-text-1 ml-3">
                {{ item.label }}
              </span>

              <div class="flex shrink-0 items-center gap-[10px]">
                <span v-if="item.isRedDot" class="h-[7px] w-[7px] rounded-full bg-secondary-2" />

                <div
                  class="flex h-[20px] w-[20px] items-center justify-center rounded-[6px] bg-opacity-10"
                >
                  <component :is="item.rightIcon || ArrowRightIcon" class="h-3 w-3 text-text-2" />
                </div>
              </div>
            </button>
          </nav>
        </section>

        <main v-else-if="$slots.default" class="min-w-0">
          <slot />
        </main>
      </main>
    </div>
  </section>

  <!-- pc布局 -->
  <div v-else>
    <div class="mx-auto w-full max-w-[1336px] px-4 pt-4 lg:px-[14px] lg:pt-[14px]">
      <TabletPageHeader class="mb-4" v-if="tabletTitle" :title="tabletTitle" />
      <h2
        :class="{ 'sm:max-lg:hidden': tabletTitle }"
        class="mb-4 text-xl font-bold text-text-1 max-lg:leading-6"
      >
        {{ $t('common.globalSetting') }}
      </h2>
      <div class="flex flex-col gap-4 lg:flex-row lg:justify-center lg:gap-6">
        <aside class="min-w-0 shrink-0 lg:w-[calc(100%*280/1308)]">
          <nav
            ref="menu"
            class="scrollbar-none flex gap-2 overflow-x-auto max-lg:select-none lg:block lg:space-y-2.5 lg:overflow-visible lg:rounded-xl lg:bg-bg-2 lg:p-4"
          >
            <button
              v-for="item in PcMenuItems"
              :key="item.tab"
              type="button"
              data-scroll-center
              :aria-current="props.currentTab === item.tab ? 'page' : undefined"
              class="flex shrink-0 items-center gap-1 overflow-hidden rounded-lg px-4 text-left transition-all max-lg:h-10 max-lg:font-inter max-lg:text-[13px] max-lg:leading-4 lg:w-full lg:gap-4 lg:py-2 lg:text-base"
              :class="
                props.currentTab === item.tab
                  ? 'bg-theme-primary font-extrabold text-text-4 lg:font-bold'
                  : 'text-text-2 max-lg:bg-bg-2 max-lg:font-normal'
              "
              :title="item.label"
              @click="handlePcMenuClick(item.path)"
            >
              <component
                :is="item.icon"
                :class="[
                  'size-[18px] shrink-0 lg:size-6',
                  props.currentTab === item.tab ? 'text-text-4' : 'text-text-2'
                ]"
              />
              <span class="truncate">{{ item.label }}</span>
              <component
                v-if="item.rightIcon"
                :is="item.rightIcon"
                class="size-[18px] shrink-0 lg:size-6"
              />
            </button>
          </nav>
        </aside>

        <main class="min-w-0 lg:flex-1">
          <slot />
        </main>
      </div>
    </div>

    <CommonFooter class="mt-[40px]" />
  </div>
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import { computed, type Component } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { useUserStore } from '@/stores/user'
import { navigateTo } from '@/utils/router'
import H5Header from '@/components/common/H5Header.vue'
import CommonFooter from '@/components/commonFooter.vue'
import SecuritySvg from '@/static/svg/settings/security.svg?component'
import GolbalSvg from '@/static/svg/settings/golbal.svg?component'
import PaymentMethodsSvg from '@/static/svg/settings/payment_methods.svg?component'
import ArrowRightIcon from '@/static/svg/arrow_right.svg?component'
import SetStateIcon from '@/static/svg/setState.svg?skipsvgo'
type SettingsTab = string

interface SettingsMenuItem {
  path: string
  tab: SettingsTab
  label: string
  icon: Component
  rightIcon?: Component
  isRedDot?: boolean
}

const props = withDefaults(
  defineProps<{
    currentTab?: SettingsTab
    showMobileMenu?: boolean
    mobileTitle?: string
  }>(),
  {
    currentTab: '',
    showMobileMenu: true,
    mobileTitle: ''
  }
)

const { t } = useI18n()
const isMobile = useIsMobile()
const { menu } = useTabletMenuScroll()
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)

const resolvedMobileTitle = computed(() => props.mobileTitle || t('common.globalSetting'))

/** 手机号和交易密码都已设置时，安全性入口不再显示感叹号。 */
const showSecurityHint = computed(() => {
  const info = userInfo.value
  const hasMobile =
    String(info?.areaCode ?? '').trim().length > 0 &&
    String(info?.telephone ?? '').trim().length > 0
  const hasTransactionPassword = String(info?.busiPwd ?? '').trim().length > 0
  return !(hasMobile && hasTransactionPassword)
})

// pc列表
const PcMenuItems = computed<SettingsMenuItem[]>(() => [
  {
    path: '/security',
    tab: 'security' as SettingsTab,
    label: t('common.security'),
    icon: SecuritySvg,
    rightIcon: showSecurityHint.value ? SetStateIcon : undefined
  },
  {
    path: '/preferences',
    tab: 'preferences' as SettingsTab,
    label: t('common.preferences'),
    icon: GolbalSvg
  },
  {
    path: '/payment-methods',
    tab: 'payment-methods' as SettingsTab,
    label: t('payment_methods.title'),
    icon: PaymentMethodsSvg
  }
])

// H5列表
const H5MenuItems = computed<SettingsMenuItem[]>(() => [
  {
    path: '/security',
    tab: 'security' as SettingsTab,
    label: t('common.security'),
    icon: SecuritySvg,
    rightIcon: ArrowRightIcon,
    isRedDot: showSecurityHint.value
  },
  {
    path: '/preferences',
    tab: 'preferences' as SettingsTab,
    label: t('common.preferences'),
    icon: GolbalSvg,
    rightIcon: ArrowRightIcon
  },
  {
    path: '/payment-methods',
    tab: 'payment-methods' as SettingsTab,
    label: t('payment_methods.title'),
    icon: PaymentMethodsSvg,
    rightIcon: ArrowRightIcon
  }
])

// H5点击并跳转到对应页面。
const handleH5MenuClick = (path: string) => {
  navigateTo(path)
}

// PC点击并跳转到对应页面。
const handlePcMenuClick = (path: string) => {
  navigateTo(path)
}

const tabletTitle = computed(() => {
  if (props.currentTab === 'preferences') return t('common.preferences')
  return props.currentTab === 'payment-methods' || props.currentTab === 'security'
    ? t(`menu.${props.currentTab}`)
    : ''
})
</script>

<style scoped lang="scss"></style>
