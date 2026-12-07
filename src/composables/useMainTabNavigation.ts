import {
  isNavigationFailure,
  NavigationFailureType,
  type NavigationFailure,
  type Router
} from 'vue-router'
import { subscribeEarlyPopState } from './earlyPopState'

// 记录需要拦截的一级页面历史返回，用于判断它是否打断了正在进行的 Tab 跳转。
let blockedHistoryVersion = 0

/** 发现需要拦截的一级页面历史返回时，更新计数。 */
export function recordBlockedMainTabHistory() {
  blockedHistoryVersion++
}

/** 等待浏览器地址和 Vue Router 的历史状态恢复到跳转前的页面。 */
function waitForHistoryRestore(router: Router, from: string, isCurrent: () => boolean) {
  return new Promise<boolean>(resolve => {
    let settled = false
    let checkTimer: ReturnType<typeof setTimeout> | undefined
    const finish = (restored: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      if (checkTimer !== undefined) clearTimeout(checkTimer)
      unsubscribe()
      resolve(restored)
    }
    const check = () => {
      checkTimer = undefined
      if (!isCurrent() || router.currentRoute.value.fullPath !== from) return finish(false)
      const address = `${window.location.pathname}${window.location.search}${window.location.hash}`
      if (
        router.resolve(address).fullPath === from &&
        router.resolve(router.options.history.location).fullPath === from
      ) {
        finish(true)
      }
    }
    // 延后检查，等待 Vue Router 的 popstate 监听器更新历史状态。
    const unsubscribe = subscribeEarlyPopState(() => {
      if (checkTimer !== undefined) clearTimeout(checkTimer)
      checkTimer = setTimeout(check, 0)
    })
    // 历史状态未能恢复时停止等待，避免一直占用监听器。
    const timeout = setTimeout(() => finish(false), 2000)
    check()
  })
}

/**
 * 执行一级 Tab 跳转；若被需要拦截的历史返回取消，恢复历史后重试。
 * 用户已有新的导航选择或跳转因其他原因失败时，不重试旧目标。
 */
export async function navigateMainTab(
  router: Router,
  navigate: () => Promise<void | NavigationFailure | undefined>,
  isCurrent: () => boolean
) {
  while (isCurrent()) {
    const from = router.currentRoute.value.fullPath
    const version = blockedHistoryVersion
    const result = await navigate()
    if (
      !isNavigationFailure(result, NavigationFailureType.cancelled) ||
      blockedHistoryVersion === version ||
      !isCurrent()
    )
      return result
    if (!(await waitForHistoryRestore(router, from, isCurrent))) return result
  }
}
