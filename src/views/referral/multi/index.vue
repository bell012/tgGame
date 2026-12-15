<template>
  <H5Layout
    v-if="isMobile"
    :claimable-amount="claimableAmount"
    :claim-disabled="userStore.isTrialAccount"
    :commission-amounts="commissionAmounts"
    :promotion-link="promotionLink"
    :qr-code-url="qrCodeUrl"
    :invite-code="inviteCode"
    :date-label="dateLabel"
    :team-values="teamValues"
    :team-summary="teamSummary"
    @claim="handleClaimClick"
    @save-qr-code="handleH5SaveQrCode"
    @copy-link="handleCopyLink"
    @copy-code="handleCopyCode"
    @open-date-filter="showDateFilterPopup = true"
    @register="router.push(withLocalePrefix('/referral/multi/register', locale))"
    @performance="router.push(withLocalePrefix('/referral/multi/performance', locale))"
  />
  <PcLayout
    v-else
    :claimable-amount="claimableAmount"
    :claim-disabled="userStore.isTrialAccount"
    :promotion-link="promotionLink"
    :qr-code-url="qrCodeUrl"
    :invite-code="inviteCode"
    :date-label="dateLabel"
    :selected-date-type="selectedDateType"
    :overview="overview"
    :team-values="teamValues"
    :team-summary="teamSummary"
    @claim="handleClaimClick"
    @copy-link="handleCopyLink"
    @copy-code="handleCopyCode"
    @view-qr="handleViewQrCode"
    @select-date="selectedDateType = $event"
  />

  <ClaimSuccessPopup
    v-model:visible="showClaimPopup"
    :amount="claimableAmount"
    @confirm="handleConfirmClaim"
  />
  <PcQrCodePopup
    :visible="showPcQrCodePopup && !isMobile"
    :qr-code-url="qrCodeUrl"
    @close="showPcQrCodePopup = false"
    @save="handleSaveQrCode"
  />

  <FilterPopup
    v-model:visible="showDateFilterPopup"
    v-model="dateFilterValues"
    :filter-groups="dateFilterGroups"
    :title-text="t('referral.multi.dateSelection')"
    :apply-text="t('referral.common.apply')"
    @apply="handleDateFilterApply"
  />
</template>

<script setup lang="ts">
import Api from '@/api'
import type { MultiAgentPerformanceResult, MultiAgentTeamResult } from '@/api/interface/agent-multi'
import type { MultiAgentDateType } from '@/api/modules/agent-multi'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { copyTextWithFallback } from '@/utils/clipboard'
import { formatBalance, withLocalePrefix } from '@/utils/locale'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'
import { globalShowToast } from '@/utils/toast'
import QRCode from 'qrcode'
import { showImagePreview } from 'vant'
import { useRouter } from 'vue-router'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import H5Layout from './h5-layout.vue'
import PcLayout from './pc-layout.vue'
import PcQrCodePopup from './PcQrCodePopup.vue'

