<template>
  <!-- 订单弹窗主容器 -->
  <div
    class="relative w-full max-w-[480px] flex flex-col sm:rounded-lg modal-container bg-bg-1 font-['Inter']"
    :style="panelInlineStyle"
    :class="panelHeightClass"
  >
    <!-- 订单弹窗头部 -->
    <div
      class="relative shrink-0 flex items-center justify-between h-[49px] sm:h-14 sm:rounded-t-lg bg-bg-2"
    >
      <h2 class="absolute left-1/2 -translate-x-1/2 text-base sm:text-lg font-bold text-text-1">
        {{ t('deposit.deposit_order') }}
      </h2>
      <!-- 移动端头部操作区 -->
      <template v-if="isMobile">
        <!-- 返回按钮 -->
        <button
          class="absolute left-3.5 top-1/2 -translate-y-1/2 w-[33px] h-[33px] bg-opacity-6 rounded-lg flex items-center justify-center z-10"
          @click="handleClose"
        >
          <LeftArrowIcon class="w-4 h-4" />
        </button>
        <!-- 订单详情按钮 -->
        <button
          class="absolute right-3.5 top-1/2 -translate-y-1/2 w-[33px] h-[33px] bg-opacity-6 rounded-lg flex items-center justify-center z-10"
          v-if="!embedded"
          @click="openDepositOrder"
        >
          <DetailsIcon class="w-4 h-4" />
        </button>
      </template>
      <!-- 桌面端关闭区 -->
      <template v-else>
        <!-- 关闭按钮 -->
        <button
          class="absolute top-4 right-4 w-6 h-6 bg-opacity-10 rounded flex items-center justify-center z-10"
          @click="handleClose"
        >
          <CloseIcon class="h-2.5 w-2.5 text-text-1" />
        </button>
      </template>
    </div>

    <!-- 待上传凭证状态区域 -->
    <div
      v-show="isUploadNotStarted"
      class="w-full flex-1 min-h-0 relative flex flex-col gap-[10px] sm:gap-6 bg-bg-1 p-[14px] sm:p-4 sm:rounded-b-lg overflow-y-auto sm:max-h-[628px]"
    >
      <!-- 待支付卡片 -->
      <div class="w-full shrink-0 bg-bg-2 rounded-lg relative pb-[14px] sm:pb-3">
        <!-- 倒计时区域 -->
        <div
          class="relative flex items-center px-[14px] py-[10px] sm:h-[60px] sm:px-5 sm:py-0 border-b border-opacity-10 sm:border-opacity-6"
        >
          <!-- 倒计时图标 -->
          <div class="w-[18px] sm:w-5 mr-[10px] sm:mr-4 shrink-0">
            <CryptoOrderCountdownIcon class="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          </div>
          <!-- 跑马灯提示与倒计时 -->
          <div ref="noticeViewportRef" class="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
            <div
              ref="noticeTrackRef"
              class="order-notice-track inline-flex w-max min-w-full items-center gap-1"
              :class="{ 'order-notice-track--scrolling': noticeOverflowing }"
              :style="noticeTrackStyle"
            >
              <p class="shrink-0 text-sm sm:text-base font-medium sm:font-bold text-text-1">
                {{ noticeText.before }}
              </p>
              <!-- 倒计时展示 -->
              <CountDown :key="countdownKey" :time="countdownTime" class="shrink-0">
                <template #default="timeData">
                  <span
                    class="led-font text-secondary-7 text-[22px] sm:text-[28px] font-bold leading-none"
                    >{{ formatCountdownUnit(timeData.minutes) }}</span
                  >
                  <span
                    class="led-font text-secondary-7 text-[22px] sm:text-[28px] font-bold leading-none"
                    >:</span
                  >
                  <span
                    class="led-font text-secondary-7 text-[22px] sm:text-[28px] font-bold leading-none"
                    >{{ formatCountdownUnit(timeData.seconds) }}</span
                  >
                </template>
              </CountDown>
              <p class="shrink-0 text-sm sm:text-base font-medium sm:font-bold text-text-1">
                {{ noticeText.after }}
              </p>
            </div>
          </div>
        </div>
        <!-- 金额头部 -->
        <orderAmountHeader
          :amount="cryptoDisplayAmount"
          :method="cryptoDisplayMethod"
          :rate="cryptoRate"
          wrapper-class="pt-5 sm:pt-3"
        />
        <!-- 二维码区域 -->
        <div class="w-full mt-[13px] sm:mt-6 flex justify-center">
          <canvas class="!w-[102px] !h-[102px] sm:!w-[153px] sm:!h-[153px]" ref="canvasRef" />
        </div>
        <!-- 网络名称区域 -->
        <div
          v-if="cryptoNetwork"
          class="w-full mt-[10px] sm:mt-[15px] px-[14px] sm:px-4 text-theme-primary text-sm sm:text-2xl font-bold leading-normal capitalize text-center"
        >
          {{ cryptoNetwork }}
        </div>
        <!-- 地址展示区域 -->
        <div v-if="cryptoAddress" class="w-full mt-5 sm:mt-3 px-[14px] sm:px-4">
          <div
            class="w-full px-[14px] py-[10px] sm:p-4 rounded-lg bg-bg-4 text-text-1 text-sm sm:text-base break-all leading-normal"
          >
            {{ cryptoAddress }}
          </div>
        </div>
        <!-- 地址操作按钮区域 -->
        <div
          v-if="cryptoAddress"
          class="mt-[10px] sm:mt-3 px-[14px] sm:px-4 grid grid-cols-2 gap-[10px] sm:gap-2"
        >
          <!-- 保存二维码按钮 -->
          <button
            @click.stop="doCapture"
            class="h-10 sm:h-[52px] px-2 bg-theme-3 rounded-lg sm:rounded-xl text-theme-primary text-sm sm:text-base font-bold leading-tight flex items-center justify-center"
          >
            {{ t('deposit.order_save_qr_code') }}
          </button>
          <!-- 复制地址按钮 -->
          <button
            @click.stop="copyWord(cryptoAddress)"
            class="h-10 sm:h-[52px] px-2 bg-theme-3 rounded-lg sm:rounded-xl text-theme-primary text-sm sm:text-base font-bold leading-tight flex items-center justify-center"
          >
            {{ t('deposit.order_copy_address') }}
          </button>
        </div>
      </div>
      <!-- 订单摘要区域 -->
      <div
        class="w-full shrink-0 p-[14px] sm:px-5 sm:py-3 bg-bg-2 rounded-lg relative grid gap-5 sm:gap-3"
      >
        <orderDetailRows
          :rows="cryptoSummaryRows"
          row-class="min-h-5 flex items-center justify-between gap-4"
          value-class="max-w-[150px] sm:max-w-[322px] text-sm sm:text-base flex items-center justify-end text-right text-text-1"
          icon-class="h-5 w-5 mr-[5px] sm:mr-1"
          copy-class="ml-[5px] sm:ml-2 shrink-0"
          copy-icon-class="w-4 h-4 sm:w-6 sm:h-6"
          @copy="copyWord"
        />
      </div>
      <!-- 底部操作区域 -->
      <div class="w-full shrink-0 mt-[10px] sm:mt-0 flex flex-col gap-[14px] sm:gap-3">
        <!-- 上传凭证按钮 -->
        <button
          class="flex h-10 w-full items-center justify-center rounded-lg bg-theme-primary text-sm font-bold text-text-4 sm:h-12"
          @click.stop="openUploadPop"
        >
          {{ t('deposit.upload_proof') }}
        </button>
        <!-- 取消订单按钮 -->
        <button
          class="w-full h-10 sm:h-12 rounded-lg bg-opacity-10 text-text-2 text-sm font-normal sm:font-bold flex items-center justify-center"
          @click.stop="doCancelOrder"
        >
          {{ t('deposit.cancel_order_title') }}
        </button>
        <!-- 底部提示文案 -->
        <div class="w-full text-center text-secondary-7 text-xs sm:text-[13px] leading-normal">
          {{ t('deposit.deposit_order_bottom_tips') }}
        </div>
      </div>
    </div>

    <!-- 上传中状态区域 -->
    <div
      v-show="isUploadInProgress"
      class="w-full flex-1 min-h-0 relative flex flex-col gap-5 sm:gap-6 bg-bg-1 p-[14px] sm:p-4 sm:rounded-b-lg overflow-y-auto sm:max-h-[623px]"
    >
      <!-- 上传中卡片 -->
      <div class="w-full shrink-0 flex flex-col bg-bg-2 rounded-lg pb-[14px] sm:pb-4">
        <!-- 上传中头部 -->
        <div
          class="flex items-center px-[14px] py-[10px] sm:h-[57px] sm:px-5 sm:py-0 border-b border-opacity-10 sm:border-opacity-6"
        >
          <!-- 上传中图标 -->
          <div class="w-[18px] sm:w-5 mr-[10px] sm:mr-4 shrink-0">
            <CryptoOrderVerifyingIcon class="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          </div>
          <!-- 上传中提示文案 -->
          <div class="w-full overflow-hidden whitespace-nowrap">
            <p class="marquee text-sm sm:text-base font-medium sm:font-bold text-text-1">
              {{ t('deposit.upload_proof_verifying_marquee') }}
            </p>
          </div>
        </div>
        <orderAmountHeader
          :amount="cryptoDisplayAmount"
          :method="cryptoDisplayMethod"
          :rate="cryptoRate"
          wrapper-class="pt-5 sm:pt-6 [&_p+p]:text-text-1"
        />
        <!-- 上传中订单摘要 -->
        <div
          class="mt-5 sm:mt-[18px] mx-[14px] sm:mx-4 p-[14px] sm:px-5 sm:py-4 bg-bg-4 rounded-lg relative grid gap-5 sm:gap-3"
        >
          <orderDetailRows
            :rows="cryptoSummaryRows"
            row-class="min-h-5 flex items-center justify-between gap-4"
            value-class="max-w-[150px] sm:max-w-[322px] text-sm sm:text-base flex items-center justify-end text-right text-text-1"
            icon-class="h-5 w-5 mr-[5px] sm:mr-1"
            copy-class="ml-[5px] sm:ml-2 shrink-0"
            copy-icon-class="w-4 h-4 sm:w-6 sm:h-6"
            @copy="copyWord"
          />
        </div>
      </div>
      <!-- 重新上传按钮 -->
      <button
        class="flex h-10 w-full shrink-0 items-center justify-center rounded-lg bg-theme-primary text-sm font-bold text-text-4 sm:h-12"
        @click.stop="openUploadPop"
      >
        {{ t('deposit.upload_proof_again_btn_text') }}
      </button>
      <!-- 上传中提醒区域 -->
      <div
        class="w-full shrink-0 flex flex-col gap-[10px] sm:gap-4 bg-bg-2 p-[14px] sm:p-5 rounded-lg sm:rounded-xl font-normal leading-normal"
      >
        <p class="text-sm sm:text-base font-medium sm:font-normal text-[color:#F44854]">
          {{ t('deposit.upload_proof_reminder_title') }}
        </p>
        <p class="text-xs sm:text-base text-text-3">
          {{ t('deposit.upload_proof_reminder_line_1') }}
        </p>
        <p class="text-xs sm:text-base text-text-3">
          {{ t('deposit.upload_proof_reminder_line_2') }}
        </p>
      </div>
    </div>

    <!-- 上传完成状态区域 -->
    <div
      v-show="isUploadCompleted"
      class="w-full flex-1 min-h-0 relative bg-bg-1 p-[14px] sm:p-4 sm:rounded-b-lg overflow-y-auto sm:max-h-[506px]"
    >
      <!-- 上传完成结果卡片 -->
      <div
        class="w-full flex flex-col gap-[30px] sm:gap-6 bg-bg-2 rounded-lg px-[14px] sm:px-4 pt-[30px] pb-[14px] sm:pt-10 sm:pb-8"
      >
        <orderStatusResult :status="orderStatus" :title="completedStatusTitle" />
        <!-- 完成态订单详情 -->
        <div
          class="w-full p-[14px] sm:px-5 sm:py-4 bg-bg-4 rounded-lg relative grid gap-5 sm:gap-4"
        >
          <orderDetailRows
            :rows="cryptoCompletedRows"
            row-class="min-h-5 flex items-center justify-between gap-4"
            value-class="max-w-[150px] sm:max-w-[240px] text-sm sm:text-base flex items-center justify-end text-right text-text-1"
            icon-class="h-5 w-5 mr-[5px] sm:mr-1"
            copy-class="ml-[5px] sm:ml-2 shrink-0"
            copy-icon-class="w-4 h-4 sm:w-6 sm:h-6"
            @copy="copyWord"
          />
        </div>
      </div>
    </div>
  </div>

  <!-- 取消订单弹窗 -->
  <cancelOrderPop
    ref="cancelPopup"
    :teleport-target="teleportTarget"
    v-if="cancelOrderPopShow"
    v-model="cancelOrderPopShow"
    :order-id="cryptoOrderNo"
    @cancel-success="handleCancelSuccess"
  />
  <!-- 取消后订单结果弹窗 -->
  <depositCryptoResultPop
    :teleport-target="teleportTarget"
    v-model:model-value="cancelResultPopShow"
    :order-info="cancelResultOrderInfo"
    :method-icon="cryptoMethodIcon"
    :order-status="cancelResultStatus"
    @close="handleCancelResultClose"
  />
  <!-- 上传凭证弹窗 -->
  <uploadProofPop
    ref="proofPopup"
    :teleport-target="teleportTarget"
    v-model="uploadPopShow"
    :order-id="cryptoOrderNo"
    @close="handleUploadProofClose"
    @confirmUpload="handleConfirmUpload"
  />
