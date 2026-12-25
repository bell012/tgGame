import Api from '@/api'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import i18n from '@/i18n'
import { useUserStore } from '@/stores/user'
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'

export const usePcAgentRewardTabStore = defineStore('pcAgentRewardTab', () => {
  const userStore = useUserStore()
  const { currentCurrencyCode } = useDisplayCurrency()
  const sessionVersion = ref(0)
  const contextKey = computed(() =>
    JSON.stringify([sessionVersion.value, currentCurrencyCode.value, i18n.global.locale.value])
  )

  // null 表示首次查询失败，暂时显示五个 Tab，后续查询时保留导航。
  const availability = reactive(new Map<string, boolean | null>())
  const pending = new Map<string, ReturnType<typeof Api.agentMulti.queryRewardBoxes>>()
  const tabState = computed(() => {
    const visible = availability.get(contextKey.value)
    if (visible === undefined) return 'loading'
    return visible ? 'visible' : 'hidden'
  })

  watch(
    [
      () => userStore.userInfo?.traceId,
      () => userStore.userInfo?.tradeToken,
      () => userStore.userInfo?.memberId ?? userStore.acctInfo?.memberId,
      () => userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId
    ],
    () => {
      availability.clear()
      pending.clear()
      sessionVersion.value++
    },
    { flush: 'sync' }
  )

  function loadBoxes() {
    const key = contextKey.value
    const inFlight = pending.get(key)
    if (inFlight) return inFlight

    const request = Api.agentMulti
      .queryRewardBoxes({ channelId: '3' })
      .then(response => {
        if (
          pending.get(key) === request &&
          response.code === 'C2' &&
          Array.isArray(response.result?.boxInfos)
        ) {
          availability.set(key, response.result.boxInfos.length > 0)
        }
        return response
      })
      .finally(() => {
        if (pending.get(key) !== request) return
        pending.delete(key)
        if (!availability.has(key)) availability.set(key, null)
      })

    pending.set(key, request)
    return request
  }

  function ensureTabState(refresh = false) {
    if (refresh || availability.get(contextKey.value) == null) {
      // 失败时由导航使用回退状态，奖励页自行处理请求错误。
      void loadBoxes().catch(() => {})
    }
  }

  return { contextKey, tabState, loadBoxes, ensureTabState }
})
