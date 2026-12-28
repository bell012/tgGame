<template>
  <header ref="topNavRef" class="top-nav">
    <div
      class="top-nav-inner h-full flex items-center justify-between"
      :class="isCompactNav ? 'px-2.5 font-inter' : 'px-4'"
    >
      <!-- h5菜单 -->
      <div class="flex min-w-0 items-center rounded-lg sm:hidden">
        <button
          type="button"
          class="fold-icon-wrap shrink-0 cursor-pointer"
          :class="{ 'fold-icon-wrap--open': isH5MenuActive }"
          :aria-label="t('bottom_tab_bar.menu')"
          :aria-expanded="isH5MenuActive"
          @click="toggleH5Menu"
        >
          <FoldIconH5
            class="h-6 w-6 fold-icon-inner"
            :class="[
              isH5MenuActive ? 'text-theme-primary' : 'text-text-1',
              { 'fold-icon-inner--pulse': h5FoldPulse }
            ]"
          />
        </button>
        <!-- H5端 Logo-->
        <div
          v-if="isLoggedIn"
          class="mobileLogo ml-0 flex h-[49px] w-[49px] shrink-0 cursor-pointer items-center sm:hidden"
          @click="handleHomeClick"
        >
          <SmartImage
            v-if="mobileHomeTopLogoUrl"
            :src="mobileHomeTopLogoUrl"
            alt=""
            class="w-full h-full object-contain"
          />
          <MainLogoIcon v-else class="w-full h-full text-text-1" />
        </div>
        <div
          v-else
          class="ml-[7px] flex h-[48px] w-[150px] min-w-0 shrink cursor-pointer items-center justify-start sm:hidden"
          @click="handleHomeClick"
        >
          <SmartImage
            v-if="mobileHomeTopLogoUrl"
            :src="mobileHomeTopLogoUrl"
            alt=""
            class="w-full h-full object-contain object-left"
          />
          <MainLogoIcon v-else class="w-full h-full text-text-1" />
        </div>
      </div>
      <!-- pc左侧 -->
      <div class="hidden items-center sm:flex">
        <div
          class="flex cursor-pointer search rounded-lg items-center justify-center"
          :class="isCompactNav ? 'size-8' : 'size-10'"
          @click="handleToggleSidebar"
        >
          <span
            class="fold-icon-wrap"
            :class="{ 'fold-icon-wrap--open': !props.sidebarCollapsed }"
          >
            <FoldIconH5
              class="fill-none fold-icon-inner"
              :class="[
                isCompactNav ? 'size-[18px]' : 'size-6',
                !props.sidebarCollapsed ? 'text-theme-primary' : 'text-text-1',
                { 'fold-icon-inner--pulse': sidebarFoldPulse }
              ]"
            />
          </span>
        </div>

        <!-- PC端 Logo -->
        <div
          class="flex w-[150px] items-center cursor-pointer"
          :class="isCompactNav ? 'ml-4 h-9' : 'ml-5 h-12'"
          @click="handleHomeClick"
        >
          <SmartImage
            v-if="desktopHomeTopLogoUrl"
            :src="desktopHomeTopLogoUrl"
            alt=""
            class="w-full h-12 object-contain"
          />
          <MainLogoIcon v-else class="w-full h-12 text-text-1" />
        </div>
      </div>

      <!-- 右侧 -->
      <div class="flex min-w-0 items-center justify-end">
        <div
          v-if="!isCompactNav"
          class="hidden sm:flex items-center justify-center cursor-pointer search w-[40px] h-[40px] rounded-lg mr-3 sm:mr-4"
          @click="openExploreModal"
        >
          <SearchIcon class="w-6 h-6 text-icon-2" />
        </div>

        <!-- 未登录状态 -->
        <template v-if="!isLoggedIn">
          <!-- 登入 -->
          <div
            class="flex shrink-0 cursor-pointer items-center justify-center rounded-lg bg-opacity-10 font-bold"
            :class="
              isCompactNav
                ? 'mr-1.5 h-9 w-24 whitespace-nowrap px-2 text-sm leading-4 text-text-1'
                : 'mr-1 h-[35px] min-w-[84px] px-3 text-[16px] sm:mr-2 sm:h-[40px] sm:min-w-[100px] sm:px-4 sm:text-[16px]'
            "
            @click="openLoginModal"
          >
            {{ t('home.sign_In') }}
          </div>
          <!-- 注册 -->
          <div
            class="flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-bold"
            :class="
              isCompactNav
                ? 'mr-3 h-9 w-24 whitespace-nowrap bg-theme-primary px-2 text-sm leading-4 text-text-4'
                : 'btn-primary h-[35px] w-[84px] px-3 text-[14px] sm:mr-4 sm:h-[40px] sm:w-[100px] sm:px-4 sm:text-[16px]'
            "
            @click="openRegisterModal"
          >
            {{ t('home.sign_Up') }}
          </div>
          <button
            v-if="isCompactNav"
            type="button"
            class="search mr-3 flex size-10 shrink-0 items-center justify-center rounded-lg"
            :aria-label="t('notifications.title')"
            @click="openLoginModal"
          >
            <SmartImage :src="bellDefaultImage" alt="" class="size-6" />
          </button>
        </template>

        <!-- 已登录状态 -->
        <template v-else>
          <div
            ref="desktopCurrencyAnchorRef"
            class="hidden sm:flex items-center justify-between bg-bg-3 h-[40px] w-[260px] p-1 rounded-lg mr-3 cursor-pointer"
            :class="{ 'sm:max-md:w-[264px]': !isChatOverlay }"
            @click="openLoggedInCurrencyPopup"
          >
            <div
              class="ml-1 flex items-center justify-center"
              :class="{ 'min-w-0': isCompactNav }"
            >
              <div class="mr-1 h-6 w-6" :class="{ 'shrink-0': isCompactNav }">
                <img
                  :src="currentCurrencyIcon"
                  :alt="currentCurrencyCode"
                  class="h-full w-full object-cover"
                />
              </div>
              <!-- 金额 -->
              <span
                class="text-text-1"
                :class="
                  isCompactNav
                    ? 'truncate text-[13px] font-bold leading-4'
                    : 'text-[14px] font-[600]'
                "
              >
                {{ currentCompactBalanceText }}
              </span>
            </div>
            <!-- 充值 -->
            <div
              class="flex items-center"
              :class="{ 'shrink-0 whitespace-nowrap': isCompactNav }"
            >
              <button
                type="button"
                class="top-nav-currency-arrow-bg mr-1 cursor-pointer bg-opacity-10"
              >
                <svg
                  class="top-nav-currency-arrow top-nav-currency-arrow-pc"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M6 8L10 12L14 8" />
                </svg>
              </button>
              <div
                class="btn-primary cursor-pointer h-8 px-2 flex items-center justify-center rounded-lg"
                :class="
                  isCompactNav
                    ? 'min-w-[77px] text-sm font-bold leading-4'
                    : 'text-[14px] font-[600]'
                "
                @click.stop="openDeposit"
              >
                {{ t('deposit.title') }}
              </div>
            </div>
          </div>

          <!-- H5 余额和充值容器；375 及以下的小屏收紧外边距，给金额多留一点宽度 -->
          <div
            ref="mobileCurrencyAnchorRef"
            class="search top-nav-mobile-balance mr-2 flex h-[33px] min-w-0 max-w-[184px] flex-1 cursor-pointer items-center rounded-lg border border-input-2 p-1 max-[375px]:mr-1 sm:hidden"
            @click="openLoggedInCurrencyPopup"
          >
            <div class="ml-1 mr-1 h-5 w-5 shrink-0 max-[375px]:ml-0">
              <img
                :src="currentCurrencyIcon"
                :alt="currentCurrencyCode"
                class="h-full w-full object-cover"
              />
            </div>
            <!--
              金额 + 下拉箭头：固定一行高并允许换行。
              一行放得下时箭头正常显示，与金额间隔 8px；放不下时箭头整体换到第二行被裁掉，
              宽度优先留给金额（整个余额栏点击都能打开币种列表，箭头只是提示）。
            -->
            <div
              class="mr-1 flex h-6 min-w-0 flex-1 flex-wrap content-start items-center justify-between overflow-hidden"
            >
              <span
                class="max-w-full truncate text-[14px] font-bold leading-6 text-text-1"
              >
                {{ currentCompactBalanceText }}
              </span>
              <button
                type="button"
                class="ml-2 flex shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0"
              >
                <svg
                  class="top-nav-currency-arrow top-nav-currency-arrow--mobile"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M6 8L10 12L14 8" />
                </svg>
              </button>
            </div>
            <!-- 充值按钮 -->
            <div
              class="cursor-pointer w-[26px] h-[26px] shrink-0 text-[14px] font-[600] px-2 flex items-center justify-center btn-primary rounded-lg"
              @click.stop="openDeposit"
            >
              <Jia class="w-3 h-3" />
            </div>
          </div>

          <!-- H5 礼物、通知、头像 -->
          <div class="flex shrink-0 items-center sm:hidden">
            <!-- 礼物图标 -->
            <div
              ref="mobileGiftMenuRef"
              class="relative mr-2 flex h-[33px] w-[33px] cursor-pointer items-center justify-center rounded-lg search max-[375px]:mr-1"
              @click.stop="openRewardClaimPopup"
            >
              <SmartImage
                :src="giftIconSrc"
                alt=""
                class="pointer-events-none h-4 w-4 object-contain"
              />
              <!-- H5 稿 1125÷3：角标 18×12，圆角 4，字号 8，绿底黑字 -->
              <span
                v-if="pendingClaimBadgeText"
                class="absolute -right-[2px] -top-[6px] z-[1] flex h-3 min-w-[18px] items-center justify-center rounded bg-theme-primary px-1 text-[8px] font-[700] leading-none text-black"
              >
                {{ pendingClaimBadgeText }}
              </span>
            </div>
            <!-- 通知图标 -->
            <div
              class="relative flex h-[33px] w-[33px] cursor-pointer items-center justify-center rounded-lg search mr-2 max-[375px]:mr-1"
              @click="handleNotificationClick"
            >
              <SmartImage
                :src="bellIconSrc"
                alt=""
                class="pointer-events-none h-4 w-4 object-contain"
              />
              <span
                v-if="shouldShowUnreadBell"
                class="pointer-events-none absolute -right-[2px] -top-[4px] z-[1] h-2 w-2 rounded-full bg-theme-primary"
              />
            </div>
            <!-- 用户头像 (H5端) -->
            <div
              class="cursor-pointer w-[33px] h-[33px] border-2 border-opacity-15 flex items-center justify-center bg-opacity-5 rounded-full overflow-hidden"
              @click="handleAvatarClick"
            >
              <img
                :src="avatarUrl"
                alt="Avatar"
                class="w-[28px] h-[28px] object-cover"
              />
            </div>
          </div>

          <!-- 礼物图标 -->
          <div
            ref="desktopGiftMenuRef"
            class="relative hidden"
            :class="isChatOverlay ? 'lg:block' : 'md:block'"
          >
            <div
              class="relative mr-3 flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-lg search"
              @click.stop="openRewardClaimPopup"
            >
              <SmartImage
                :src="giftIconSrc"
                alt=""
                class="pointer-events-none h-6 w-6 object-contain"
              />
              <!-- PC 暂无独立稿：按 H5 角标比例略放大 -->
              <span
                v-if="pendingClaimBadgeText"
                class="absolute -right-0.5 -top-1 z-[1] flex h-[14px] min-w-[20px] items-center justify-center rounded bg-theme-primary px-1 text-[10px] font-[700] leading-none text-black"
              >
                {{ pendingClaimBadgeText }}
              </span>
            </div>

            <Teleport v-if="!isMobile" to="body">
              <div ref="desktopGiftPanelRef" class="fixed z-[999] w-0">
                <RewardClaimPopup
                  v-model:visible="showRewardClaimPopup"
                  @deposit="openDeposit"
                  @navigate="closeExploreModal"
                />
              </div>
            </Teleport>
          </div>

          <!-- 聊天和通知容器 (带边框和分隔线) -->
          <div
            class="hidden items-center search h-[40px] rounded-lg mr-3"
            :class="isChatOverlay ? 'lg:flex' : 'sm:flex'"
          >
            <!-- 聊天图标 -->
            <div
              class="hidden md:flex items-center justify-center cursor-pointer w-[40px] h-[40px]"
            >
              <ChatIcon class="w-6 h-6 fill-none" />
            </div>

            <!-- 竖线分隔 -->
            <div class="hidden md:block h-6 w-[1px] bg-[#e4eaf019]"></div>

            <!-- 通知图标 -->
            <div
              class="flex items-center justify-center cursor-pointer w-[40px] h-[40px]"
              @click="handleNotificationClick"
            >
              <SmartImage
                v-if="shouldShowUnreadBell"
                :src="bellUnreadImage"
                alt=""
                class="w-6 h-6"
              />
              <SmartImage
                v-else
                :src="bellDefaultImage"
                alt=""
                class="w-6 h-6"
              />
            </div>
          </div>

          <!-- 用户头像 (PC端) -->
          <div ref="userMenuRef" class="hidden sm:block relative">
            <div
              class="cursor-pointer w-[44px] h-[44px] border-3 border-opacity-15 flex items-center justify-center bg-opacity-5 rounded-full overflow-hidden"
              :class="{ 'mr-2': !isCompactNav }"
              @click="toggleUserMenu"
            >
              <img
                :src="avatarUrl"
                alt="Avatar"
                class="w-[38px] h-[38px] object-cover"
              />
            </div>

            <!-- PC 端下拉菜单 -->
            <Teleport v-if="!isMobile" to="body">
              <div ref="userMenuPanelRef" class="fixed z-[999] w-0">
                <UserMenuDropdown
                  v-model="showUserMenu"
                  @navigate="closeExploreModal"
                />
              </div>
            </Teleport>
          </div>
        </template>

        <!-- 未登录时显示的聊天图标 -->
        <div
          v-if="!isLoggedIn && !isCompactNav"
          class="hidden items-center justify-center cursor-pointer search w-[40px] h-[40px] rounded-lg mr-3 sm:mr-4"
          :class="isChatOverlay ? 'lg:flex' : 'sm:flex'"
        >
          <ChatIcon
            class="w-5 h-5 fill-none translate-y-[2px] translate-x-[2px]"
          />
        </div>

        <!-- 语言和币种选择 (未登录时显示) -->
        <div
          v-if="!isLoggedIn"
          ref="guestLocaleRef"
          class="relative flex w-auto items-center justify-center rounded-lg"
          :class="isCompactNav ? 'h-9' : 'h-10'"
        >
          <div class="relative flex items-center rounded-lg overflow-hidden">
            <div
              class="search hidden cursor-pointer items-center justify-center sm:flex"
              :class="isCompactNav ? 'size-9' : 'size-10'"
              @click="toggleGuestLocalePopup"
            >
              <LanguageIcon
                class="fill-none"
                :class="isCompactNav ? 'size-5' : 'size-6'"
              />
            </div>
            <template v-if="localeStore.currentCurrency !== 'none'">
              <div
                class="absolute top-2 w-px bg-opacity-10"
                :class="isCompactNav ? 'left-9 h-5' : 'left-10 h-6'"
              ></div>
              <div
                class="search hidden w-auto cursor-pointer items-center justify-center px-2 sm:flex"
                :class="
                  isCompactNav
                    ? 'h-9 text-sm font-bold leading-4 text-text-2'
                    : 'h-10'
                "
                @click="toggleGuestLocalePopup"
              >
                <span :class="{ text: !isCompactNav }">{{
                  localeStore.currentCurrency
                }}</span>
              </div>
            </template>
          </div>
          <Teleport v-if="!isMobile" to="body">
            <div ref="guestLocalePanelRef" class="fixed z-[999] w-0">
              <GuestLocaleCurrencyPopup v-model="showGuestLocalePopup" />
            </div>
          </Teleport>
        </div>
      </div>
    </div>

    <!-- 选择弹窗 -->
    <SelectModal
      v-model="showModal"
      :type="modalType"
      @select-language="handleLanguageChange"
      @select-currency="handleCurrencyChange"
    />

    <RewardClaimPopup
      v-if="isMobile"
      ref="mobileRewardClaimPopupRef"
      v-model:visible="showRewardClaimPopup"
      inline
      @deposit="openDeposit"
    />

    <Teleport to="body">
      <CurrencyPopup
        v-model:visible="showCurrencyPopup"
        :desktop="!isMobile"
        :desktop-anchor="currencyPopupAnchor"
        :selected-currency="currentCurrencyCode"
        :options="currencyOptions"
        @select="handleLoggedInCurrencySelect"
      />
    </Teleport>

    <!-- PC 搜索弹窗 -->
    <ExploreDesktop v-model="showExplorehModal" />

    <!-- <DepositPop v-model="showDepositPop" /> -->
  </header>