</template>

<script setup lang="ts">
import type { QueryPayOrderByOrderIdResult } from '@/api/interface/wallet'
import { useIsMobile } from '@/composables/useMediaQuery'
import {
  getOrderStatusColorClass,
  isOrderTerminalStatus,
  normalizeOrderStatusCode
} from '@/constants/orderStatus'
import CloseIcon from '@/static/svg/close.svg?component'
import CryptoOrderCountdownIcon from '@/static/svg/deposit/crypto-order-countdown.svg?component'
import CryptoOrderVerifyingIcon from '@/static/svg/deposit/crypto-order-verifying.svg?component'
import DetailsIcon from '@/static/svg/deposit/record.svg?component'
import LeftArrowIcon from '@/static/svg/left-icon.svg?component'
import { copyTextWithFallback } from '@/utils/clipboard'
import { formatTimestamp } from '@/utils/date'
import { navigateToName } from '@/utils/router'
import QRCode from 'qrcode'
import { globalShowToast } from '@/utils/toast'
import { CountDown } from 'vant'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import uploadProofPop from '../../uploadProof/uploadProofPop.vue'
import cancelOrderPop from '../cancelOrderPop.vue'
import orderAmountHeader from '../orderAmountHeader.vue'
import type { DetailRowItem } from '../orderDetailRows.vue'
import orderDetailRows from '../orderDetailRows.vue'
import orderStatusResult from '../orderStatusResult.vue'
import type { CryptOrderType } from '../orderType'
import depositCryptoResultPop from './depositCryptoResultPop.vue'