const { t, locale } = useI18n()
const router = useRouter()
const isMobile = useIsMobile()
const userStore = useUserStore()
const siteConfigStore = useSiteConfigStore()
const showClaimPopup = ref(false)
const showDateFilterPopup = ref(false)
const showPcQrCodePopup = ref(false)
const claiming = ref(false)
const claimableAmountValue = ref(0)
const commissionResults = ref<Partial<Record<MultiAgentDateType, MultiAgentPerformanceResult>>>({})
const teamResults = ref<Partial<Record<MultiAgentDateType, MultiAgentTeamResult>>>({})
const dateFilterValues = ref<Record<string, string | string[]>>({ dateType: '1' })
const selectedDateType = ref<MultiAgentDateType>(1)
const qrCodeUrl = ref('')
const currentAgentChannelId = computed(() => (isMobile.value ? '4' : '3') as '3' | '4')
const memberRowId = computed(() =>
  Number(userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId)
)
const inviteCode = computed(() =>
  Number.isSafeInteger(memberRowId.value) && memberRowId.value > 0 ? String(memberRowId.value) : ''
)
const promotionLink = computed(() => {
  const baseConfig = siteConfigStore.config?.baseSiteConfig
  const shareUrl = String(baseConfig?.agent_share_url ?? baseConfig?.agentShareUrl ?? '').trim()
  if (!shareUrl || !inviteCode.value) return ''

  try {
    const url = new URL(shareUrl)
    url.searchParams.set('id', inviteCode.value)
    return url.toString()
  } catch {
    return `${shareUrl}${shareUrl.includes('?') ? '&' : '?'}id=${inviteCode.value}`
  }
})
const toNumber = (value: unknown) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}
const formatMoney = (value: unknown) => formatBalance(toNumber(value))
const formatCount = (value: unknown) => String(toNumber(value))
const claimableAmount = computed(() => formatMoney(claimableAmountValue.value))
const commissionAmounts = computed<[string, string, string]>(
  () =>
    ([1, 2, 3] as const).map(dateType => {
      const items = commissionResults.value[dateType]?.typeList
      return formatMoney(
        Array.isArray(items) ? items.reduce((total, item) => total + toNumber(item.amount), 0) : 0
      )
    }) as [string, string, string]
)
const activeTeam = computed(() => teamResults.value[selectedDateType.value])
const teamValues = computed<[string, string, string, string]>(() => [
  formatMoney(activeTeam.value?.rechargeAmount),
  formatCount(activeTeam.value?.rechargePeopleNum),
  formatMoney(activeTeam.value?.betAmount),
  formatCount(activeTeam.value?.betPeopleNum)
])
const teamSummary = computed(() => ({
  newUsers: formatCount(activeTeam.value?.newTeamNum),
  teamUsers: formatCount(activeTeam.value?.teamTotal),
  directUsers: formatCount(activeTeam.value?.subTeamNum),
  rechargeUsers: formatCount(activeTeam.value?.rechargePeopleNum)
}))
const overview = computed(() => ({
  total: formatCount(teamResults.value[1]?.teamTotal),
  today: formatCount(teamResults.value[1]?.newTeamNum),
  yesterday: formatCount(teamResults.value[2]?.newTeamNum)
}))
const dateOptions = computed(() => [
  { label: t('referral.multi.today'), value: '1' },
  { label: t('referral.multi.yesterday'), value: '2' },
  { label: t('referral.multi.lastSevenDays'), value: '3' }
])
const dateLabel = computed(
  () =>
    dateOptions.value.find(option => option.value === String(selectedDateType.value))?.label ?? ''
)
const dateFilterGroups = computed<FilterGroup[]>(() => [
  { key: 'dateType', title: t('referral.multi.dateSelection'), options: dateOptions.value }
])

usePageScrollLock(() => isMobile.value && (showClaimPopup.value || showDateFilterPopup.value), {
  preventTouchMove: true
})
usePageScrollLock(() => !isMobile.value && showPcQrCodePopup.value)

onMounted(() => {
  userStore.syncStoredUserData()
  void Promise.all([fetchBaseInfo(), fetchHomeData()])
})

let qrCodeRequestId = 0
watch(
  promotionLink,
  async link => {
    const requestId = ++qrCodeRequestId
    qrCodeUrl.value = ''

    try {
      const nextQrCodeUrl = link ? await QRCode.toDataURL(link, { width: 270, margin: 1 }) : ''
      if (requestId === qrCodeRequestId) qrCodeUrl.value = nextQrCodeUrl
    } catch (error) {
      if (requestId === qrCodeRequestId) qrCodeUrl.value = ''
      console.error('[multi referral] generate QR code failed:', error)
    }
  },
  { immediate: true }
)

async function fetchHomeData() {
  await Promise.all([1, 2, 3].map(dateType => fetchPeriodData(dateType as MultiAgentDateType)))
}

