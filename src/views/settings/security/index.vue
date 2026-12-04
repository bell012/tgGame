<template>
  <div>
    <MobileLayout v-if="isMobile" />

    <SettingsLayout v-else current-tab="security">
      <div class="bg-bg-2 rounded-xl overflow-hidden">
        <PcLayout />
      </div>
    </SettingsLayout>
  </div>
</template>

<script setup lang="ts">
import { onActivated, onMounted } from 'vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useUserStore } from '@/stores/user'
import MobileLayout from './mobile-layout.vue'
import PcLayout from './pc-layout.vue'
import SettingsLayout from '../index.vue'

const isMobile = useIsMobile()
const userStore = useUserStore()

const refreshUserData = () => {
  void userStore.refreshCurrentUserData()
}

onMounted(refreshUserData)
onActivated(refreshUserData)
</script>

<style scoped lang="scss"></style>