const { t, locale } = useI18n()
const isMobile = useIsMobile()

interface Props {
  embedded?: boolean
  teleportTarget?: HTMLElement | null
  orderInfo: Partial<CryptOrderType> | Partial<QueryPayOrderByOrderIdResult>
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  hidden: [value: boolean]
}>()

const ORDER_COUNTDOWN_DURATION_MS = 15 * 60 * 1000

const canvasRef = ref<HTMLCanvasElement | null>(null)
const noticeViewportRef = ref<HTMLDivElement | null>(null)
const noticeTrackRef = ref<HTMLDivElement | null>(null)
const noticeOverflowing = ref(false)
const noticeOverflowDistance = ref(0)
let noticeResizeObserver: ResizeObserver | null = null
const cancelOrderPopShow = ref<boolean>(false)
const cancelResultPopShow = ref<boolean>(false)
const cancelResultOrderInfo = ref<Partial<QueryPayOrderByOrderIdResult>>({})
const cancelResultStatus = ref<'Completed' | 'Cancelled' | 'Failed'>('Cancelled')
const uploadPopShow = ref<boolean>(false)
const confirmUploadStatus = ref<'not_started' | 'in_progress' | 'completed'>('not_started')
const orderStatus = ref<'Completed' | 'Cancelled'>('Completed')