</template>

<script setup lang="ts">
import ExploreDesktop from '@/components/explore/desktop/index.vue'
import GuestLocaleCurrencyPopup from '@/components/GuestLocaleCurrencyPopup.vue'
import SelectModal from '@/components/SelectModal.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useDepositPageRefresh } from '@/composables/useDepositPageRefresh'
import { useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import { useUserBalancePolling } from '@/composables/useUserBalancePolling'
import bellDefaultImage from '@/static/img/bell.png'
import bellUnreadImage from '@/static/img/bell_n.png'
import topNavBellLight from '@/static/img/top-nav-bell-light.png'
import topNavBell from '@/static/img/top-nav-bell.png'
import topNavGiftLight from '@/static/img/top-nav-gift-light.png'
import topNavGift from '@/static/img/top-nav-gift.png'
import ChatIcon from '@/static/svg/chat.svg?component'
import FoldIconH5 from '@/static/svg/foldH5.svg?component'
import LanguageIcon from '@/static/svg/language.svg?component'
import Jia from '@/static/svg/login/jia.svg?component'
import MainLogoIcon from '@/static/svg/main-logo.svg?component'
import SearchIcon from '@/static/svg/search.svg?component'
import { useAuthModalStore } from '@/stores/authModal'
import { useLayoutStore } from '@/stores/layout'
import { useLocaleStore } from '@/stores/locale'
import { useNotificationIndicatorStore } from '@/stores/notificationIndicator'
import { useRewardCenterStore } from '@/stores/rewardCenter'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useThemeStore } from '@/stores/theme'
import { useUserStore } from '@/stores/user'
import {
  stripLocalePrefix,
  withLocalePrefix,
  type Locale
} from '@/utils/locale'
import { resolveProfileAvatarUrl } from '@/utils/profile-customization'
import { getCurrentLocale, navigateTo } from '@/utils/router'
import UserMenuDropdown from '@/views/personalCenter/components/UserMenuDropdown.vue'
import CurrencyPopup from '@/views/settings/preferences/currency-popup.vue'
// import DepositPop from '@/views/wallet/deposit/components/DepositPop.vue'
import RewardClaimPopup from '@/views/reward-center/components/RewardClaimPopup.vue'
import { storeToRefs } from 'pinia'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
  type Ref
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

