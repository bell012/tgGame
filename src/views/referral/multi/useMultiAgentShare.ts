import Api from '@/api'
import type { AgentChannelId } from '@/api/modules/agent'
import { copyTextWithFallback } from '@/utils/clipboard'
import { resolveGameImageUrl } from '@/utils/image'
import { globalShowToast } from '@/utils/toast'
import { ref, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'

export function useMultiAgentShare(promotionLink: Ref<string>, channelId: Ref<AgentChannelId>) {
  const { t } = useI18n()
  const socialItems = ref<{ name: string; icon: string }[]>([])
  const showSharePopup = ref(false)
  const selectedShareChannel = ref('')

  // 从站点配置读取渠道名称与图标，沿用接口返回的顺序。
  const loadShareChannels = async () => {
    try {
      const response = await Api.agentMulti.queryShareChannels({ channelId: channelId.value })
      if (response.code !== 'C2') throw new Error(response.message)
      socialItems.value = (response.result?.shareConfigList ?? [])
        .map(item => ({
          name: String(item.shareName ?? '').trim(),
          icon: resolveGameImageUrl(item.shareDomainImage)
        }))
        .filter(item => item.name && item.icon)
    } catch (error) {
      globalShowToast({
        message:
          error instanceof Error ? error.message : t('referral.multi.register.shareChannelsFailed'),
        type: 'fail'
      })
    }
  }

  // 点击渠道后先复制个人邀请链接，复制成功才展示分享提示。
  const shareWithChannel = async (channelName = '') => {
    if (!promotionLink.value || !(await copyTextWithFallback(promotionLink.value))) {
      globalShowToast({ message: t('referral.copyFailed'), type: 'fail' })
      return
    }
    selectedShareChannel.value = channelName
    showSharePopup.value = true
  }

  return { socialItems, showSharePopup, selectedShareChannel, loadShareChannels, shareWithChannel }
}