// 过滤详情行中的空项，保证渲染数据结构稳定
const compactRows = (rows: Array<DetailRowItem | null>) =>
  rows.filter((row): row is DetailRowItem => row !== null)

const formatCountdownUnit = (value: number | string) => String(value).padStart(2, '0')

const noticeText = computed(() => {
  const marker = '__COUNTDOWN__'
  const [before = '', after = ''] = t('deposit.order_pay_and_upload_tips_with_countdown', {
    time: marker
  }).split(marker)
  return { before, after }
})

const noticeTrackStyle = computed<Record<string, string>>(() => ({
  '--marquee-distance': `-${noticeOverflowDistance.value}px`
}))

const updateNoticeOverflow = () => {
  const viewport = noticeViewportRef.value
  const track = noticeTrackRef.value
  if (!viewport || !track) return

  const distance = Math.max(0, track.scrollWidth - viewport.clientWidth)
  noticeOverflowDistance.value = distance
  noticeOverflowing.value = distance > 1
}

// 解析网络字段，兼容 JSON 字符串和纯文本
const parseNetworkName = (subColumnName?: unknown) => {
  if (typeof subColumnName !== 'string' || !subColumnName) return ''

  try {
    const parsedName = JSON.parse(subColumnName)
    const localeKey = String(locale.value || 'eng')

    return parsedName?.[localeKey] || parsedName?.eng || subColumnName
  } catch {
    return subColumnName
  }
}