const { t } = useI18n()
const authModalStore = useAuthModalStore()
const localeStore = useLocaleStore()
const layoutStore = useLayoutStore()
const notificationIndicatorStore = useNotificationIndicatorStore()
const rewardCenterStore = useRewardCenterStore()
const siteConfigStore = useSiteConfigStore()
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const isMobile = useIsMobile()
const isChatOverlay = computed(() => route.meta.desktopOverlay === true)
const isMdUp = useMediaQuery('(min-width: 768px)')
const isCompactNav = computed(
  () => !isMobile.value && !isMdUp.value && !isChatOverlay.value
)
useUserBalancePolling()
const { userInfo } = storeToRefs(userStore)
const { visible: showLoginModal } = storeToRefs(authModalStore)
const { hasUnread } = storeToRefs(notificationIndicatorStore)
const { pendingClaimCount } = storeToRefs(rewardCenterStore)
const { currentCurrency, currentLanguage } = storeToRefs(localeStore)

const props = withDefaults(
  defineProps<{
    sidebarCollapsed?: boolean
  }>(),
  {
    sidebarCollapsed: false
  }
)

const emit = defineEmits<{
  'toggle-sidebar': []
  'notification-click': []
  'return-home': [path: string]
}>()

const showModal = ref(false)
const modalType = ref<'language' | 'currency'>('language')
const showGuestLocalePopup = ref(false)
const guestLocaleRef = ref<HTMLElement | null>(null)
const showCurrencyPopup = ref(false)
const currencyPopupAnchor = ref<PopupAnchorRect | null>(null)

