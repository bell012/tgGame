import { computed, nextTick, ref, type Ref, watch } from 'vue'

const PRESET_ROW_LIMIT = 2

// 管理预设金额 / 充值方式等网格的展开状态与回滚行为
export const usePresetGrid = (
  scrollRef: Ref<HTMLElement | null>,
  items?: Ref<{ length: number }>,
  columns?: number,
  rowLimit = PRESET_ROW_LIMIT
) => {
  const expanded = ref(false)
  // 未传入数量时保持原行为，展开按钮由调用方自己决定是否显示
  const canExpand = computed(() => {
    if (!items || !columns) return true
    return items.value.length > columns * rowLimit
  })

  watch(canExpand, value => {
    if (!value) expanded.value = false
  })

  watch(expanded, async isExpanded => {
    if (isExpanded) return

    await nextTick()
    scrollRef.value?.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  })

  return {
    expanded,
    canExpand
  }
}