const rawOrderInfo = computed(() => props.orderInfo as Partial<QueryPayOrderByOrderIdResult>)
const legacyCryptoOrderInfo = computed(() => props.orderInfo as Partial<CryptOrderType>)
const isUploadNotStarted = computed(() => confirmUploadStatus.value === 'not_started')
const isUploadInProgress = computed(() => confirmUploadStatus.value === 'in_progress')
const isUploadCompleted = computed(() => confirmUploadStatus.value === 'completed')
const isOrderCompleted = computed(() => orderStatus.value === 'Completed')
const orderCreateTime = computed(() => {
  const createTime = Number(rawOrderInfo.value.createTime)
  return Number.isFinite(createTime) && createTime > 0 ? createTime : null
})
const countdownTime = computed(() => {
  if (!orderCreateTime.value) {
    return ORDER_COUNTDOWN_DURATION_MS
  }

  const expiresAt = orderCreateTime.value + ORDER_COUNTDOWN_DURATION_MS
  return Math.max(0, expiresAt - Date.now())
})
const countdownKey = computed(() => String(orderCreateTime.value ?? 'default'))

const cryptoDisplayAmount = computed(() => {
  const amount = Number(
    rawOrderInfo.value.accountAmount !== undefined
      ? rawOrderInfo.value.accountAmount
      : (legacyCryptoOrderInfo.value.amount ?? 0)
  )
  return Number.isFinite(amount) ? amount : 0
})

const cryptoDisplayMethod = computed(
  () => rawOrderInfo.value.accountCurrency ?? legacyCryptoOrderInfo.value.method ?? ''
)

const cryptoAddress = computed(
  () => rawOrderInfo.value.accountNo ?? legacyCryptoOrderInfo.value.address_token ?? ''
)

const cryptoOrderNo = computed(() =>
  String(rawOrderInfo.value.orderId ?? legacyCryptoOrderInfo.value.order_no ?? '')
)

const cryptoCreatedAt = computed(() => {
  if (rawOrderInfo.value.createTime) {
    return formatTimestamp(rawOrderInfo.value.createTime)
  }

  return legacyCryptoOrderInfo.value.created_at ?? ''
})

const cryptoNetwork = computed(
  () =>
    rawOrderInfo.value.accountName ||
    parseNetworkName(rawOrderInfo.value.subColumnName) ||
    legacyCryptoOrderInfo.value.network ||
    ''
)

const cryptoMethodIcon = computed(() => legacyCryptoOrderInfo.value.method_icon ?? '')

const cryptoRate = computed(() => {
  const legacyRate = legacyCryptoOrderInfo.value.rate
  if (legacyRate) return legacyRate

  const accountAmount = Number(rawOrderInfo.value.accountAmount)
  const busiAmount = Number(rawOrderInfo.value.busiAmount)
  if (!Number.isFinite(accountAmount) || !Number.isFinite(busiAmount) || accountAmount === 0) {
    return ''
  }

  // 处理汇率值
  const rateValue = (busiAmount / accountAmount).toFixed(2)
  const accountCurrency = rawOrderInfo.value.accountCurrency ?? ''
  const currency = rawOrderInfo.value.currency ?? ''

  if (!accountCurrency || !currency) return rateValue
  return `1${accountCurrency}≈${rateValue}${currency}`
})