const showExplorehModal = ref(false)
// const showDepositPop = ref(false)
const showRewardClaimPopup = ref(false)
const mobileGiftMenuRef = ref<HTMLElement | null>(null)
const mobileRewardClaimPopupRef =
  ref<ComponentPublicInstance<RewardClaimPopupExpose> | null>(null)
const desktopGiftMenuRef = ref<HTMLElement | null>(null)

// 用户菜单下拉框
const showUserMenu = ref(false)
const topNavRef = ref<HTMLElement | null>(null)
const userMenuRef = ref<HTMLElement | null>(null)

// 保留各菜单原来的 right-0 和顶部偏移，定位容器跟随入口的右边缘和高度。
function useDesktopMenuPanel(
  open: Ref<boolean>,
  anchorRef: Ref<HTMLElement | null>
) {
  const panelRef = ref<HTMLElement | null>(null)
  watch(
    [open, anchorRef, panelRef],
    ([visible, anchor, panel], _, onCleanup) => {
      const nav = topNavRef.value
      if (!visible || !anchor || !panel || !nav) return

      const updatePosition = () => {
        const { top, right, height } = anchor.getBoundingClientRect()
        panel.hidden = !height
        panel.style.top = `${top}px`
        panel.style.left = `${right}px`
        panel.style.height = `${height}px`
      }
      updatePosition()
      const observer = new ResizeObserver(updatePosition)
      observer.observe(nav)
      observer.observe(anchor)
      onCleanup(() => observer.disconnect())
    },
    { flush: 'post' }
  )
  return panelRef
}

