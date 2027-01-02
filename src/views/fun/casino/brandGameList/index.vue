<template>
  <div>
    <div v-if="isMobile" class="min-h-svh bg-bg-1">
      <H5Header :title="pageTitle" />
      <div class="px-[14px] pt-2.5 pb-4">
        <pageStyle2 :query-options="queryOptions" />
      </div>
    </div>

    <div v-else class="w-full p-4">
      <div :class="PC_EIGHT_COL_CENTERED_WRAP_CLASS">
        <TabletPageHeader class="mb-4" :title="pageTitle" />
        <div class="mb-4 hidden items-center gap-3 lg:flex">
          <button
            type="button"
            class="flex size-[33px] items-center justify-center rounded-md bg-opacity-5"
            @click="handleBack"
          >
            <ArrowLeftIcon class="h-3.5 w-3.5 text-text-1" />
          </button>
          <h1 class="brand-game-list-title font-inter text-base font-semibold text-text-1">
            {{ pageTitle }}
          </h1>
        </div>

        <pageStyle2 :query-options="queryOptions" />
      </div>
      <CommonFooter class="mt-[40px]" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { scrollPageTo } from '@/utils/pageScroll'

import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import { computed, inject, nextTick, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import H5Header from '@/components/common/H5Header.vue'
import CommonFooter from '@/components/commonFooter.vue'
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import { useIsMobile } from '@/composables/useMediaQuery'
import { PC_EIGHT_COL_CENTERED_WRAP_CLASS } from '@/composables/usePcGameCardLayout'
import pageStyle2 from '../components/pageStyle2.vue'

interface Props {
  brandCode: string
  brandName?: string
}

const props = defineProps<Props>()

const { t } = useI18n()
const router = useRouter()
const route = inject(routerViewLocationKey, router.currentRoute)
const isMobile = useIsMobile()

const brandCode = computed(() => String(props.brandCode || '').trim())
const pageTitle = computed(() => {
  const normalizedBrandName = String(props.brandName || '').trim()

  if (normalizedBrandName) {
    return normalizedBrandName
  }

  return t('sidebar_menu.casino.children.game_providers')
})
const queryOptions = computed(() => ({
  rowType: 3,
  pageSize: isMobile.value ? 27 : 32,
  brandCodes: brandCode.value ? [brandCode.value] : []
}))

const handleBack = () => {
  router.back()
}

const scrollPageToTop = () => {
  nextTick(() => {
    scrollPageTo({
      top: 0,
      behavior: 'auto'
    })
  })
}

onMounted(() => {
  scrollPageToTop()
})

watch(
  () => route.value.fullPath,
  () => {
    scrollPageToTop()
  }
)
</script>

<style scoped lang="scss">
.brand-game-list-title {
  margin: 0;
  line-height: 22px;
}
</style>