const panelHeightClass = computed(() => {
  if (confirmUploadStatus.value === 'in_progress') return 'sm:max-h-[679px]'
  if (confirmUploadStatus.value === 'completed') return 'sm:max-h-[562px]'
  return 'sm:max-h-[684px]'
})

const panelInlineStyle = computed(() => ({
  height: isMobile.value || !isUploadCompleted.value ? '100%' : 'auto'
}))

// 组装数字币订单摘要行
const cryptoSummaryRows = computed<DetailRowItem[]>(() =>
  compactRows([
    cryptoNetwork.value ? { label: t('deposit.order_network'), value: cryptoNetwork.value } : null,
    {
      label: t('deposit.order_no'),
      value: cryptoOrderNo.value,
      copyValue: cryptoOrderNo.value
    },
    {
      label: t('deposit.order_created_at'),
      value: cryptoCreatedAt.value,
      valueClass: 'shrink-0 max-sm:max-w-none',
      valueTextClass: 'whitespace-nowrap'
    },
    {
      label: t('deposit.order_deposit_method'),
      value: cryptoDisplayMethod.value,
      icon: cryptoMethodIcon.value
    }
  ])
)

// 组装数字币完成态明细行
const cryptoCompletedRows = computed<DetailRowItem[]>(() => {
  const busiAmount = Number(rawOrderInfo.value.busiAmount)
  const finalAmount = Number.isFinite(busiAmount)
    ? `${busiAmount}${rawOrderInfo.value.currency ?? ''}`
    : `${cryptoDisplayAmount.value * 7.15}PHP`

  return compactRows([
    {
      label: t('deposit.order_total_payment'),
      value: `${cryptoDisplayAmount.value}${cryptoDisplayMethod.value}`
    },
    {
      label: t('deposit.order_final_amount'),
      value: finalAmount
    },
    {
      label: t('deposit.order_exchange_rate'),
      value: cryptoRate.value || '1USDT≈7.15PHP'
    },
    cryptoNetwork.value ? { label: t('deposit.order_network'), value: cryptoNetwork.value } : null,
    {
      label: t('deposit.order_no'),
      value: cryptoOrderNo.value,
      copyValue: cryptoOrderNo.value
    },
    {
      label: t('deposit.order_created_at'),
      value: cryptoCreatedAt.value,
      valueClass: 'shrink-0 max-sm:max-w-none',
      valueTextClass: 'whitespace-nowrap'
    },
    {
      label: t('deposit.order_deposit_method'),
      value: cryptoDisplayMethod.value,
      icon: cryptoMethodIcon.value
    }
  ])
})

const completedStatusTitle = computed(() =>
  isOrderCompleted.value ? t('deposit.order_completed') : t('deposit.order_cancelled')
)

const isFailedDepositStatus = computed(
  () => getOrderStatusColorClass('deposit', rawOrderInfo.value.status) === 'text-assistRed'
)

// 关闭订单弹窗
const handleClose = () => {
  emit('close')
}
const openDepositOrder = () => {
  emit('close')
  requestAnimationFrame(() => {
    void navigateToName('my-orders')
  })
}

// 桌面端关闭上传凭证弹窗时恢复外层订单弹窗
const handleUploadProofClose = () => {
  if (!isMobile.value) {
    emit('hidden', false)
  }
}

// 上传凭证确认后切换到“上传中”状态
const handleConfirmUpload = () => {
  confirmUploadStatus.value = 'in_progress'
}

// H5 直接叠加子弹窗，桌面端先隐藏当前订单弹窗
const openUploadPop = () => {
  if (!isMobile.value) {
    emit('hidden', true)
  }
  uploadPopShow.value = true
}

// 渲染充值地址二维码到画布
const renderQrCode = async () => {
  if (!canvasRef.value || !cryptoAddress.value) return

  await nextTick()
  if (!canvasRef.value) return

  QRCode.toCanvas(canvasRef.value, cryptoAddress.value, {
    width: 153,
    margin: 2
  })
}