const userMenuPanelRef = useDesktopMenuPanel(showUserMenu, userMenuRef)
const desktopGiftPanelRef = useDesktopMenuPanel(
  showRewardClaimPopup,
  desktopGiftMenuRef
)
const guestLocalePanelRef = useDesktopMenuPanel(
  showGuestLocalePopup,
  guestLocaleRef
)

const desktopCurrencyAnchorRef = ref<HTMLElement | null>(null)
const mobileCurrencyAnchorRef = ref<HTMLElement | null>(null)

type PopupAnchorRect = {
  top: number
  left: number
  width: number
  height: number
}

type RewardClaimPopupExpose = {
  getPanelEl: () => HTMLElement | null
}

// 是否已登录
const isLoggedIn = computed(() => {
  return Boolean(userInfo.value?.traceId)
})

// sy/dlicgh: channelId 3 为 PC，4 为 H5；logo 需要跟随当前语言切换。
// H5 未登录用 homeTopVersion，登录后用 signLogoUrl。
const desktopHomeTopLogoUrl = computed(() =>
  siteConfigStore.getHomeTopLogoUrl(3, currentLanguage.value)
)
const mobileHomeTopLogoUrl = computed(() =>
  isLoggedIn.value
    ? siteConfigStore.getSignLogoUrl(4, currentLanguage.value)
    : siteConfigStore.getHomeTopLogoUrl(4, currentLanguage.value)
)
const ensureHomeTopLogoConfig = () => {
  void siteConfigStore.initSiteConfig()
}

const HOME_PENDING_POLL_MS = 60_000
let homePendingPollTimer: ReturnType<typeof setInterval> | null = null

const isHomeRoute = computed(() => {
  const name = String(route.name || '')
  return name === 'Home' || name === 'LocaleHome'
})

const pendingClaimBadgeText = computed(() => {
  const count = pendingClaimCount.value
  if (count <= 0) {
    return ''
  }
  return count > 99 ? '99+' : String(count)
})

const refreshPendingClaimCount = (silent = true) => {
  if (!isLoggedIn.value) {
    return
  }

  void rewardCenterStore.fetchPendingRewards({ silent })
}

const stopHomePendingPoll = () => {
  if (homePendingPollTimer == null) {
    return
  }

  clearInterval(homePendingPollTimer)
  homePendingPollTimer = null
}

