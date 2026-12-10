<template>
  <!-- Guide 视频页根容器 -->
  <div v-if="isReady">
    <!-- 视频播放遮罩层 -->
    <section
      class="fixed inset-0 z-[9999] flex overflow-hidden"
      :class="isMobile ? 'bg-black' : 'items-center justify-center bg-mask-60-1'"
      @click.self="handleMaskClick"
    >
      <!-- 视频播放容器 -->
      <div
        ref="playerContainerRef"
        class="relative overflow-hidden bg-black"
        :class="isMobile ? 'h-full w-full' : 'h-[667px] w-[375px] rounded-[16px]'"
      >
        <!-- 视频主体 -->
        <video
          ref="videoRef"
          class="h-full w-full bg-black object-contain"
          :src="guideVideoSrc"
          :poster="guideVideoPoster"
          playsinline
          preload="auto"
          @click="togglePlay"
          @loadedmetadata="syncDuration"
          @loadeddata="showFirstFrame"
          @timeupdate="syncCurrentTime"
          @play="isPlaying = true"
          @pause="isPlaying = false"
          @volumechange="syncMutedState"
        ></video>

        <!-- 暂停时的视频遮罩，保证白色控件在画面上可读 -->
        <div v-if="!isPlaying" class="pointer-events-none absolute inset-0 bg-mask-40"></div>

        <!-- 视频控制层 -->
        <div class="absolute inset-0">
          <!-- 顶部视频操作按钮组 -->
          <div class="absolute left-[10px] top-[54.67px] h-[16.67px] w-[355px]">
            <!-- 全屏按钮 -->
            <button
              class="absolute left-0 top-0 h-[16.67px] w-[16.67px]"
              type="button"
              @click="toggleFullscreen"
            >
              <img :src="videoFullscreenIcon" alt="" class="h-full w-full object-contain" />
            </button>

            <!-- 返回按钮 -->
            <button
              class="absolute left-[46.67px] top-0 h-[16.67px] w-[16.67px]"
              type="button"
              @click="goBack"
            >
              <img :src="videoBackIcon" alt="" class="h-full w-full object-contain" />
            </button>

            <!-- 静音切换按钮 -->
            <button
              class="absolute right-0 top-0 h-[16.67px] w-[16.67px]"
              type="button"
              @click="toggleMute"
            >
              <img
                :src="isMuted ? videoVolumeOffIcon : videoVolumeOnIcon"
                alt=""
                class="h-full w-full object-contain"
              />
            </button>
          </div>

          <!-- 中间播放控制按钮组 -->
          <div
            class="absolute left-1/2 top-1/2 flex h-[34px] w-[212.67px] -translate-x-1/2 -translate-y-1/2 flex-row items-center justify-center gap-[60px]"
          >
            <!-- 后退 10 秒按钮 -->
            <button class="relative h-[29.33px] w-[29.33px]" type="button" @click="seekBy(-10)">
              <img :src="videoRewindIcon" alt="" class="h-full w-full object-contain" />
              <span
                class="absolute left-1/2 top-1/2 h-[18.67px] w-[15px] -translate-x-1/2 translate-y-[-7.33px] text-center font-['MiSans'] text-[14px] font-[380] leading-[18.67px] text-common-100"
              >
                10
              </span>
            </button>

            <!-- 播放暂停按钮 -->
            <button class="relative h-[34px] w-[34px]" type="button" @click="togglePlay">
              <img
                :src="isPlaying ? videoPauseIcon : videoPlayIcon"
                alt=""
                class="absolute left-1/2 top-1/2 h-[33.94px] w-[27.41px] -translate-x-1/2 -translate-y-1/2 object-contain"
                :class="isPlaying ? 'w-[33.94px]' : 'w-[27.41px]'"
              />
            </button>

            <!-- 前进 10 秒按钮 -->
            <button class="relative h-[29.33px] w-[29.33px]" type="button" @click="seekBy(10)">
              <img :src="videoForwardIcon" alt="" class="h-full w-full object-contain" />
              <span
                class="absolute left-1/2 top-1/2 h-[18.67px] w-[15px] -translate-x-1/2 translate-y-[-7.33px] text-center font-['MiSans'] text-[14px] font-[380] leading-[18.67px] text-common-100"
              >
                10
              </span>
            </button>
          </div>

          <!-- 底部播放进度 -->
          <div
            class="absolute inset-x-[10px] flex items-center gap-[8px] text-[10px] leading-[12px] text-common-100"
            :class="isMobile ? 'bottom-[calc(env(safe-area-inset-bottom)+24px)]' : 'bottom-[24px]'"
          >
            <span class="w-[28px] shrink-0">{{ formatDuration(currentTime) }}</span>
            <input
              :aria-label="t('chatPublic.videoProgress')"
              class="guide-video-progress h-[4px] min-w-0 flex-1"
              type="range"
              min="0"
              step="0.1"
              :max="duration || 0"
              :value="currentTime"
              :style="{ '--video-progress': `${progressPercent}%` }"
              @input="seekVideo"
            />
            <span class="w-[28px] shrink-0 text-right">{{ formatDuration(duration) }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- PC 页面遮罩底色 -->
    <section v-if="!isMobile" class="min-h-screen bg-bg-1">
      <div class="fixed inset-0 z-[9998] bg-bg-1" aria-hidden="true"></div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useIsMobile } from '@/composables/useMediaQuery'
