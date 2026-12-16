<template>
  <!-- H5 公共头部 -->
  <div
    class="h5-header-spacer"
    :class="[heightClass, { 'shrink-0': props.safeTop, 'h5-header-shell-sticky': props.fixedTop }]"
  >
    <div
      class="h5-header-bar"
      :class="[
        heightClass,
        { 'pt-[env(safe-area-inset-top,0rem)]': props.safeTop },
        props.fixedTop
          ? 'fixed left-0 top-0 z-[99] flex w-full items-center bg-bg-2 px-[10px]'
          : 'relative z-[1] flex w-full items-center bg-bg-2 px-[10px]'
      ]"
    >
      <!-- 左侧返回按钮 -->
      <div class="size-[33px] flex items-center justify-center">
        <button
          v-if="props.showBack"
          type="button"
          class="size-[33px] bg-opacity-5 rounded-md flex items-center justify-center cursor-pointer"
          @click="handleBack"
        >
          <ArrowLeftIcon :class="props.leftIconClass || 'h-3.5 w-3.5 text-text-1'" />
        </button>
      </div>

      <!-- 中间标题 -->
      <div class="flex flex-1 justify-center items-center text-base font-[700] text-text-1">
        <slot>{{ props.title }}</slot>
      </div>

      <!-- 右侧按钮 -->
      <div class="size-[33px] rounded-md flex items-center justify-center">
        <div
          v-if="props.showSort"
          class="size-[33px] bg-opacity-5 rounded-md flex items-center justify-center cursor-pointer"
          @click="handleSort"
        >
          <component
            :is="props.rightIcon || SiftIcon"
            :class="props.rightIconClass || 'h-3.5 w-3.5 text-text-1'"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import SiftIcon from '@/static/svg/sift.svg?component'
import { computed, type Component } from 'vue'
import { useRouter } from 'vue-router'

interface Props {
  title?: string
  showSort?: boolean
  showBack?: boolean
  leftIconClass?: string
  rightIcon?: Component
  rightIconClass?: string
  fixedTop?: boolean
  safeTop?: boolean
  disableDefaultBack?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  showSort: false,
  showBack: true,
  leftIconClass: '',
  rightIconClass: '',
  fixedTop: true,
  disableDefaultBack: false
})

// 固定栏与占位同步计入顶部安全区，套壳仍沿用全局的高度和内边距。
const heightClass = computed(() =>
  props.safeTop
    ? 'h-[calc(var(--app-shell-header-height)+env(safe-area-inset-top,0rem))]'
    : 'h-[49px]'
)

const emit = defineEmits<{
  back: []
  sort: []
}>()

const router = useRouter()

const handleBack = () => {
  emit('back')
  if (!props.disableDefaultBack) {
    router.back()
  }
}

const handleSort = () => {
  emit('sort')
}
</script>
