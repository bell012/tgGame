import { sendHashChatMessage } from '@/api/modules/hash-game-chat'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { ref, watch } from 'vue'
import { hashChatEmojiContent, type HashChatEmojiId } from './emojis'
import { recordOwnMessageTime } from './ownMessageTimes'

export function useHashChatEmojiSend(gameCode: () => string, canSend: () => boolean) {
  const auth = useAuthModalStore()
  const user = useUserStore()
  const busy = ref(false)
  let roomGeneration = 0

  watch(gameCode, () => roomGeneration++, { flush: 'sync' })

  async function sendEmoji(id: HashChatEmojiId) {
    const code = gameCode()
    if (!code || !canSend() || busy.value) return false
    const traceId = user.userInfo?.traceId
    if (!traceId) {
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
      if (response.code !== 'C2' || !response.success) return false

      recordOwnMessageTime(traceId, code, response.result?.time)
      return generation === roomGeneration && traceId === user.userInfo?.traceId
    } catch {
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, sendEmoji }
}
