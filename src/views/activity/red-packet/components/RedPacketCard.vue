<template>
  <!-- 一条红包消息：头像 + 发送人信息 + 红包主体 -->
  <div class="flex w-full" :class="props.displayMode === 'pc' ? 'gap-1.5' : 'gap-[5px]'">
    <img
      :src="avatarSrc"
      alt=""
      class="shrink-0 rounded-[8px] object-cover"
      :class="props.displayMode === 'pc' ? 'size-10' : 'size-[50px]'"
      @error="avatarFailed = true"
    />

    <div
      class="flex flex-col gap-[4px]"
      :class="props.displayMode === 'pc' ? 'min-w-0 flex-1' : 'w-[260px]'"
    >
      <div
        class="flex items-center justify-between gap-[8px] pl-[6px] text-[14px] leading-[20px]"
        :class="props.displayMode === 'pc' ? 'text-text-2' : 'text-text-3'"
      >
        <span class="truncate" :class="{ 'text-text-1': props.displayMode === 'pc' }">{{
          props.item.empName?.trim() || t('redPacketPanel.defaultSender')
        }}</span>
        <span class="shrink-0">{{ formatDateTime(props.item.createTime) }}</span>
      </div>

      <button
        type="button"
        class="relative w-full cursor-pointer text-left font-inter"
        :class="[props.displayMode === 'pc' ? 'h-[106px]' : 'h-[92px]', { 'opacity-50': dimmed }]"
        @click="emit('click', props.item)"
      >
        <BubbleEar class="absolute left-0 top-[10px] h-[11px] w-[6px]" />
        <span class="bg-packet-body absolute inset-y-0 left-[6px] right-0 rounded-[6px]" />

        <span
          class="absolute left-[18px] flex flex-col"
          :class="
            props.displayMode === 'pc'
              ? 'bottom-[11px] right-[14px] top-[11px] justify-between'
              : 'top-[10.5px] w-[230px] gap-[9px]'
          "
        >
          <span class="flex items-center gap-[11px]">
            <img :src="redPacketIcon" alt="" class="h-[40px] w-[34px] shrink-0" />
            <span class="flex min-w-0 flex-col justify-center gap-[4px] text-secondary-9">
              <span class="truncate text-[16px] font-[700] leading-[19px]">{{ title }}</span>
              <span v-if="subtitle" class="truncate text-[12px] leading-[15px]">
                {{ subtitle }}
              </span>
            </span>
          </span>

          <span class="flex flex-col gap-[6px]">
            <span class="h-px w-full bg-packet-divider" />
            <span class="flex items-center justify-between gap-[8px] text-[12px] leading-[15px]">
              <span class="truncate text-secondary-9">{{ packetName }}</span>
              <span class="flex shrink-0 items-center gap-[4px] text-secondary-6">
                <img v-if="!statusText" :src="clockIcon" alt="" class="size-[12px]" />
                {{ statusText || countdown }}
              </span>
            </span>
          </span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RedEnvelopeItem } from '@/api/interface/red-envelope'
import redPacketIcon from '@/static/svg/chat/public/red-packet-icon.svg?url'
import BubbleEar from '@/static/svg/red-packet/bubble-ear.svg?component'
import clockIcon from '@/static/svg/red-packet/clock.svg?url'
import tgAvatar from '@/static/svg/red-packet/tg-avatar.svg?url'
import { resolveGameImageUrl } from '@/utils/image'
import { getStorageLanguageCode } from '@/utils/locale'
import {
  formatCountdown,
  formatDateTime,
  formatMoney,
  isDailyRedEnvelope,
  resolveRedPacketDesc,
  resolveRedPacketName
} from '../format'
import { useNow } from '../useNow'
import type { RedPacketDisplayMode } from '../useRedPacketList'

const props = withDefaults(
  defineProps<{ item: RedEnvelopeItem; displayMode?: RedPacketDisplayMode }>(),
  { displayMode: 'h5' }
)

const emit = defineEmits<{ click: [item: RedEnvelopeItem] }>()

const { t, locale } = useI18n()
const now = useNow()
const avatarFailed = ref(false)

const languageCode = computed(() => getStorageLanguageCode(String(locale.value)))

const packetName = computed(() => resolveRedPacketName(props.item, languageCode.value, t))

const packetDesc = computed(() => resolveRedPacketDesc(props.item, languageCode.value, t))

const avatarSrc = computed(() => {
  if (avatarFailed.value) return tgAvatar
  return resolveGameImageUrl(props.item.logo) || tgAvatar
})

const isDaily = computed(() => isDailyRedEnvelope(props.item))

const title = computed(() =>
  isDaily.value ? packetDesc.value : formatMoney(props.item.currency, props.item.amount ?? 0)
)

const subtitle = computed(() => (isDaily.value ? '' : packetDesc.value))

const remainingMs = computed(() => (props.item.expiredTime ?? 0) - now.value)

const countdown = computed(() => formatCountdown(remainingMs.value))

const isClaimed = computed(() => props.item.receiveState === 1)
const isExpired = computed(() => remainingMs.value <= 0)

// 已领取优先于过期。领完状态要打开弹窗才知道，卡片上不展示。
const statusText = computed(() => {
  if (isClaimed.value) return t('redPacketPanel.claimed')
  if (isExpired.value) return t('redPacketPanel.expiredTitle')
  return ''
})

const dimmed = computed(() => isClaimed.value || isExpired.value)
</script>
