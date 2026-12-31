import { reactive } from 'vue'

// 与聊天室保留的最近 200 条消息对齐，并在两个端的发送入口之间共享。
const confirmedSends = reactive(new Set<string>())

function sendKey(traceId: string, gameCode: string, time: number) {
  return JSON.stringify([traceId, gameCode, time])
}

export function recordOwnMessageTime(traceId: string, gameCode: string, time: number | undefined) {
  if (typeof time !== 'number' || !Number.isSafeInteger(time) || time <= 0) return
  confirmedSends.add(sendKey(traceId, gameCode, time))
  if (confirmedSends.size > 200) {
    const oldest = confirmedSends.values().next().value
    if (oldest !== undefined) confirmedSends.delete(oldest)
  }
}

export function hasOwnMessageTime(traceId: string, gameCode: string, time: number) {
  return confirmedSends.has(sendKey(traceId, gameCode, time))
}