// 临时改为仅提示用户手动截图保存二维码
const doCapture = () => {
  globalShowToast({
    message: t('deposit.order_save_qr_code_manual_tip'),
    type: 'success'
  })
}

// 打开取消订单确认弹窗
const doCancelOrder = () => {
  cancelOrderPopShow.value = true
}

// 处理取消订单成功并展示订单结果弹窗
const handleCancelSuccess = (detail: QueryPayOrderByOrderIdResult) => {
  emit('hidden', false)
  cancelResultStatus.value = 'Cancelled'
  cancelResultOrderInfo.value = detail
  cancelResultPopShow.value = true
}

// 关闭取消结果弹窗并同步关闭当前订单弹窗
const handleCancelResultClose = () => {
  cancelResultPopShow.value = false
  emit('close')
}

const openTerminalResultPopByOrderDetail = (detail: Partial<QueryPayOrderByOrderIdResult>) => {
  if (cancelResultPopShow.value) return

  const statusCode = normalizeOrderStatusCode('deposit', detail.status)
  if (statusCode === undefined || !isOrderTerminalStatus('deposit', statusCode)) {
    return
  }

  cancelResultStatus.value = statusCode === 1 ? 'Completed' : 'Failed'
  cancelResultOrderInfo.value = { ...detail }
  cancelResultPopShow.value = true
  confirmUploadStatus.value = 'completed'
  emit('hidden', false)
}

const openFailedResultPopByOrderDetail = (detail: Partial<QueryPayOrderByOrderIdResult>) => {
  if (cancelResultPopShow.value || !isFailedDepositStatus.value) {
    return
  }

  cancelResultStatus.value = 'Failed'
  cancelResultOrderInfo.value = { ...detail }
  cancelResultPopShow.value = true
  confirmUploadStatus.value = 'completed'
  emit('hidden', true)
}

// 复制文本到剪贴板并提示成功
const copyWord = async (word: string) => {
  const copied = await copyTextWithFallback(word)
  globalShowToast({
    message: copied ? t('deposit.copy_success') : t('deposit.copy_failed'),
    type: copied ? 'success' : 'fail'
  })
}

onMounted(() => {
  updateNoticeOverflow()
  noticeResizeObserver = new ResizeObserver(updateNoticeOverflow)
  if (noticeViewportRef.value) noticeResizeObserver.observe(noticeViewportRef.value)
  if (noticeTrackRef.value) noticeResizeObserver.observe(noticeTrackRef.value)
})

onBeforeUnmount(() => {
  noticeResizeObserver?.disconnect()
  noticeResizeObserver = null
})

watch(locale, updateNoticeOverflow, { flush: 'post' })

// 监听二维码地址与画布节点变化，自动重绘二维码
watch(
  [canvasRef, cryptoAddress],
  () => {
    renderQrCode()
  },
  { immediate: true, flush: 'post' }
)

watch(
  [() => confirmUploadStatus.value, () => rawOrderInfo.value.status],
  ([uploadStatus]) => {
    if (uploadStatus !== 'in_progress') {
      return
    }

    openTerminalResultPopByOrderDetail(rawOrderInfo.value)
  },
  { immediate: true }
)

watch(
  () => rawOrderInfo.value.status,
  () => {
    openFailedResultPopByOrderDetail(rawOrderInfo.value)
  },
  { immediate: true }
)

const cancelPopup = ref<InstanceType<typeof cancelOrderPop>>()
const proofPopup = ref<InstanceType<typeof uploadProofPop>>()
const back = () => {
  if (proofPopup.value?.back()) return true
  if (cancelResultPopShow.value) {
    handleCancelResultClose()
    return true
  }
  if (cancelOrderPopShow.value) {
    cancelPopup.value?.close()
    return true
  }
  return false
}
defineExpose({ back })
</script>

<style scoped lang="scss">
@font-face {
  font-family: 'FX-LED';
  src: url('@/static/fonts/FX-LED.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}

.led-font {
  font-family: 'FX-LED', monospace;
}

.marquee {
  animation: marquee 10s linear infinite;
}

.order-notice-track {
  width: max-content;
  min-width: 100%;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.order-notice-track--scrolling {
  animation: order-notice-marquee 10s linear infinite alternate;
}

@keyframes marquee {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

@keyframes order-notice-marquee {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(var(--marquee-distance));
  }
}
</style>
