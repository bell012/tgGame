import { computed, ref, watch } from 'vue'
import Api from '@/api'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { buildReferralLink } from '@/utils/referral-link'
import { formatLinkCode } from '@/utils/toast'

/**
 * 根据站点代理模式和当前登录会员生成个人中心推广链接。
 * 链接随站点配置、会员信息和单级代理分享配置变化而更新。
 */
export const usePersonalReferralLink = () => {
  const siteConfigStore = useSiteConfigStore()
  const userStore = useUserStore()
  const isMobile = useIsMobile()
  const singleShareUrl = ref('')
  const singleShareLoading = ref(false)
  // agent_type 为 2 时使用多级代理推广链接，其余情况沿用单级代理逻辑。
  const isMultiAgent = computed(
    () => Number(siteConfigStore.config?.baseSiteConfig?.agent_type) === 2
  )

  // 单级代理优先使用 agent64 返回的分享地址。账号、代理模式或终端变化时重新获取。
  watch(
    [
      () => siteConfigStore.isInitialized,
      isMultiAgent,
      () => userStore.userInfo?.traceId,
      isMobile
    ],
    async ([ready, multiAgent, traceId, mobile], _previous, onCleanup) => {
      let current = true
      // 配置或账号变化后，忽略之前尚未返回的请求结果。
      onCleanup(() => {
        current = false
      })
      singleShareUrl.value = ''
      singleShareLoading.value = false
      if (!ready || multiAgent || !traceId) return

      // 渠道 4 对应 H5，渠道 3 对应 PC。
      singleShareLoading.value = true
      try {
        const response = ensureApiBusinessSuccess(
          await Api.agent.queryReferralShareConfig({ channelId: mobile ? '4' : '3' })
        )
        if (current) singleShareUrl.value = String(response.result?.initUrl ?? '').trim()
      } catch (error) {
        console.error('[personalCenter] fetch referral share config failed:', error)
      } finally {
        if (current) singleShareLoading.value = false
      }
    },
    { immediate: true }
  )

  // 站点配置或账号尚未就绪时不生成链接，避免展示或复制错误地址。
  return computed(() => {
    if (!siteConfigStore.isInitialized || !userStore.userInfo?.traceId) return ''
    const config = siteConfigStore.config?.baseSiteConfig
    if (isMultiAgent.value) {
      // 多级代理使用站点分享地址和当前会员 ID，与代理中心保持一致。
      const memberId = Number(userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId)
      const code = Number.isSafeInteger(memberId) && memberId > 0 ? String(memberId) : ''
      return buildReferralLink(String(config?.agent_share_url ?? config?.agentShareUrl ?? ''), code)
    }
    if (singleShareLoading.value) return ''
    // 单级代理依次使用 agent64 分享地址、站点配置地址和当前站点域名。
    const base =
      singleShareUrl.value ||
      String(config?.agent_share_url ?? '').trim() ||
      (typeof window === 'undefined' ? '' : window.location.origin)
    return buildReferralLink(base, formatLinkCode(userStore.userInfo?.rowId))
  })
}
