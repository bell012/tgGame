import { onActivated, onBeforeUnmount, onDeactivated, onMounted } from 'vue'

/** 保留已渲染的页面，仅在页面再次可见时刷新过时数据。 */
export function useTabRevalidation(interval: number, refresh: () => void | Promise<void>) {
  let active = false
  let lastCheck = Date.now()
  let pending = false

  const revalidate = () => {
    if (
      !active ||
      document.visibilityState === 'hidden' ||
      pending ||
      Date.now() - lastCheck < interval
    )
      return
    pending = true
    lastCheck = Date.now()
    void Promise.resolve()
      .then(refresh)
      .catch(() => {
        lastCheck = 0
      })
      .finally(() => {
        pending = false
      })
  }

  onMounted(() => {
    active = true
    document.addEventListener('visibilitychange', revalidate)
  })
  onActivated(() => {
    active = true
    revalidate()
  })
  onDeactivated(() => {
    active = false
  })
  onBeforeUnmount(() => {
    active = false
    document.removeEventListener('visibilitychange', revalidate)
  })
}
