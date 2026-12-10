<template>
  <div v-if="isReady">
    <MultiReferralPage v-if="agentType === 2" />
    <SingleReferralPage v-else />
  </div>
</template>

<script setup lang="ts">
import { useSiteConfigStore } from '@/stores/siteConfig'
import { computed, onMounted, ref } from 'vue'
import MultiReferralPage from './multi/index.vue'
import SingleReferralPage from './single/index.vue'

const siteConfigStore = useSiteConfigStore()
const isReady = ref(false)
const agentType = computed(() => Number(siteConfigStore.config?.baseSiteConfig?.agent_type))

onMounted(async () => {
  await siteConfigStore.initSiteConfig()
  isReady.value = true
})
</script>
