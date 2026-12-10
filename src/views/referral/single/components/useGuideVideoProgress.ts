import { computed, ref, type Ref } from 'vue'

/** iOS Safari 停在第 0 秒时不绘制画面，需要略微前移才能显示首帧。 */
const FIRST_FRAME_TIME = 0.05

/**
 * Guide 视频首帧与播放进度状态。
 */
export function useGuideVideoProgress(videoRef: Ref<HTMLVideoElement | null>) {
  const currentTime = ref(0)
  const duration = ref(0)

  const progressPercent = computed(() => {
    if (!duration.value) return 0
    return Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100))
  })

  /** 将秒数格式化为 m:ss。 */
  function formatDuration(seconds: number) {
    const normalizedSeconds = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
    return `${Math.floor(normalizedSeconds / 60)}:${String(normalizedSeconds % 60).padStart(2, '0')}`
  }

  /** 视频元信息加载后同步总时长。 */
  function syncDuration() {
    const value = videoRef.value?.duration
    duration.value = value && Number.isFinite(value) ? value : 0
  }

  /** 播放期间同步当前进度。 */
  function syncCurrentTime() {
    currentTime.value = videoRef.value?.currentTime || 0
  }

  /** 未播放时让视频停在首帧，打开即可看到画面。 */
  function showFirstFrame() {
    const video = videoRef.value
    if (!video || !video.paused || video.currentTime > 0) return

    video.currentTime = FIRST_FRAME_TIME
  }

  /** 根据进度条输入跳转播放时间。 */
  function seekVideo(event: Event) {
    const value = Number((event.target as HTMLInputElement).value)
    if (!videoRef.value || !Number.isFinite(value)) return

    videoRef.value.currentTime = value
    currentTime.value = value
  }

  /** 重置进度显示。 */
  function resetProgress() {
    currentTime.value = 0
  }

  return {
    currentTime,
    duration,
    progressPercent,
    formatDuration,
    syncDuration,
    syncCurrentTime,
    showFirstFrame,
    seekVideo,
    resetProgress
  }
}
