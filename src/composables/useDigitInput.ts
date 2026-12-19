import { nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'

/** 将数字格子的光标固定在输入末尾。 */
export const useDigitInput = (inputRef: Ref<HTMLInputElement | null>) => {
  const focused = ref(false)

  const moveToEnd = (input: HTMLInputElement) => {
    const end = input.value.length
    input.setSelectionRange(end, end)
  }

  const focus = () => {
    const input = inputRef.value
    if (!input) {
      void nextTick(() => {
        if (inputRef.value) focus()
      })
      return
    }
    input.focus()
    moveToEnd(input)
  }

  const onFocus = (event: FocusEvent) => {
    focused.value = true
    moveToEnd(event.target as HTMLInputElement)
  }
  const onBlur = () => {
    focused.value = false
  }
  const onBeforeInput = (event: InputEvent) => {
    const input = event.target as HTMLInputElement
    const end = input.value.length
    if (event.inputType.startsWith('delete') && end) {
      input.setSelectionRange(end - 1, end)
    } else if (event.inputType !== 'insertReplacementText') {
      input.setSelectionRange(end, end)
    }
  }

  const stop = watch(
    inputRef,
    (input, previous) => {
      previous?.removeEventListener('focus', onFocus)
      previous?.removeEventListener('blur', onBlur)
      previous?.removeEventListener('beforeinput', onBeforeInput)
      if (!input) focused.value = false
      input?.addEventListener('focus', onFocus)
      input?.addEventListener('blur', onBlur)
      input?.addEventListener('beforeinput', onBeforeInput)
    },
    { immediate: true, flush: 'post' }
  )

  onBeforeUnmount(() => {
    const input = inputRef.value
    input?.removeEventListener('focus', onFocus)
    input?.removeEventListener('blur', onBlur)
    input?.removeEventListener('beforeinput', onBeforeInput)
    stop()
  })

  return { focused, focus }
}
