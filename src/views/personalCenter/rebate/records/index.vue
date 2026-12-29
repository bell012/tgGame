<template>
  <section class="min-h-svh bg-bg-1">
    <div class="bg-bg-1" style="font-family: Inter, avertastd, sans-serif">
      <H5Header
        :title="t('rebatePage.records.title')"
        :show-sort="true"
        :right-icon="supportHeaderIcon"
        @sort="handleSupportClick"
      />

      <main class="px-[14px] pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[14px]">
        <RebateRecordsContent />
      </main>
    </div>
  </section>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { useI18n } from 'vue-i18n'
import RebateRecordsContent from '../components/records/RebateRecordsContent.vue'

const { t } = useI18n()
const supportHeaderIcon = CustomerServiceIcon
const { open: openOnlineCustomer } = useOnlineCustomerService()

/** 打开在线客服入口，根据后台配置进入第三方客服或原生客服页。 */
const handleSupportClick = () => {
  openOnlineCustomer()
}
</script>
