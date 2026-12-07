type PopStateHandler = (event: PopStateEvent) => void

const handlers = new Set<PopStateHandler>()
let installed = false

/** 在 Vue Router 创建历史监听器前注册，确保业务监听器先收到浏览器的历史变化。 */
export function installEarlyPopStateListener() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('popstate', event => {
    for (const handler of handlers) handler(event)
  })
}

/** 订阅提前收到的历史变化事件，返回的函数用于取消订阅。 */
export function subscribeEarlyPopState(handler: PopStateHandler) {
  handlers.add(handler)
  return () => handlers.delete(handler)
}
