<template>
  <div
    class="game-detail-h5-header-spacer game-detail-h5-header-frame"
    :data-pull-bounce-anchor="props.fullscreen ? undefined : 'primary'"
  >
    <div
      v-show="!props.fullscreen"
      class="game-detail-h5-header game-detail-h5-header-frame fixed inset-x-0 top-0 z-20"
    >
      <div class="game-detail-h5-header-safe-area">
        <div class="game-detail-h5-header-bar">
          <div class="size-[33px] flex items-center justify-center">
            <button
              type="button"
              class="size-[33px] bg-opacity-5 rounded-md flex items-center justify-center cursor-pointer"
              @click="router.back()"
            >
              <ArrowLeftIcon class="w-3.5 h-3.5 text-text-1" />
            </button>
          </div>

          <div
            class="flex min-w-0 flex-1 items-center justify-center overflow-hidden px-1 text-base font-extrabold text-text-1"
          >
            <span class="truncate"><slot /></span>
          </div>

          <div class="size-[33px] shrink-0" />
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import { useRouter } from 'vue-router'

const router = useRouter()
const props = defineProps<{ fullscreen: boolean }>()
</script>
<style scoped lang="scss">
.game-detail-h5-header-frame {
  // 套壳偏移单独作为 padding：构建成无单位 0 时仍合法，不参与长度加法。
  box-sizing: content-box;
  height: calc(var(--app-shell-header-height) + env(safe-area-inset-top, 0rem));
  padding-top: var(--app-shell-top-safe-offset, 0px);
  flex-shrink: 0;
}

.game-detail-h5-header {
  background: var(--color-background-level-2);
}

.game-detail-h5-header-safe-area {
  padding-top: env(safe-area-inset-top, 0px);
  padding-right: constant(safe-area-inset-right);
  padding-right: env(safe-area-inset-right, 0px);
  padding-left: constant(safe-area-inset-left);
  padding-left: env(safe-area-inset-left, 0px);
}

/* 套壳偏移已包含系统安全区，不再额外叠加 env(safe-area-inset-top)。 */
:global(html.android-app-shell) .game-detail-h5-header-frame {
  height: var(--app-shell-header-height);
}

:global(html.android-app-shell) .game-detail-h5-header-safe-area {
  padding-top: 0;
}

.game-detail-h5-header-bar {
  display: flex;
  align-items: center;
  width: 100%;
  height: var(--app-shell-header-height);
  padding-right: 10px;
  padding-left: 10px;
}
</style>
