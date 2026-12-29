<template>
  <div class="min-h-full bg-bg-1">
    <template v-if="isMobile">
      <H5Header :title="t('legalPage.title')" />
      <main class="p-3.5">
        <section class="rounded-[10px] bg-bg-2 p-3.5">
          <LegalContent :mobile="true" />
        </section>
      </main>
    </template>

    <template v-else>
      <main class="mx-auto max-w-[1336px] p-4 lg:p-[24px]">
        <TabletPageHeader class="mb-4" :title="$t('menu.legal')" />
        <section class="rounded-[16px] bg-bg-2 p-[24px]">
          <LegalContent />
        </section>
      </main>
      <CommonFooter />
    </template>
  </div>
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import CommonFooter from '@/components/commonFooter.vue'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import LegalContent from './components/LegalContent.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const isMobile = useIsMobile()
</script>