const startHomePendingPoll = () => {
  stopHomePendingPoll()

  if (!isLoggedIn.value || !isHomeRoute.value) {
    return
  }

  homePendingPollTimer = setInterval(() => {
    if (!isLoggedIn.value || !isHomeRoute.value) {
      stopHomePendingPoll()
      return
    }

    // 60s 轮询：静默刷新，不打断弹窗列表
    refreshPendingClaimCount(true)
  }, HOME_PENDING_POLL_MS)
}

/** 已登录：任意页静默拉一次角标；仅首页开启 60s 轮询；离开首页只停轮询 */
const syncPendingClaimCount = () => {
  if (!isLoggedIn.value) {
    stopHomePendingPoll()
    return
  }

  refreshPendingClaimCount(true)

  if (isHomeRoute.value) {
    startHomePendingPoll()
    return
  }

  stopHomePendingPoll()
}

// 顶部导航显示通知图标时，PC/H5 均按同一未读规则切换铃铛图片。
const shouldShowUnreadBell = computed(() => {
  return isLoggedIn.value && hasUnread.value
})

const { theme } = storeToRefs(useThemeStore())
const giftIconSrc = computed(() =>
  theme.value === 'light' ? topNavGiftLight : topNavGift
)
const bellIconSrc = computed(() =>
  theme.value === 'light' ? topNavBellLight : topNavBell
)

// 用户头像 URL
const avatarUrl = computed(() => {
  return resolveProfileAvatarUrl(userInfo.value?.headPortrait)
})
const isH5MenuActive = computed(() => stripLocalePrefix(route.path) === '/menu')

const FOLD_ICON_ANIM_MS = 300
const h5FoldPulse = ref(false)
const sidebarFoldPulse = ref(false)
let h5FoldPulseTimer: ReturnType<typeof setTimeout> | undefined
let sidebarFoldPulseTimer: ReturnType<typeof setTimeout> | undefined

const runFoldIconScalePulse = (target: 'h5' | 'sidebar') => {
  const pulse = target === 'h5' ? h5FoldPulse : sidebarFoldPulse
  pulse.value = false
  const existingTimer =
    target === 'h5' ? h5FoldPulseTimer : sidebarFoldPulseTimer
  if (existingTimer) {
    clearTimeout(existingTimer)
  }
  requestAnimationFrame(() => {
    pulse.value = true
    const timerId = setTimeout(() => {
      pulse.value = false
    }, FOLD_ICON_ANIM_MS)
    if (target === 'h5') {
      h5FoldPulseTimer = timerId
    } else {
      sidebarFoldPulseTimer = timerId
    }
  })
}

const {
  currentCurrencyCode,
  currentCurrencyIcon,
  // 顶部余额按 M / B / T 缩写展示（PC 与 H5 共用），其他页面仍用完整金额。
  currentCompactBalanceText,
  currencyOptions,
  setDisplayCurrency
} = useDisplayCurrency(
  computed(() =>
    stripLocalePrefix(route.path) === '/hash-game'
      ? localeStore.selectedDisplayCurrency
      : undefined
  )
)

// 同步同账号在其他标签页更新后的本地用户信息。
const handleStorageChange = () => {
  userStore.syncStoredUserData()
  siteConfigStore.syncStoredConfig()
}

// 顶部导航可见时触发普通通知未读刷新：仅拉 promotions / system 两类消息。
const refreshVisibleNotificationIndicator = async () => {
  if (!isLoggedIn.value) {
    return
  }

  await notificationIndicatorStore.refreshStaticUnread()
}

// 登录成功后主动刷新普通通知未读态，便于首页首次展示正确铃铛状态。
const handleLoginStateChange = (
  loggedIn: boolean,
  previousLoggedIn?: boolean
) => {
  if (!loggedIn) {
    stopHomePendingPoll()
    rewardCenterStore.resetPendingRewards()
    return
  }

  if (previousLoggedIn) {
    return
  }

  // 1. 登录成功：请求一次待领取数量
  void notificationIndicatorStore.refreshStaticUnread()
  refreshPendingClaimCount(true)
  // 若登录后落在首页，同时开启 60s 轮询
  if (isHomeRoute.value) {
    startHomePendingPoll()
  }
}

// TopNav 仍显示时路由切换后主动刷新普通通知未读态，保证 PC/H5 铃铛图片同步。
const handleTopNavRouteChange = (path: string, previousPath?: string) => {
  if (path === previousPath || !isLoggedIn.value) {
    return
  }

  void notificationIndicatorStore.refreshStaticUnread()
}

// 页面从后台回到前台时，只要顶部导航当前规则允许，就主动刷新普通通知未读态。
const handleVisibilityChange = () => {
  if (document.visibilityState !== 'visible') {
    return
  }

  void refreshVisibleNotificationIndicator()
}

