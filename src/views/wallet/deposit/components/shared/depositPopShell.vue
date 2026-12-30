<template>
  <teleport :to="teleportTarget ?? 'body'">
    <transition :name="props.transitionType" @after-leave="afterLeave">
      <div
        v-if="modelValue"
        v-show="!isHidden"
        class="modal-overlay"
        :data-ios-mask="overlayStyle && withMask ? '' : undefined"
        :class="[
          withMask ? 'bg-mask-60-1' : 'bg-transparent',
          overlayStyle &&
            '[&>.modal-container>.overflow-y-auto]:overscroll-contain [&>.modal-container>.overflow-y-auto]:pb-[calc(14px+var(--ios-overlay-tail))]'
        ]"
        :style="overlayStyle"
        @click.self="handleOverlayClick"
      >
        <slot />
      </div>
    </transition>
  </teleport>
</template>

<script setup lang="ts">
import { useIosTransitionOverlay } from '@/composables/useIosFullscreenOverlay'

interface Props {
  teleportTarget?: HTMLElement | null
  modelValue: boolean
  isHidden?: boolean
  withMask?: boolean
  zoom?: boolean
  closeOnOverlayClick?: boolean
  transitionType?: 'modal' | 'drawer-slide'
}

const props = withDefaults(defineProps<Props>(), {
  isHidden: false,
  withMask: true,
  zoom: false,
  closeOnOverlayClick: true,
  transitionType: 'modal'
})

const { overlayStyle, afterLeave } = useIosTransitionOverlay(
  () => props.modelValue,
  () => props.transitionType === 'drawer-slide',
  () => !!props.teleportTarget
)

const emit = defineEmits<{
  'overlay-close': []
}>()

// 处理遮罩层点击事件
const handleOverlayClick = () => {
  if (!props.closeOnOverlayClick) return
  emit('overlay-close')
}
</script>

<style scoped lang="scss">
.modal-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: hidden;
  z-index: 999;
}

@media (min-width: 640px) {
  .modal-overlay {
    align-items: center;
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active :deep(.modal-container),
.modal-leave-active :deep(.modal-container) {
  transition: transform 0.3s ease;
}

.modal-enter-from :deep(.modal-container),
.modal-leave-to :deep(.modal-container) {
  transform: translateY(100%);
}

@media (min-width: 640px) {
  .modal-enter-from :deep(.modal-container),
  .modal-leave-to :deep(.modal-container) {
    transform: scale(0.9);
  }
}

// 抽屉滑动动画 - 从右往左滑入，从左往右滑出
.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  transform: translateX(100%);
}

.drawer-slide-enter-to,
.drawer-slide-leave-from {
  transform: translateX(0);
}
</style>
