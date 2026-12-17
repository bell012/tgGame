<template>
  <div
    class="mx-auto px-[14px] pt-4 lg:pt-[14px]"
    :class="wideContent ? 'max-w-[1396px]' : 'max-w-[1336px]'"
  >
    <h2 class="mb-4 text-xl font-bold text-text-1">{{ $t('activityPromotions.title') }}</h2>
    <div class="flex flex-col gap-4 lg:flex-row lg:justify-center lg:gap-6">
      <aside class="min-w-0 shrink-0 lg:w-[calc(100%*280/1308)]">
        <nav
          ref="menu"
          class="scrollbar-none -mx-3.5 flex gap-2 overflow-x-auto px-4 max-lg:select-none lg:mx-0 lg:block lg:space-y-2 lg:overflow-visible lg:rounded-xl lg:bg-bg-2 lg:p-4"
        >
          <div
            :aria-current="isComprehensiveActive ? 'page' : undefined"
            :title="$t('activityPromotions.comprehensive')"
            :class="getPromotionGroupDesktopTabClass(isComprehensiveActive)"
            @click="goGroup(PROMOTION_COMPREHENSIVE_GROUP_CODE)"
          >
            <PromotionGroupIcon
              :src="comprehensiveIcon"
              :active="isComprehensiveActive"
              class="size-[18px] lg:size-6"
            />
            <span class="truncate">{{ $t('activityPromotions.comprehensive') }}</span>
          </div>
          <div
            v-for="group in groups"
            :key="group.rowId"
            :aria-current="isPromotionGroupActive(group, activeGroupCode) ? 'page' : undefined"
            :title="getLanguageName(group.groupName)"
            :class="
              getPromotionGroupDesktopTabClass(isPromotionGroupActive(group, activeGroupCode))
            "
            @click="goGroup(getPromotionGroupRouteKey(group))"
          >
            <PromotionGroupIcon
              v-if="getGroupIcon(group)"
              :src="getGroupIcon(group)"
              :active="isPromotionGroupActive(group, activeGroupCode)"
              class="size-[18px] lg:size-6"
            />
            <span v-else class="size-[18px] shrink-0 rounded bg-bg-3 lg:size-6" />
            <span class="truncate">{{ getLanguageName(group.groupName) }}</span>
          </div>
        </nav>
      </aside>

      <main class="min-w-0 lg:flex-1">
        <slot />
      </main>
    </div>
  </div>

  <CommonFooter />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { ActivityGroupItem } from '@/api/interface/activity'
import CommonFooter from '@/components/commonFooter.vue'
import { useHorizontalScroll } from '@/composables/useHorizontalScroll'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useLayoutStore } from '@/stores/layout'
import comprehensiveIcon from '@/static/img/explore/comprehensive.svg?url'
import PromotionGroupIcon from './components/PromotionGroupIcon.vue'
import { navigateTo } from '@/utils/router'
import {
  getLanguageName,
  getPromotionGroupDesktopTabClass,
  getPromotionGroupIcon,
  getPromotionGroupRouteKey,
  isPromotionComprehensiveActive,
  isPromotionGroupActive,
  PROMOTION_COMPREHENSIVE_GROUP_CODE
} from './shared'

const props = defineProps<{
  groups: ActivityGroupItem[]
  activeGroupCode: string
  wideContent?: boolean
}>()

const route = useRoute()
const isComprehensiveActive = computed(() => isPromotionComprehensiveActive(props.activeGroupCode))
const menu = ref<HTMLElement | null>(null)
const layoutStore = useLayoutStore()
const isHorizontal = useMediaQuery(`not all and (min-width: ${layoutStore.PC_BREAKPOINT}px)`)
const { viewport, centerItem } = useHorizontalScroll()

const centerActiveGroup = () => {
  const active = viewport.value?.querySelector<HTMLElement>('[aria-current="page"]')
  if (active) void centerItem(active)
}

// 仅在横向布局启用拖动，侧栏展开或窗口缩放时重新定位当前分类。
watch([menu, isHorizontal], ([element, horizontal], _, onCleanup) => {
  viewport.value = horizontal ? element : null
  if (!viewport.value) return
  centerActiveGroup()
  if (typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(centerActiveGroup)
  observer.observe(viewport.value)
  onCleanup(() => observer.disconnect())
})

watch([() => props.activeGroupCode, () => props.groups], centerActiveGroup, { flush: 'post' })

const isPromotionsDetailRoute = () => {
  const routeName = String(route.name || '').replace(/^Locale/, '')
  return routeName === 'promotionsDetail'
}

const getGroupIcon = (group: ActivityGroupItem) => {
  return getPromotionGroupIcon(group, props.activeGroupCode)
}

const goGroup = (groupCode?: string) => {
  if (!groupCode) {
    return
  }

  if (!isPromotionsDetailRoute() && groupCode === props.activeGroupCode) {
    centerActiveGroup()
    return
  }

  navigateTo(`/promotions/${groupCode}`)
}
</script>
