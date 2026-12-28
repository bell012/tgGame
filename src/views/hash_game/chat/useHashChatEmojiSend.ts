import { sendHashChatMessage } from '@/api/modules/hash-game-chat'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { ref, watch } from 'vue'
import { hashChatEmojiContent, type HashChatEmojiId } from './emojis'

export function useHashChatEmojiSend(
  gameCode: () => string,
  canSend: () => boolean
) {
  const auth = useAuthModalStore()
  const user = useUserStore()
  const busy = ref(false)
  let roomGeneration = 0

  watch(gameCode, () => roomGeneration++, { flush: 'sync' })

  async function sendEmoji(id: HashChatEmojiId) {
    const code = gameCode()
    if (!code || !canSend() || busy.value) return false
    if (!user.userInfo?.traceId) {
      auth.openLoginModal()
      return false
    }

    const generation = roomGeneration
    busy.value = true
    try {
      const response = await sendHashChatMessage({
        gameCode: code,
        content: hashChatEmojiContent(id),
        custom: false
      })
      return (
        generation === roomGeneration &&
        response.code === 'C2' &&
        response.success
      )
    } catch {
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, sendEmoji }
}