const handleDocumentClick = (event: MouseEvent) => {
  const target = event.target as Node | null
  if (!target) {
    return
  }

  if (
    showUserMenu.value &&
    userMenuRef.value &&
    !userMenuRef.value.contains(target) &&
    !userMenuPanelRef.value?.contains(target)
  ) {
    showUserMenu.value = false
  }

  if (
    showGuestLocalePopup.value &&
    guestLocaleRef.value &&
    !guestLocaleRef.value.contains(target) &&
    !guestLocalePanelRef.value?.contains(target)
  ) {
    showGuestLocalePopup.value = false
  }

  if (!showRewardClaimPopup.value) {
    return
  }

  if (isMobile.value) {
    const inGift = mobileGiftMenuRef.value?.contains(target)
    const panel = mobileRewardClaimPopupRef.value?.getPanelEl()
    const inPanel = panel?.contains(target)
    if (!inGift && !inPanel) {
      showRewardClaimPopup.value = false
    }
    return
  }

  if (
    desktopGiftMenuRef.value &&
    !desktopGiftMenuRef.value.contains(target) &&
    !desktopGiftPanelRef.value?.contains(target)
  ) {
    showRewardClaimPopup.value = false
  }
}

// 菜单重复进入当前页时不会触发路径监听，导航入口也需主动关闭搜索。
const closeExploreModal = () => {
  showExplorehModal.value = false
}

// PC/H5 视口模式切换时关闭顶部导航的临时弹层，避免端专属弹窗跨布局残留。
const closeTransientTopNavPopups = () => {
  showModal.value = false
  showGuestLocalePopup.value = false
  showCurrencyPopup.value = false
  closeExploreModal()
  // showDepositPop.value = false
  showRewardClaimPopup.value = false
  showUserMenu.value = false
  currencyPopupAnchor.value = null
}

// 组件挂载时加载用户信息
onMounted(() => {
  userStore.syncStoredUserData()
  siteConfigStore.syncStoredConfig()
  ensureHomeTopLogoConfig()
  window.addEventListener('storage', handleStorageChange)
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  void refreshVisibleNotificationIndicator()
  // 已登录：任意页拉一次角标；首页再开 60s 轮询
  syncPendingClaimCount()
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorageChange)
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  stopHomePendingPoll()
  if (h5FoldPulseTimer) {
    clearTimeout(h5FoldPulseTimer)
  }
  if (sidebarFoldPulseTimer) {
    clearTimeout(sidebarFoldPulseTimer)
  }
})

// 监听登录弹窗关闭，重新同步用户信息，供后续登录态判断使用。
watch(showLoginModal, visible => {
  if (!visible) {
    userStore.syncStoredUserData()
  }
})

// 视口跨 PC/H5 断点时，先关闭当前端的顶部弹窗，再由 MainLayout 统一回首页。
watch(isMobile, () => {
  closeTransientTopNavPopups()
  ensureHomeTopLogoConfig()
})

watch(currentLanguage, () => {
  ensureHomeTopLogoConfig()
})

// 监听登录态变化，在登录成功后主动拉取普通通知未读状态。
watch(isLoggedIn, (loggedIn, previousLoggedIn) => {
  handleLoginStateChange(loggedIn, previousLoggedIn)
})

// 路径切换后关闭搜索，分类等查询参数变化时保持打开。
watch(
  () => route.path,
  (path, previousPath) => {
    closeExploreModal()
    handleTopNavRouteChange(path, previousPath)
  }
)

// 进入首页：再拉一次并开轮询；离开首页只停轮询，保留角标数据
watch(isHomeRoute, (onHome, wasOnHome) => {
  if (onHome && !wasOnHome) {
    syncPendingClaimCount()
    return
  }

  if (!onHome) {
    stopHomePendingPoll()
  }
})

// 切币种：已登录立刻刷新角标（不依赖弹窗 / 60s）
watch(currentCurrency, (nextCurrency, previousCurrency) => {
  if (!isLoggedIn.value || nextCurrency === previousCurrency) {
    return
  }

  refreshPendingClaimCount(true)
})

const handleToggleSidebar = () => {
  runFoldIconScalePulse('sidebar')
  emit('toggle-sidebar')
}

const toggleGuestLocalePopup = () => {
  showModal.value = false
  showGuestLocalePopup.value = !showGuestLocalePopup.value
}

const openLanguageModal = () => {
  showGuestLocalePopup.value = false
  modalType.value = 'language'
  showModal.value = true
}

const updateCurrencyPopupAnchor = () => {
  const anchorElement = isMobile.value
    ? mobileCurrencyAnchorRef.value
    : desktopCurrencyAnchorRef.value

  if (!isMobile.value && anchorElement) {
    const rect = anchorElement.getBoundingClientRect()
    currencyPopupAnchor.value = {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height
    }
  } else {
    currencyPopupAnchor.value = null
  }
}

const openLoggedInCurrencyPopup = () => {
  updateCurrencyPopupAnchor()
  showCurrencyPopup.value = true
}