async function fetchBaseInfo() {
  try {
    const response = ensureApiBusinessSuccess(
      await Api.agentMulti.queryBaseInfo({
        channelId: currentAgentChannelId.value
      })
    )
    claimableAmountValue.value = toNumber(response.result?.amount)
  } catch (error) {
    console.error('[multi referral] fetch base info failed:', error)
  }
}

async function fetchPeriodData(dateType: MultiAgentDateType) {
  const [teamResponse, commissionResponse] = await Promise.allSettled([
    Api.agentMulti.queryTeamStats(dateType, { channelId: currentAgentChannelId.value }),
    Api.agentMulti.queryCommissionStats(dateType, { channelId: currentAgentChannelId.value })
  ])

  if (teamResponse.status === 'fulfilled') {
    try {
      teamResults.value[dateType] = ensureApiBusinessSuccess(teamResponse.value).result ?? {}
    } catch (error) {
      console.error('[multi referral] fetch team stats failed:', error)
    }
  } else {
    console.error('[multi referral] fetch team stats failed:', teamResponse.reason)
  }

  if (commissionResponse.status === 'fulfilled') {
    try {
      commissionResults.value[dateType] =
        ensureApiBusinessSuccess(commissionResponse.value).result ?? {}
    } catch (error) {
      console.error('[multi referral] fetch commission stats failed:', error)
    }
  } else {
    console.error('[multi referral] fetch commission stats failed:', commissionResponse.reason)
  }
}

function handleClaimClick() {
  if (userStore.isTrialAccount || claiming.value) return

  if (claimableAmountValue.value <= 0) {
    globalShowToast({ message: t('referral.noClaimableCommission'), type: 'fail' })
    return
  }

  showClaimPopup.value = true
}

async function handleConfirmClaim() {
  if (userStore.isTrialAccount || claiming.value) return

  claiming.value = true
  try {
    ensureApiBusinessSuccess(
      await Api.agentMulti.claimCommission({
        channelId: currentAgentChannelId.value
      })
    )
    globalShowToast({ message: t('referral.toast.claimSuccess'), type: 'success' })
    await fetchBaseInfo()
  } catch (error) {
    console.error('[multi referral] claim commission failed:', error)
    globalShowToast({ message: t('referral.toast.claimFailed'), type: 'fail' })
  } finally {
    claiming.value = false
  }
}

function handleH5SaveQrCode() {
  globalShowToast({ message: t('referral.invitePoster.saveHint'), type: 'success' })
}

function handleSaveQrCode() {
  const url = qrCodeUrl.value
  if (!url) {
    globalShowToast({ message: t('referral.invitePoster.saveFailed'), type: 'fail' })
    return
  }

  const link = document.createElement('a')
  if (
    getWebRuntimeEnvironment().startsWith('ios') ||
    /MicroMessenger/i.test(navigator.userAgent) ||
    !('download' in link)
  ) {
    showImagePreview({ images: [url], showIndex: false, closeable: true })
    globalShowToast(t('deposit.order_save_qr_code_preview_tip'))
    return
  }

  link.href = url
  link.download = 'invite-qr.png'
  document.body.appendChild(link)
  link.click()
  link.remove()
  globalShowToast({ message: t('referral.invitePoster.saveHint'), type: 'success' })
}

function handleViewQrCode() {
  if (!qrCodeUrl.value) return
  showPcQrCodePopup.value = true
}

async function handleCopyLink() {
  const copied = await copyTextWithFallback(promotionLink.value).catch(() => false)
  globalShowToast({
    message: copied ? t('referral.copySuccess') : t('referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}

async function handleCopyCode() {
  const copied = await copyTextWithFallback(inviteCode.value).catch(() => false)
  globalShowToast({
    message: copied ? t('referral.multi.inviteCodeCopySuccess') : t('referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}

function handleDateFilterApply(values: Record<string, string | string[]>) {
  const dateType = Number(values.dateType)
  if (dateType === 1 || dateType === 2 || dateType === 3) selectedDateType.value = dateType
}
</script>
