import { inject, onBeforeUnmount, onMounted, type InjectionKey, type Ref } from 'vue'
import { routerViewLocationKey } from 'vue-router'

export const iosInnerDrawerKey: InjectionKey<(path: string) => boolean> = Symbol('iosInnerDrawer')

// 每个抽屉实例只在创建时确认所属层，避免离场或被二级页覆盖时切回 body 锁。
export const useIosInnerDrawer = () => {
  const view = inject(routerViewLocationKey)
  const isInnerDrawer = inject(iosInnerDrawerKey)
  return !!view && !!isInnerDrawer?.(view.value.fullPath)
}

/** 将滚动区延伸到操作栏下方，用等量内边距保持内容末端和可滚动距离。 */
export const useIosDrawerList = (list: Ref<HTMLElement | null>, followEnd = false) => {
  const enabled = useIosInnerDrawer()
  if (!enabled) return false

  let dispose: (() => void) | undefined
  onMounted(() => {
    const el = list.value
    const parent = el?.parentElement
    if (!el || !parent) return

    let atEnd = false
    const rememberEnd = () => {
      atEnd = el.scrollHeight - el.clientHeight - el.scrollTop <= 1
    }
    const sync = () => {
      const footer = el.nextElementSibling
      if (!footer || !el.clientHeight) return
      const height = parent.getBoundingClientRect().bottom - footer.getBoundingClientRect().top
      el.style.setProperty('--drawer-controls', `${height}px`)
      if (followEnd && atEnd) el.scrollTop = el.scrollHeight
    }
    sync()
    if (followEnd) {
      rememberEnd()
      el.addEventListener('scroll', rememberEnd, { passive: true })
    }
    const observer = new ResizeObserver(sync)
    observer.observe(parent)
    observer.observe(el)
    dispose = () => {
      observer.disconnect()
      el.removeEventListener('scroll', rememberEnd)
    }
  })
  onBeforeUnmount(() => dispose?.())
  return true
}