// 切换紧凑布局后，余额入口的右边缘会随菜单项显隐而移动。
watch(
  isCompactNav,
  () => {
    if (showCurrencyPopup.value && !isMobile.value) updateCurrencyPopupAnchor()
  },
  { flush: 'post' }
)

const openLoginModal = () => {
  authModalStore.openLoginModal()
}

const openRegisterModal = () => {
  authModalStore.openRegisterModal()
}

const openExploreModal = () => {
  showExplorehModal.value = true
}

const handleHomeClick = () => {
  closeExploreModal()
  if (isMobile.value) {
    emit('return-home', withLocalePrefix('/', getCurrentLocale()))
  }
  navigateTo('/')
}

const handleLanguageChange = (code: Locale) => {
  localeStore.setLanguage(code)
}

const handleCurrencyChange = (code: string) => {
  localeStore.selectCurrency(code)
}

const { refreshDepositPage } = useDepositPageRefresh()

const handleLoggedInCurrencySelect = (code: string) => {
  setDisplayCurrency(code)

  if (!isMobile.value && stripLocalePrefix(route.path) === '/deposit') {
    refreshDepositPage()
  }
}

const openDeposit = () => {
  closeExploreModal()
  showCurrencyPopup.value = false
  showUserMenu.value = false
  showRewardClaimPopup.value = false
  // 暂时修改：点击充值跳转至独立充值页面
  navigateTo('/deposit')
}

const openRewardClaimPopup = () => {
  if (!isLoggedIn.value) {
    openLoginModal()
    return
  }

  showCurrencyPopup.value = false
  showUserMenu.value = false

  const willOpen = !showRewardClaimPopup.value
  showRewardClaimPopup.value = willOpen

  // 礼物入口全局可用：关→开时必须拉待领取（有数据则静默，避免卸列表）
  if (willOpen) {
    void rewardCenterStore.fetchPendingRewards({
      silent: rewardCenterStore.pendingClaimCount > 0
    })
  }
}

const toggleH5Menu = () => {
  if (isH5MenuActive.value) {
    const { back } = router.options.history.state
    const previousPath =
      typeof back === 'string' &&
      stripLocalePrefix(router.resolve(back).path) !== '/menu'
        ? back
        : null
    const targetPath = withLocalePrefix(
      previousPath ?? '/',
      currentLanguage.value
    )
    const targetRoute = router.resolve(targetPath)
    if (stripLocalePrefix(targetRoute.path) === '/') {
      emit('return-home', targetRoute.fullPath)
    } else {
      runFoldIconScalePulse('h5')
    }

    if (targetPath === previousPath) {
      router.back()
    } else {
      void router.replace(targetPath)
    }
    return
  }

  runFoldIconScalePulse('h5')
  navigateTo('/menu')
}

// 处理通知图标点击。
const handleNotificationClick = () => {
  emit('notification-click')
}

// 切换用户菜单
const toggleUserMenu = () => {
  showRewardClaimPopup.value = false
  showUserMenu.value = !showUserMenu.value
}

// H5 点击头像
const handleAvatarClick = () => {
  navigateTo('/personal-center')
}

defineExpose({
  openLanguageModal,
  isExploreOpen: showExplorehModal
})
</script>

<style scoped>
.top-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: v-bind('layoutStore.TOPNAV_HEIGHT + "px"');
  background-color: var(--color-background-level-2);
  z-index: 50;
  overflow: visible;
}
/* 下载栏显示时，导航紧接下载栏；关闭后恢复原来的顶部定位。 */
.top-nav.top-nav-below-download {
  top: var(--app-shell-top-safe-offset);
}
.top-nav-inner {
  --top-nav-scale: 1;
  height: v-bind('layoutStore.TOPNAV_HEIGHT + "px"');
  transform: scale(var(--top-nav-scale));
  transform-origin: left center;
}
.search {
  background-color: var(--color-background-level-3);
}
.fold-icon-wrap {
  color: var(--color-icon-level-2);
  align-items: center;
  justify-content: center;
  transform-origin: center;
  transform: rotate(0deg);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  backface-visibility: hidden;
}
.fold-icon-wrap--open {
  transform: rotate(180deg);
}
.fold-icon-inner {
  display: block;
  transform-origin: center;
  transform-box: fill-box;
  transform: scale(1);
}
.fold-icon-inner--pulse {
  animation: fold-icon-scale 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes fold-icon-scale {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(0.9);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fold-icon-wrap {
    transition-duration: 0.01ms;
  }
  .fold-icon-inner--pulse {
    animation: none;
  }
}
.top-nav-currency-arrow-bg {
  width: 24px;
  height: 24px;
  border: 0;
  padding: 0;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.top-nav-currency-arrow {
  width: 20px;
  height: 20px;
  color: var(--color-icon-level-2);
  display: block;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  shape-rendering: geometricPrecision;
}
.top-nav-currency-arrow-pc {
  width: 16px;
  height: 16px;
}
.top-nav-currency-arrow--mobile {
  width: 12px;
  height: 12px;
}
.text {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-level-2);
}
</style>
