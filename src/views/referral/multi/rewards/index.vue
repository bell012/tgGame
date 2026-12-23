<template>
  <div
    class="min-h-svh bg-bg-1 pb-[calc(14px+max(env(safe-area-inset-bottom,0px),var(--app-shell-bottom-safe-offset,0px)))] font-inter text-text-1"
  >
    <H5Header
      :title="t('referral.multi.rewards.title')"
      :right-icon="CustomerServiceIcon"
      show-sort
      @sort="openOnlineCustomer"
    />

    <main class="space-y-[14px] px-[14px] pt-[14px]">
      <!-- 总览金额和有效人数来自会员数据，充值与打码展示单个直属好友的门槛。 -->
      <section class="rounded-[10px] bg-bg-2 p-[14px]">
        <div class="flex items-center gap-3">
          <div class="relative size-10 shrink-0 overflow-hidden rounded-full">
            <img :src="coinBackImage" alt="" class="absolute inset-0 size-full object-cover" />
            <img :src="coinFrontImage" alt="" class="absolute inset-0 size-full object-contain" />
          </div>
          <div class="flex flex-wrap items-baseline gap-x-1 text-xs text-text-2">
            {{ t('referral.multi.rewards.accumulated') }}
            <strong class="text-base text-text-1">
              {{ rewards ? formatMoney(rewards.totalAmount) : '—' }}
            </strong>
          </div>
        </div>
        <dl class="mt-[14px] grid grid-cols-3 gap-1 border-t border-opacity-6 pt-3 text-center">
          <div v-for="stat in stats" :key="stat.label" class="flex min-w-0 flex-col-reverse gap-1">
            <dt class="text-xs text-text-2">{{ stat.label }}</dt>
            <dd class="break-words text-sm font-bold">{{ stat.value }}</dd>
          </div>
        </dl>
      </section>

      <div class="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          class="flex min-h-10 items-center justify-center gap-2 rounded-[8px] bg-bg-2 px-2 text-sm text-text-2"
          @click="openRecords"
        >
          {{ t('referral.multi.rewards.records') }}
          <RecordsIcon class="size-3.5 shrink-0 [&_path]:fill-current" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="flex min-h-10 items-center justify-center gap-2 rounded-[8px] bg-bg-2 px-2 text-sm text-text-2"
          @click="sheet = 'rules'"
        >
          {{ t('referral.multi.rewards.rules') }}
          <span
            class="relative grid size-3.5 shrink-0 place-items-center text-[9px]"
            aria-hidden="true"
          >
            <RulesIcon class="absolute inset-0 size-full [&_circle]:stroke-current" />?
          </span>
        </button>
      </div>

      <!-- 每行四档；偶数行从右向左排，换行的箭头跟随当前行的末档。 -->
      <section class="rounded-[10px] bg-bg-2 p-[14px]">
        <p
          v-if="boxesLoading && !rewards"
          role="status"
          class="py-8 text-center text-xs text-text-2"
        >
          {{ t('common.loading') }}
        </p>
        <div v-else-if="boxesFailed" class="space-y-2 py-6 text-center text-xs">
          <p class="text-text-2">{{ t('common.loadFailed') }}</p>
          <button type="button" class="text-theme-primary" @click="loadBoxes">
            {{ t('common.retry') }}
          </button>
        </div>
        <p v-else-if="!rows.length" class="py-8 text-center text-xs text-text-2">
          {{ t('common.noData') }}
        </p>
        <div v-else class="space-y-4">
          <div
            v-for="(row, rowIndex) in rows"
            :key="row[0].boxId"
            class="-mx-1 flex"
            :class="{ 'flex-row-reverse': rowIndex % 2 }"
          >
            <div v-for="(box, column) in row" :key="box.boxId" class="relative w-1/4 min-w-0">
              <button
                type="button"
                class="flex w-full flex-col items-center gap-1 px-1 text-center"
                :disabled="claiming || boxesLoading"
                :aria-label="
                  t('referral.multi.rewards.boxLabel', {
                    people: peopleLabel(box.efficientPeopleNum),
                    state: t(`referral.multi.rewards.${box.status}`)
                  })
                "
                @click="handleRewardBox(box)"
              >
                <span
                  class="relative aspect-[150/122] w-full max-w-[50px] overflow-hidden"
                  :class="{ 'opacity-60': box.status === 'locked' }"
                >
                  <img
                    :src="box.status === 'claimed' ? chestOpen : chestClosed"
                    alt=""
                    class="pointer-events-none absolute -left-[23%] -top-[24%] h-[156%] w-[145%] max-w-none"
                  />
                </span>
                <span
                  class="text-[11px] leading-4"
                  :class="box.status === 'locked' ? 'text-text-3' : 'text-text-2'"
                >
                  {{ peopleLabel(box.efficientPeopleNum) }}
                </span>
                <strong
                  class="break-all text-xs"
                  :class="box.status === 'locked' ? 'text-text-3' : 'text-[#ff9d26]'"
                >
                  +{{ formatRewardAmount(box.amount) }}
                </strong>
              </button>
              <img
                v-if="column < row.length - 1"
                :src="chestArrow"
                alt=""
                class="pointer-events-none absolute top-3.5 size-3"
                :class="rowIndex % 2 ? '-left-1.5 rotate-180' : '-right-1.5'"
              />
              <img
                v-else-if="rowIndex < rows.length - 1"
                :src="chestArrow"
                alt=""
                class="pointer-events-none absolute -bottom-3.5 left-1/2 size-3 -translate-x-1/2 rotate-90"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- 分享渠道沿用代理注册页的接口、顺序和复制邀请链接的交互。 -->
      <section
        v-if="socialItems.length"
        class="rounded-[10px] border border-opacity-10 bg-bg-2 p-[14px]"
      >
        <h2 class="text-base font-bold">{{ t('referral.multi.rewards.shareMethod') }}</h2>
        <p class="mt-1 text-xs text-text-2">{{ t('referral.multi.rewards.shareHint') }}</p>
        <div
          class="mt-3 flex gap-4 overflow-x-auto border-t border-opacity-6 pt-[14px] text-center text-xs text-text-2"
        >
          <button
            v-for="(item, index) in socialItems"
            :key="`${item.name}-${index}`"
            type="button"
            class="w-[60px] shrink-0"
            @click="shareWithChannel(item.name)"
          >
            <img :src="item.icon" alt="" class="mx-auto size-10 object-contain" />
            <span class="mt-[6px] block">{{ item.name }}</span>
          </button>
        </div>
      </section>
    </main>

    <!-- 只在领取接口确认成功后展示金额；到账状态由钱包更新。 -->
    <ClaimSuccessPopup
      v-model:visible="showClaimSuccess"
      :amount="claimedAmount"
      :currency-symbol="claimedCurrency"
      :title="t('referral.multi.rewards.claimSuccess')"
      desc=""
      :close-on-overlay-click="false"
    />

    <!-- 记录成功且筛选后为空，或规则没有文字与配图时，复用主题空态。 -->
    <RewardBottomSheet
      v-if="sheet"
      :title="
        t(
          sheet === 'records'
            ? 'referral.multi.rewards.records'
            : 'referral.multi.rewards.ruleTitle'
        )
      "
      @close="sheet = null"
    >
      <p v-if="sheetLoading" role="status" class="m-auto text-xs text-text-2">
        {{ t('common.loading') }}
      </p>
      <div v-else-if="sheetFailed" class="m-auto space-y-2 text-center text-xs">
        <p class="text-text-2">{{ t('common.loadFailed') }}</p>
        <button type="button" class="text-theme-primary" @click="reloadSheet">
          {{ t('common.retry') }}
        </button>
      </div>
      <ThemedEmptyState
        v-else-if="sheetEmpty"
        :dark-image="defaultImgDark"
        :light-image="emptyLight"
        :message="t('common.noData')"
        image-alt=""
        container-class="m-auto"
        image-class="h-[170px] w-[174px] object-contain"
        text-class="mt-2.5 text-center text-xs text-text-1"
      />
      <ul v-else-if="sheet === 'records'" class="space-y-2">
        <li
          v-for="(record, index) in visibleRecords"
          :key="`${record.boxId}-${record.creationDate}-${index}`"
          class="flex items-center justify-between gap-3 rounded-[8px] bg-bg-2 p-[14px]"
        >
          <div class="min-w-0">
            <p class="text-xs text-text-2">
              <strong class="mr-1 text-base text-text-1">{{ record.people }}</strong>
              {{ t('referral.multi.rewards.recordPeople') }}
            </p>
            <p class="mt-1 text-xs text-text-2">{{ formatUsDateTime12h(record.creationDate) }}</p>
          </div>
          <strong class="text-base">{{ formatMoney(record.amount, true) }}</strong>
        </li>
      </ul>
      <div v-else class="space-y-3 text-sm leading-relaxed text-text-2">
        <div
          v-if="ruleHtml"
          class="whitespace-pre-wrap break-words [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:pl-5 [&_ul]:pl-5"
          v-html="ruleHtml"
        ></div>
        <img v-if="ruleImage" :src="ruleImage" alt="" class="mx-auto max-w-full rounded-lg" />
      </div>
    </RewardBottomSheet>

    <Teleport to="body">
      <H5ShareSuccessPopup v-model:visible="showSharePopup" />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import type {
  MultiAgentRewardBox,
  MultiAgentRewardRecord,
  MultiAgentRewardRequirements,
  MultiAgentRewardResult
} from '@/api/interface/agent-multi'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import defaultImgDark from '@/static/img/explore/default.png'
import emptyLight from '@/static/img/explore/default_white.png'
import coinBackImage from '@/static/img/referral/multi/coin-back.png'
import coinFrontImage from '@/static/img/referral/multi/coin-front.png'
import chestArrow from '@/static/img/referral/multi/rewards/chest-arrow.svg?url'
import chestClosed from '@/static/img/referral/multi/rewards/chest-closed.png'
import chestOpen from '@/static/img/referral/multi/rewards/chest-open.png'
import RecordsIcon from '@/static/img/referral/multi/rewards/records-icon.svg?component'
import RulesIcon from '@/static/img/referral/multi/rewards/rules-icon.svg?component'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { formatUsDateTime12h } from '@/utils/date'
import { resolveGameImageUrl } from '@/utils/image'
import { formatBalance, getCurrencySymbol, getCurrentCurrency } from '@/utils/locale'
import { buildReferralLink } from '@/utils/referral-link'
import { globalShowToast } from '@/utils/toast'
import { showTrialAccountActivityToast } from '@/utils/trialAccountActivity'
import { computed, onActivated, onDeactivated, onMounted, onScopeDispose, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import H5ShareSuccessPopup from '../register/H5ShareSuccessPopup.vue'
import { useMultiAgentShare } from '../useMultiAgentShare'
import RewardBottomSheet from './RewardBottomSheet.vue'

const { t, locale } = useI18n()
const userStore = useUserStore()
const siteConfigStore = useSiteConfigStore()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const memberRowId = computed(() =>
  String(userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId ?? '')
)
const currency = computed(() =>
  (userStore.acctInfo?.currency || getCurrentCurrency()).trim().toUpperCase()
)
const promotionLink = computed(() => {
  const config = siteConfigStore.config?.baseSiteConfig
  return buildReferralLink(
    String(config?.agent_share_url ?? config?.agentShareUrl ?? ''),
    memberRowId.value
  )
})
const { socialItems, showSharePopup, loadShareChannels, shareWithChannel } = useMultiAgentShare(
  promotionLink,
  ref('4')
)

const rewards = ref<MultiAgentRewardResult | null>(null)
const requirements = ref<MultiAgentRewardRequirements | null>(null)
const validFriends = ref<number | null>(null)
const boxesLoading = ref(true)
const boxesFailed = ref(false)
const sheet = ref<'records' | 'rules' | null>(null)
const records = ref<MultiAgentRewardRecord[]>([])
const recordsLoading = ref(false)
const recordsFailed = ref(false)
const showClaimSuccess = ref(false)
const claimedAmount = ref<string>()
const claimedCurrency = ref<string>()
const claiming = ref(false)
let active = false
let boxRequest = 0
let metricsRequest = 0
let recordsRequest = 0

usePageScrollLock(() => Boolean(sheet.value) || showClaimSuccess.value || showSharePopup.value)

const formatRewardAmount = (amount: number) =>
  formatBalance(Number(amount), Number.isInteger(Number(amount)) ? 0 : 2)
const formatMoney = (amount: number, compact = false) =>
  `${getCurrencySymbol(currency.value)}${compact ? formatRewardAmount(amount) : formatBalance(Number(amount))}`
const peopleLabel = (count: number) =>
  t(count === 1 ? 'referral.multi.rewards.onePerson' : 'referral.multi.rewards.people', { count })

// 配置缺省与请求失败分开呈现，接口明确返回的 0 仍是一个有效门槛。
const formatRequirement = (value?: number) => {
  if (!requirements.value) return '—'
  return value == null ? t('referral.multi.rewards.notConfigured') : formatMoney(value, true)
}
const stats = computed(() => [
  { label: t('referral.multi.rewards.validFriends'), value: validFriends.value ?? '—' },
  {
    label: t('referral.multi.rewards.validRecharge'),
    value: formatRequirement(requirements.value?.minRecharge)
  },
  {
    label: t('referral.multi.rewards.effectiveCoding'),
    value: formatRequirement(requirements.value?.minBet)
  }
])

type RewardBox = MultiAgentRewardBox & { status: 'claimed' | 'claimable' | 'locked' }

// 完成列表优先于可领取列表。同一人数档在其他币种领过时也可能由后台标记完成。
const rows = computed(() => {
  const claimedIds = new Set(rewards.value?.finishBoxIdList)
  const claimableIds = new Set(rewards.value?.boxList)
  const boxes = [...(rewards.value?.boxInfos ?? [])].sort(
    (a, b) => a.efficientPeopleNum - b.efficientPeopleNum
  )
  const rows: RewardBox[][] = []
  boxes.forEach((box, index) => {
    const status = claimedIds.has(box.boxId)
      ? 'claimed'
      : claimableIds.has(box.boxId)
        ? 'claimable'
        : 'locked'
    const rowIndex = Math.floor(index / 4)
    const row = (rows[rowIndex] ??= [])
    row.push({ ...box, status })
  })
  return rows
})
const visibleRecords = computed(() =>
  records.value.filter(record => record.currency?.trim().toUpperCase() === currency.value)
)
const ruleHtml = computed(() => rewards.value?.missionIntroduction?.trim() ?? '')
const ruleImage = computed(() => resolveGameImageUrl(rewards.value?.previewPic))
const sheetLoading = computed(() =>
  sheet.value === 'records' ? recordsLoading.value : boxesLoading.value
)
const sheetFailed = computed(() =>
  sheet.value === 'records' ? recordsFailed.value : boxesFailed.value
)
const sheetEmpty = computed(() =>
  sheet.value === 'records'
    ? visibleRecords.value.length === 0
    : !ruleHtml.value && !ruleImage.value
)

// 刷新档位、累计金额和当前语言的规则，忽略切换页面或币种前的旧响应。
async function loadBoxes() {
  const request = ++boxRequest
  boxesLoading.value = true
  boxesFailed.value = false
  try {
    const response = await Api.agentMulti.queryRewardBoxes()
    if (request !== boxRequest) return
    if (response.code !== 'C2' || !Array.isArray(response.result?.boxInfos)) {
      throw new Error(response.message)
    }
    rewards.value = response.result
  } catch {
    if (request === boxRequest) {
      rewards.value = null
      boxesFailed.value = true
    }
  } finally {
    if (request === boxRequest) boxesLoading.value = false
  }
}

// 这里只查有效好友人数和达标门槛，两个结果独立生效。
async function loadMetrics() {
  const request = ++metricsRequest
  await Promise.allSettled([
    Api.agentMulti.queryRewardRequirements().then(response => {
      if (request === metricsRequest && response.code === 'C2') {
        requirements.value = response.result ?? {}
      }
    }),
    Api.agentMulti.queryBaseInfo().then(response => {
      if (request === metricsRequest && response.code === 'C2') {
        validFriends.value = response.result?.efficientPeopleNum ?? null
      }
    })
  ])
}

// 领取记录按内部会员 ID 查询，服务端顺序在当前币种过滤后原样保留。
async function loadRecords() {
  const request = ++recordsRequest
  recordsLoading.value = true
  recordsFailed.value = false
  try {
    if (!memberRowId.value) throw new Error('Missing member row ID')
    const response = await Api.agentMulti.queryRewardRecords(memberRowId.value)
    if (request !== recordsRequest) return
    if (response.code !== 'C2') throw new Error(response.message)
    records.value = Array.isArray(response.result) ? response.result : []
  } catch {
    if (request === recordsRequest) recordsFailed.value = true
  } finally {
    if (request === recordsRequest) recordsLoading.value = false
  }
}

function openRecords() {
  sheet.value = 'records'
  void loadRecords()
}

function reloadSheet() {
  if (sheet.value === 'records') void loadRecords()
  else void loadBoxes()
}

// 仅可领档发起写入，其他档位按已领或相差人数给出反馈。
function handleRewardBox(box: RewardBox) {
  if (box.status === 'claimable') {
    void claimBox(box.boxId)
    return
  }
  if (box.status === 'claimed') {
    globalShowToast({ message: t('referral.multi.rewards.claimed') })
    return
  }
  if (validFriends.value !== null && validFriends.value < box.efficientPeopleNum) {
    globalShowToast({
      message: t('referral.multi.rewards.moreFriends', {
        count: box.efficientPeopleNum - validFriends.value
      })
    })
    return
  }
  globalShowToast({ message: t('referral.multi.rewards.locked') })
  void loadBoxes()
}

// 网络结果不确定时先刷新档位。成功后立即同步宝箱和钱包，不重复提交领取。
async function claimBox(boxId: number) {
  if (claiming.value || boxesLoading.value || sheet.value) return
  if (userStore.isTrialAccount) {
    showTrialAccountActivityToast()
    return
  }
  claiming.value = true
  const claimMember = memberRowId.value
  const claimCurrency = currency.value
  const isCurrentClaim = () =>
    active && memberRowId.value === claimMember && currency.value === claimCurrency
  try {
    const response = await Api.agentMulti.claimRewardBox(boxId)
    if (response.code === 'C2' && memberRowId.value === claimMember) {
      void userStore.refreshBalance({ force: true })
    }
    if (!isCurrentClaim()) return
    if (response.code === 'C2') {
      claimedAmount.value =
        response.result?.amount == null ? undefined : formatBalance(Number(response.result.amount))
      claimedCurrency.value = claimCurrency
      showClaimSuccess.value = true
      if (sheet.value === 'records') void loadRecords()
      await loadBoxes()
    } else {
      globalShowToast({ message: response.message || t('common.requestError'), type: 'fail' })
      if (response.code === 'D029') void loadMetrics()
      if (['E168', 'D028', 'D029', 'D030'].includes(response.code)) await loadBoxes()
    }
  } catch {
    if (isCurrentClaim()) {
      await loadBoxes()
      globalShowToast({ message: t('common.requestError'), type: 'fail' })
    }
  } finally {
    claiming.value = false
  }
}

// 首次进入和缓存页面重新激活时重查，关闭页面后丢弃仍在途的读请求。
function activatePage() {
  if (active) return
  active = true
  void siteConfigStore.initSiteConfig()
  void loadBoxes()
  void loadMetrics()
  void loadShareChannels()
}
function deactivatePage() {
  active = false
  boxRequest++
  metricsRequest++
  recordsRequest++
  sheet.value = null
  showClaimSuccess.value = false
  showSharePopup.value = false
}
onMounted(activatePage)
onActivated(activatePage)
onDeactivated(deactivatePage)
onScopeDispose(deactivatePage)
watch([memberRowId, currency, locale], () => {
  if (!active) return
  rewards.value = null
  requirements.value = null
  validFriends.value = null
  void loadBoxes()
  void loadMetrics()
  if (sheet.value === 'records') void loadRecords()
})
</script>