import videoBackIcon from '@/static/img/videos/video-back.png'
import videoForwardIcon from '@/static/img/videos/video-forward-10.png'
import videoFullscreenIcon from '@/static/img/videos/video-fullscreen.png'
import videoPauseIcon from '@/static/img/videos/video-pause.png'
import videoPlayIcon from '@/static/img/videos/video-play.png'
import videoRewindIcon from '@/static/img/videos/video-rewind-10.png'
import videoVolumeOffIcon from '@/static/img/videos/video-volume-off.png'
import videoVolumeOnIcon from '@/static/img/videos/video-volume-on.png'
import { navigateTo } from '@/utils/router'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useGuideVideoProgress } from '../components/useGuideVideoProgress'

const router = useRouter()
const { t } = useI18n()
const isMobile = useIsMobile()
const isReady = ref(false)
const videoRef = ref<HTMLVideoElement | null>(null)
const playerContainerRef = ref<HTMLElement | null>(null)
const isPlaying = ref(false)
const isMuted = ref(false)
const guideVideoSrc = '/guide/videos/guide-home-intro.mp4'
const guideVideoPoster = '/guide/videos/guide-home-intro-poster.jpg'
const {
  currentTime,
  duration,
  progressPercent,
  formatDuration,
  syncDuration,
  syncCurrentTime,
  showFirstFrame,
  seekVideo
} = useGuideVideoProgress(videoRef)

/**
 * 处理页面初始化完成状态，避免首屏端态抖动。
 */
onMounted(() => {
  isReady.value = true
})

/**
 * 返回上级页面，直达时回到推荐页。
 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
    return
  }

  navigateTo('/referral')
}

/**
 * 处理 PC 遮罩点击关闭。
 */
function handleMaskClick() {
  if (isMobile.value) {
    return
  }

  goBack()
}

/**
 * 切换播放状态。
 */
async function togglePlay() {
  const video = videoRef.value

  if (!video) {
    return
  }

  if (video.paused) {
    await video.play()
    return
  }

  video.pause()
}

/**
 * 按秒数调整播放进度。
 */
function seekBy(seconds: number) {
  const video = videoRef.value

  if (!video) {
    return
  }

  const duration = Number.isFinite(video.duration) ? video.duration : 0
  video.currentTime = Math.min(
    Math.max(video.currentTime + seconds, 0),
    duration || video.currentTime
  )
}

/**
 * 切换静音状态。
 */
function toggleMute() {
  const video = videoRef.value

  if (!video) {
    return
  }

  video.muted = !video.muted
  isMuted.value = video.muted
}

/**
 * 同步视频静音状态。
 */
function syncMutedState() {
  isMuted.value = Boolean(videoRef.value?.muted)
}

/**
 * 切换全屏播放。
 */
async function toggleFullscreen() {
  const container = playerContainerRef.value

  if (!container) {
    return
  }

  if (document.fullscreenElement) {
    await document.exitFullscreen()
    return
  }

  await container.requestFullscreen()
}
</script>

<style scoped>
.guide-video-progress {
  -webkit-appearance: none;
  appearance: none;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    var(--color-common-100) 0%,
    var(--color-common-100) var(--video-progress),
    var(--color-common-60) var(--video-progress),
    var(--color-common-60) 100%
  );
  outline: none;
}

.guide-video-progress::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: transparent;
}

.guide-video-progress::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  margin-top: -3px;
  border: 0;
  border-radius: 50%;
  background: var(--color-common-100);
}

.guide-video-progress::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--color-common-60);
}

.guide-video-progress::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--color-common-100);
}

.guide-video-progress::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 50%;
  background: var(--color-common-100);
}
</style>
