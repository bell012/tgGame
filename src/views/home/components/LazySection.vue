<template>
  <div ref="containerRef" class="w-full">
    <SkeletonTransition>
      <div v-if="shouldRender"><slot /></div>
      <SkeletonBlock v-else><slot name="placeholder" /></SkeletonBlock>
    </SkeletonTransition>
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { computed, ref } from 'vue'
import { useIntersectionObserver } from '@/composables/useIntersectionObserver'

const props = withDefaults(
  defineProps<{
    rootMargin?: string
    threshold?: number | number[]
    eager?: boolean
  }>(),
  {
    rootMargin: '300px 0px',
    threshold: 0,
    eager: false
  }
)

const containerRef = ref<HTMLElement | null>(null)
const shouldRender = ref(props.eager)

const observer = useIntersectionObserver({
  target: containerRef,
  rootMargin: props.rootMargin,
  threshold: props.threshold,
  enabled: computed(() => !shouldRender.value),
  once: true,
  onChange: ({ isIntersecting }) => {
    if (isIntersecting) {
      shouldRender.value = true
    }
  }
})

if (!observer.isSupported) {
  shouldRender.value = true
}
</script>
