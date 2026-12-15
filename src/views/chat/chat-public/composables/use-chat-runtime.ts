import Api from '@/api'
import type {
  AutoReplyItem,
  AutoReplyType,
  ChatConfig,
  ChatHistoryPage,
  ChatHistoryRecord,
  ChatQaConfig,
  OnlineChatCustomer
} from '@/api/interface/chat'
import type { UploadPictureResult } from '@/api/interface/picture'
import i18n from '@/i18n'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { prepareUploadImage } from '@/utils/compress-upload-image'
import { getDeviceTraceId } from '@/utils/deviceId'
import { globalShowToast } from '@/utils/toast'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  createMessageId,
  formatChatMessageTime,
  getChatPlainText,
  getChatTimePeriod,
  resolveChatMediaUrl
} from '../shared'
import type {
  ChatImageItem,
  ChatMessage,
  ChatParticipant,
  ChatRedPacket,
  ChatReplyContentType,
  ChatReplyInfo,
  ChatReplyTarget,
  ChatSocketMessage,
  ConversationItem,
  MessageDirection,
  MessageType,
  QuickIssue
} from '../types'
import {
  CHAT_CACHE_PAGE_SIZE,
  deleteCachedChatMessages,
  loadAllCachedChatMessages,
  loadCachedChatMessageById,
  loadCachedChatMessages,
  pruneCachedChatMessages,
  saveCachedChatMessage
} from './chat-message-cache'
import { useChatConnection } from './use-chat-connection'

const CHAT_VISITOR_STORAGE_KEY = 'chat_visitor_id'
const CHAT_HISTORY_PAGE_SIZE = 20
/** 已读取欢迎语配置的会话；键中包含用户、商户和客服，避免切换账号时误复用。 */
const requestedWelcomeReminderConversationKeys = new Set<string>()
const CHAT_MAX_IMAGE_BYTES = 10 * 1024 * 1024
const CHAT_MAX_VIDEO_BYTES = 100 * 1024 * 1024

/** 将未知接口返回值转换为可安全遍历的数组。 */
const toArray = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

/** 解码后端以 URL 编码传输的昵称；非法编码保持原文，避免影响消息正文和媒体地址。 */
const decodeChatDisplayName = (value: unknown) => {
  const source = String(value ?? '').trim()
  if (!source) return ''

  try {
    return decodeURIComponent(source.replace(/\+/g, '%20'))
  } catch {
    return source
  }
}

/** 为首次打开的客服会话读取欢迎语配置。 */
const requestWelcomeReminderConfig = () => {
  return Api.chat
    .queryChatConfig({ t: Date.now() }, { showErrorToast: false })
    .then(response => (response.code === 'C2' ? (response.result ?? null) : null))
    .catch(() => null)
}

/** 将后台字符串形式的 qaConfig 安全转换为欢迎语配置对象。 */
const parseChatQaConfig = (value: ChatConfig['qaConfig']): ChatQaConfig | null => {
  if (!value) return null
  if (typeof value === 'object') return value

  try {
    const parsedValue = JSON.parse(value) as unknown
    return parsedValue && typeof parsedValue === 'object' ? (parsedValue as ChatQaConfig) : null
  } catch {
    return null
  }
}

/** 解析 WebSocket 红包消息 content 中的 JSON 数据，异常数据按普通文本处理。 */
const parseChatRedPacket = (value: unknown): ChatRedPacket | null => {
  try {
    const parsedValue = JSON.parse(String(value ?? '')) as Record<string, unknown>
    const id = parsedValue.id
    const status = Number(parsedValue.status)
    const amount = parsedValue.amount
    const currency = typeof parsedValue.currency === 'string' ? parsedValue.currency.trim() : ''

    if ((typeof id !== 'string' && typeof id !== 'number') || (status !== 0 && status !== 1)) {
      return null
    }

    // 历史接口中已领取的 redPack 可能只返回 id 与 status；卡片仅需状态即可正确显示。
    if (status === 1) {
      return {
        id,
        status,
        amount: typeof amount === 'string' || typeof amount === 'number' ? amount : '',
        currency
      }
    }

    if (typeof amount !== 'string' && typeof amount !== 'number') return null
    if (!currency) return null

    return { id, status, amount, currency }
  } catch {
    return null
  }
}

/** 从上传响应中提取图片文件名或地址。 */
const resolveUploadedImagePath = (result: unknown) => {
  if (typeof result === 'string') return result.trim()
  if (!result || typeof result !== 'object') return ''

  const record = result as UploadPictureResult
  return String(record.url || record.path || record.fileName || record.headPortrait || '').trim()
}

/** 判断用户选择的本地文件是否为可发送的视频格式。 */
const isVideoFile = (file: File) =>
  file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm|avi|mkv)$/i.test(file.name)

/** 判断图片文件是否为需要保留动画帧的 GIF。 */
const isGifFile = (file: File) => file.type === 'image/gif' || /\.gif$/i.test(file.name)

/** 读取或生成游客身份，确保同一浏览器会话可复用聊天缓存。 */
const getChatVisitorId = () => {
  const existingValue = localStorage.getItem(CHAT_VISITOR_STORAGE_KEY)
  if (existingValue) return existingValue

  const visitorId = `TEMP_${getDeviceTraceId()
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(-16)}`
  localStorage.setItem(CHAT_VISITOR_STORAGE_KEY, visitorId)
  return visitorId
}

/** 群发图片字段不统一，兼容字符串、对象和常见地址字段。 */
const readChatImageSource = (image: unknown) => {
  if (typeof image === 'string') return image.trim()
  if (!image || typeof image !== 'object') return ''

  const record = image as Record<string, unknown>
  return String(
    record.imgUrl ??
      record.url ??
      record.src ??
      record.path ??
      record.imageUrl ??
      record.fileUrl ??
      ''
  ).trim()
}

/** 将服务端图片字段补全为页面与 Socket 共用的图片结构。 */
const mapChatImage = (image: Partial<ChatImageItem> | string): ChatImageItem => {
  const source = typeof image === 'string' ? { imgUrl: image } : image
  return {
    imgUrl: resolveChatMediaUrl(readChatImageSource(source)),
    fileName: String(source.fileName ?? ''),
    fileFormat: String(source.fileFormat ?? ''),
    imgSize: String(source.imgSize ?? ''),
    imageWidth: Number(source.imageWidth) || 0,
    imageHeight: Number(source.imageHeight) || 0
  }
}

/** imageList 可能是数组、单对象，或后端序列化后的 JSON 字符串。 */
const parseChatImageList = (value: unknown): ChatImageItem[] => {
  let source = value
  if (typeof source === 'string') {
    const trimmed = source.trim()
    if (!trimmed) return []
    try {
      source = JSON.parse(trimmed) as unknown
    } catch {
      return [mapChatImage(trimmed)].filter(image => image.imgUrl)
    }
  }

  const items = Array.isArray(source)
    ? source
    : source && typeof source === 'object'
      ? [source]
      : []
  return items
    .map(item => mapChatImage(item as Partial<ChatImageItem> | string))
    .filter(image => image.imgUrl)
}

const uniqueChatImages = (images: ChatImageItem[]) => {
  const seen = new Set<string>()
  return images.filter(image => {
    if (seen.has(image.imgUrl)) return false
    seen.add(image.imgUrl)
    return true
  })
}

/** 图片消息没有 imageList 时，从正文里的地址或 img 标签补齐。 */
const collectContentImageItems = (content: string): ChatImageItem[] => {
  const source = content.trim()
  if (!source) return []

  const decodedSource =
    /&(?:lt|#0*60);/i.test(source) && typeof DOMParser !== 'undefined'
      ? new DOMParser().parseFromString(source, 'text/html').body.textContent || source
      : source
  const imageFilePattern = /\.(?:avif|bmp|gif|jpe?g|png|webp)(?:[?#].*)?$/i
  if (/^(?:https?:\/\/|\/)/i.test(decodedSource) && imageFilePattern.test(decodedSource)) {
    return [mapChatImage(decodedSource)].filter(image => image.imgUrl)
  }

  if (typeof DOMParser === 'undefined') return []

  const documentNode = new DOMParser().parseFromString(decodedSource, 'text/html')
  return uniqueChatImages(
    Array.from(documentNode.querySelectorAll('img'))
      .map(image => mapChatImage(image.getAttribute('src') || ''))
      .filter(image => image.imgUrl)
  )
}

/** 将服务端可扩展的引用类型收敛为页面支持的内容类型。 */
const getReplyContentType = (value: unknown): ChatReplyContentType => {
  if (value === 'image' || value === 'video') return value
  return 'text'
}

/** 旧引用记录可能只保存“图片”文案；仅接受可识别的媒体地址作为缩略图来源。 */
const getReplyMediaUrl = (replyInfo: ChatReplyInfo, replyToType: ChatReplyContentType) => {
  if (replyToType === 'text') return undefined

  const source = String(replyInfo.replyToContent ?? '').trim()
  const isMediaSource =
    /^(?:data:|blob:|https?:\/\/|\/)|[\\/]|\.(?:avif|bmp|gif|jpe?g|m4v|mkv|mov|mp4|png|webm|webp)(?:[?#].*)?$/i.test(
      source
    )

  return source && isMediaSource ? resolveChatMediaUrl(source) : undefined
}

/** 引用消息优先使用服务端展示文案；媒体缺少文案时使用内容类型的本地化名称。 */
const getReplyPreview = (replyInfo: ChatReplyInfo, replyToType: ChatReplyContentType) => {
  const quoteText = String(replyInfo.quoteText ?? '').trim()
  if (quoteText) return quoteText
  if (replyToType === 'image') return i18n.global.t('chatPublic.image')
  if (replyToType === 'video') return i18n.global.t('chatPublic.video')
  return String(replyInfo.replyToContent ?? '')
}

/** 将自动回复附带的图片统一转换成聊天消息使用的媒体结构。 */
const getAutoReplyImages = (item: AutoReplyItem) => parseChatImageList(item.imageList)

/** 兼容后台后续扩展的视频自动回复字段。 */
const getAutoReplyVideoUrl = (item: AutoReplyItem) => {
  const firstVideo = toArray<{ videoUrl?: string; url?: string }>(item.videoList)[0]
  return String(item.videoUrl ?? firstVideo?.videoUrl ?? firstVideo?.url ?? '').trim()
}

const getAutoReplyType = (item: AutoReplyItem) => String(item.replyType ?? 'text').toLowerCase()

const isAutoReplyVideo = (item: AutoReplyItem) => getAutoReplyType(item).includes('video')

/** 将当前用户、站点商户编码与当前客服拼成 IndexedDB 会话缓存键。 */
const getConversationCacheKey = (
  memberId: string,
  dealerCode: string,
  conversation: ConversationItem
) => `${memberId}:${dealerCode}:${conversation.id}`

/** 读取原始图片的尺寸，无法读取时以零值降级。 */
const getImageDimensions = (file: Blob) =>
  new Promise<{ width: number; height: number }>(resolve => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({ width: 0, height: 0 })
    }
    image.src = objectUrl
  })

/** 管理客服列表、Socket 消息、本地缓存、自动回复和图片发送的运行时状态。 */
export function useChatRuntime() {
  const userStore = useUserStore()
  const siteConfigStore = useSiteConfigStore()
  siteConfigStore.syncStoredConfig()
  const { acctInfo, userInfo } = storeToRefs(userStore)
  const { state: connectionState, errorMessage, connect, send, disconnect } = useChatConnection()
  const conversations = ref<ConversationItem[]>([])
  const messages = ref<ChatMessage[]>([])
  const quickIssues = ref<QuickIssue[]>([])
  const autoReplyItems = ref<AutoReplyItem[]>([])
  const autoReplyItemsByIssue = new Map<string, AutoReplyItem[]>()
  const activeConversation = ref<ConversationItem | null>(null)
  const loadingConversations = ref(true)
  let isLoadingConversations = false
  const loadingAutoReplies = ref(false)
  const uploadingImage = ref(false)
  const redPacketClaimingMessageIds = ref<string[]>([])
  const claimedRedPacketIds = ref<string[]>([])
  const pendingRedPacketMessageId = ref<string>()
  const redPacketSuccessAmount = ref<string | number | null>(null)
  const redPacketSuccessCurrency = ref('')
  const hasMoreCachedMessages = ref(false)
  const loadingOlderMessages = ref(false)
  let pendingMessageCacheWrite = Promise.resolve()
  let autoReplyRequestId = 0
  let serverHistoryHasMore = false
  let serverHistoryNextPage = 1
  // 即使重新进入同一客服，也不能把上一轮会话的异步结果写入新会话。
  let conversationVersion = 0
  let loadingServerHistory = false

  /** 直接读取本地 config 中由 /sy/dlicgh 缓存的 customer_service_dealer。 */
  const dealerCode = computed(() => siteConfigStore.getConfigString('customer_service_dealer'))

  /** 直接读取本地 config 中由 /sy/dlicgh 缓存的客服 Socket 主机地址。 */
  const customerServiceUrl = computed(() => siteConfigStore.getConfigString('customer_service_url'))

  /** 当前会员或游客用于查询客服列表和隔离本地缓存的身份 ID。 */
  const currentChatUserId = computed(() => {
    const memberRowId = acctInfo.value?.memberRowId ?? userInfo.value?.rowId
    return memberRowId ? String(memberRowId) : getChatVisitorId()
  })
  /** 与会话缓存键保持同一身份判定，决定 30 天会员或 7 天游客的保留期限。 */
  const isCurrentChatUserGuest = computed(
    () => !(acctInfo.value?.memberRowId ?? userInfo.value?.rowId)
  )

  /** 构建当前会员或游客写入 Socket 消息的 mine 节点。 */
  const buildMemberParticipant = (): ChatParticipant => {
    const account = String(acctInfo.value?.memberId ?? '').trim()
    const visitorId = getChatVisitorId()
    const isMember = Boolean(account)
    const memberUserId = String(acctInfo.value?.memberRowId ?? userInfo.value?.rowId ?? visitorId)

    return {
      avatar: resolveChatMediaUrl(userInfo.value?.headPortrait),
      dealerCode: dealerCode.value,
      nickName: String(userInfo.value?.nickName || '').trim() || visitorId,
      type: 'member',
      account: account || visitorId,
      userId: isMember ? memberUserId : visitorId
    }
  }

  /** 从当前客服会话生成 Socket 消息的 to 节点，account 使用接口返回的 nickName。 */
  const buildCustomerParticipant = (): ChatParticipant | null => {
    const conversation = activeConversation.value
    if (!conversation) return null
    return {
      avatar: resolveChatMediaUrl(conversation.avatar),
      dealerCode: dealerCode.value,
      nickName: conversation.nickName || '',
      type: 'customer',
      account: conversation.nickName || '',
      userId: conversation.id
    }
  }

  /** 根据引用目标还原 Socket 所需的 replyInfo 字段。 */
  const buildReplyInfo = (replyTarget?: ChatReplyTarget | null) => {
    if (!replyTarget) return undefined

    const replyToType = replyTarget.replyToType || (replyTarget.photoCount ? 'image' : 'text')
    return {
      replyToMsgId: replyTarget.id,
      // 媒体原地址随引用消息传递，接收方才能显示引用缩略图；文字仍使用预览文案。
      replyToContent: replyTarget.mediaUrl || replyTarget.preview,
      replyToType,
      replyToUserId: replyTarget.replyToUserId || '',
      replyToUserName: replyTarget.replyToUserName || replyTarget.author,
      quoteText: replyTarget.preview
    }
  }

  /** 使用当前客服和会员身份构建 WebSocket 查询参数地址。 */
  const buildSocketUrl = () => {
    const member = buildMemberParticipant()
    const customer = buildCustomerParticipant()
    const host = customerServiceUrl.value.replace(/^wss?:\/\//i, '').replace(/\/+$/, '')
    if (!customer || !host) return ''

    const socketUrl = `wss://${host}/1`
    const url = new URL(socketUrl)
    const token = String(localStorage.getItem('xAuthToken') ?? '').trim()
    const params = new URLSearchParams({
      d: dealerCode.value,
      u: member.userId,
      t: getDeviceTraceId(),
      account: member.account,
      nickName: member.nickName,
      avatar: member.avatar,
      customerId: customer.userId
    })

    if (token) {
      params.set('token', token)
    }

    params.forEach((value, key) => url.searchParams.set(key, value))
    return url.toString()
  }

  /** 将当前会话的一条消息串行增量写入 IndexedDB。 */
  const persistActiveConversationMessage = (message: ChatMessage) => {
    if (!activeConversation.value) return pendingMessageCacheWrite

    const cacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      activeConversation.value
    )
    // 在写入队列创建时固定身份，避免登录状态在异步写入前变化而误用过期策略。
    const isGuest = isCurrentChatUserGuest.value
    const messageSnapshot = {
      ...message,
      imageList: message.imageList ? [...message.imageList] : undefined
    }

    pendingMessageCacheWrite = pendingMessageCacheWrite
      .catch(() => undefined)
      .then(() => saveCachedChatMessage(cacheKey, messageSnapshot, { isGuest }))

    return pendingMessageCacheWrite
  }

  /** 扫描当前会话的已领取红包，用于禁用相同红包 ID 的待领取原消息。 */
  const syncClaimedRedPacketIds = () => {
    claimedRedPacketIds.value = [
      ...new Set(
        messages.value
          .filter(message => message.redPacket?.status === 1)
          .map(message => String(message.redPacket?.id ?? ''))
          .filter(Boolean)
      )
    ]
  }

  /** 从会话消息中找出时间最新的一条；没有消息时返回空值。 */
  const getLatestConversationMessage = (conversationMessages: ChatMessage[]) =>
    conversationMessages.reduce<ChatMessage | null>((latestMessage, message) => {
      if (!latestMessage) return message

      const latestTimestamp = Number(latestMessage.timestamp) || 0
      const messageTimestamp = Number(message.timestamp) || 0
      return messageTimestamp >= latestTimestamp ? message : latestMessage
    }, null)

  /** 会话列表使用固定媒体文案，红包及其领取记录统一显示为“[红包]”。 */
  const getConversationMessagePreview = (message: ChatMessage | null) => {
    if (!message) return ''
    if (message.type === 'red-pack' || message.system?.type === 'red-packet-claimed') {
      return i18n.global.t('chatPublic.redPacketMessagePreview')
    }
    return message.text ?? ''
  }

  /** 判断接口是否给出了可用的未读消息摘要；空对象视为未返回。 */
  const hasLastUnreadMessage = (conversation: ConversationItem) => {
    const lastUnreadMessage = conversation.lastUnreadMessage
    return Boolean(
      lastUnreadMessage && (lastUnreadMessage.content || lastUnreadMessage.contentType)
    )
  }

  /**
   * 接口没有未读消息摘要时，以该客服本地历史的最新消息补充预览。
   * 仅补充接口已返回的会话项，不会从缓存新增会话或改变接口排序、在线状态。
   */
  const hydrateConversationHistoryPreview = async (conversation: ConversationItem) => {
    if (hasLastUnreadMessage(conversation)) return conversation

    const { messages: cachedMessages } = await loadCachedChatMessages(
      getConversationCacheKey(currentChatUserId.value, dealerCode.value, conversation),
      { limit: 1 }
    )
    const latestMessage = getLatestConversationMessage(cachedMessages)
    if (!latestMessage) return conversation

    return {
      ...conversation,
      lastMessage: getConversationMessagePreview(latestMessage),
      lastMessageType: latestMessage.type,
      lastMessageTime: latestMessage.time
    }
  }

  /** 将当前已打开会话的消息预览同步到会话列表。 */
  const syncActiveConversationPreview = () => {
    if (!activeConversation.value) return

    const latestMessage = getLatestConversationMessage(messages.value)
    activeConversation.value.lastMessage = getConversationMessagePreview(latestMessage)
    activeConversation.value.lastMessageType = latestMessage?.type
    // 当前会话新增消息后，同步更新会话列表使用的本地消息时间。
    activeConversation.value.lastMessageTime = latestMessage?.time ?? ''
  }

  /** 将新消息去重写入当前会话，并立即同步到本地缓存。 */
  const upsertMessage = (message: ChatMessage) => {
    const existingIndex = messages.value.findIndex(item => item.id === message.id)
    if (existingIndex === -1) {
      messages.value.push(message)
    } else {
      messages.value[existingIndex] = { ...messages.value[existingIndex], ...message }
    }
    syncClaimedRedPacketIds()
    syncActiveConversationPreview()
    persistActiveConversationMessage(message)
  }

  /**
   * 回复协议只提供被回复消息 ID 时，从当前会话或 IndexedDB 还原媒体类型与地址。
   * 这样历史图片、视频的引用摘要也能在右侧稳定显示 35px 缩略图。
   */
  const hydrateReplyMediaFromCache = async (message: ChatMessage) => {
    const reply = message.reply
    const conversation = activeConversation.value
    if (!reply?.id || !conversation) return

    const cacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    const originalMessage =
      messages.value.find(item => item.id === reply.id) ??
      (await loadCachedChatMessageById(cacheKey, reply.id))

    if (
      !originalMessage ||
      (originalMessage.type !== 'image' && originalMessage.type !== 'video')
    ) {
      return
    }

    // 异步查询结束后，会话可能已切换；此时不能将旧会话的媒体写入当前缓存。
    if (
      !activeConversation.value ||
      getConversationCacheKey(
        currentChatUserId.value,
        dealerCode.value,
        activeConversation.value
      ) !== cacheKey
    ) {
      return
    }

    const mediaUrl =
      originalMessage.type === 'image'
        ? originalMessage.image || originalMessage.imageList?.[0]?.imgUrl
        : originalMessage.video
    if (!mediaUrl) return

    const currentMessage = messages.value.find(item => item.id === message.id)
    if (!currentMessage?.reply) return

    currentMessage.reply = {
      ...currentMessage.reply,
      mediaUrl: resolveChatMediaUrl(mediaUrl),
      photoCount: originalMessage.type === 'image' ? 1 : undefined,
      replyToType: originalMessage.type
    }
    persistActiveConversationMessage(currentMessage)
  }

  /** 图文自动回复将每张附件拆成独立媒体消息，以复用常规图片气泡渲染与预览。 */
  const appendAutoReplyImages = (message: ChatMessage) => {
    message.imageList?.forEach((image, index) => {
      upsertMessage({
        id: `${message.id}:image:${index}`,
        direction: message.direction,
        type: 'image',
        image: image.imgUrl,
        imageList: [image],
        time: message.time,
        period: message.period,
        timestamp: message.timestamp,
        read: message.read,
        status: message.status,
        contentType: 'image',
        authorId: message.authorId,
        authorName: message.authorName,
        authorAvatar: message.authorAvatar
      })
    })
  }

  /** 将服务端 Socket 业务消息转换为聊天页面数据模型。 */
  const mapSocketMessage = (payload: ChatSocketMessage): ChatMessage => {
    const timestamp = Number(payload.timestamp) || Date.now()
    // 快捷问题和答复都由会员端代发，回推和历史中的 mine 可能都是会员。
    const isAutoAnswer = payload.contentType === 'autoReplyResp'
    const isOutgoing = !isAutoAnswer && payload.mine?.type === 'member'
    const author = isAutoAnswer && payload.mine?.type === 'member' ? payload.to : payload.mine
    const isVideo = payload.contentType === 'video'
    const isAutoReply = payload.contentType === 'autoReplyReq' || isAutoAnswer
    const redPacket = payload.contentType === 'redPack' ? parseChatRedPacket(payload.content) : null
    const isRedPacket = Boolean(redPacket)
    const isReply = payload.contentType === 'reply' || Boolean(payload.replyInfo)
    const payloadRecord = payload as ChatSocketMessage & Record<string, unknown>
    const listedImages = uniqueChatImages([
      ...parseChatImageList(payloadRecord.imageList),
      ...parseChatImageList(payloadRecord.images),
      ...parseChatImageList(payloadRecord.imgs),
      ...parseChatImageList(payloadRecord.imgList),
      ...parseChatImageList(payloadRecord.picList)
    ])
    const imageList = listedImages.length
      ? listedImages
      : collectContentImageItems(String(payload.content ?? ''))
    const plainText = isRedPacket ? '' : getChatPlainText(payload.content)
    const hasImages = imageList.some(image => image.imgUrl)
    const caption =
      hasImages && imageList.some(image => image.imgUrl === plainText) ? '' : plainText
    const replyInfo = payload.replyInfo
    const replyToType = replyInfo ? getReplyContentType(replyInfo.replyToType) : 'text'

    return {
      id: String(payload.messageId),
      direction: isOutgoing ? 'outgoing' : 'incoming',
      type: isVideo
        ? 'video'
        : isAutoReply
          ? 'auto-reply'
          : isRedPacket
            ? 'red-pack'
            : isReply
              ? 'reply'
              : hasImages && !caption
                ? 'image'
                : 'text',
      text: caption,
      image: hasImages ? imageList[0]?.imgUrl : undefined,
      video: isVideo ? resolveChatMediaUrl(payload.content) : undefined,
      imageList,
      time: formatChatMessageTime(timestamp),
      period: getChatTimePeriod(timestamp),
      timestamp,
      read: isOutgoing,
      status: isOutgoing ? 'sent' : undefined,
      contentType: payload.contentType,
      socketContent: String(payload.content ?? ''),
      redPacket: redPacket || undefined,
      authorId: String(author?.userId ?? ''),
      authorName: decodeChatDisplayName(author?.nickName),
      authorAvatar: resolveChatMediaUrl(author?.avatar),
      reply: replyInfo
        ? {
            id: String(replyInfo.replyToMsgId ?? ''),
            author: decodeChatDisplayName(replyInfo.replyToUserName),
            preview: getReplyPreview(replyInfo, replyToType),
            photoCount: replyToType === 'image' ? 1 : undefined,
            mediaUrl: getReplyMediaUrl(replyInfo, replyToType),
            replyToUserId: String(replyInfo.replyToUserId ?? ''),
            replyToUserName: decodeChatDisplayName(replyInfo.replyToUserName),
            replyToType
          }
        : undefined
    }
  }

  /** 服务端历史接口的 redReceive 还原为会员右侧红包卡片和固定文案系统记录。 */
  const mapHistoryRecord = (record: ChatHistoryRecord): ChatMessage[] => {
    const payload = record.socketMessage
    if (!payload || typeof payload !== 'object') return []

    const socketPayload = payload as unknown as ChatSocketMessage
    const messageId = String(socketPayload.messageId ?? record.messageId ?? '').trim()
    if (!messageId) return []

    const contentType = String(socketPayload.contentType ?? record.contentType ?? '')
    const timestamp = Number(socketPayload.timestamp ?? record.creationTime) || Date.now()
    if (contentType === 'redReceive') {
      const redPacket = parseChatRedPacket(socketPayload.content ?? record.content)
      if (!redPacket) return []
      const sourceMessageId = (() => {
        try {
          const parsedContent = JSON.parse(
            String(socketPayload.content ?? record.content ?? '')
          ) as {
            messageId?: unknown
          }
          return String(parsedContent.messageId ?? '').trim()
        } catch {
          return ''
        }
      })()
      const claimedMessageKey = sourceMessageId || messageId

      return [
        {
          id: 'red-pack-claimed:' + claimedMessageKey,
          direction: 'outgoing',
          type: 'red-pack',
          text: '',
          time: formatChatMessageTime(timestamp),
          period: getChatTimePeriod(timestamp),
          timestamp,
          read: true,
          status: 'sent',
          contentType,
          redPacket,
          authorId: String(socketPayload.mine?.userId ?? ''),
          authorName: decodeChatDisplayName(socketPayload.mine?.nickName),
          authorAvatar: resolveChatMediaUrl(socketPayload.mine?.avatar)
        },
        {
          id: 'red-pack-system:' + claimedMessageKey,
          direction: 'incoming',
          type: 'system',
          text: '',
          time: formatChatMessageTime(timestamp),
          period: getChatTimePeriod(timestamp),
          timestamp,
          contentType: 'redPackClaimed',
          system: { type: 'red-packet-claimed', serviceName: '' }
        }
      ]
    }

    return [
      mapSocketMessage({
        ...socketPayload,
        messageId,
        content: String(socketPayload.content ?? record.content ?? ''),
        contentType,
        imageList:
          socketPayload.imageList ??
          (record as ChatHistoryRecord & { imageList?: ChatSocketMessage['imageList'] }).imageList,
        timestamp
      })
    ]
  }

  /** 服务端返回倒序，页面统一按时间正序展示；重复消息以服务端内容覆盖本地快照。 */
  const mergeHistoryMessages = (historyMessages: ChatMessage[]) => {
    if (!historyMessages.length) return

    const mergedMessages = new Map(messages.value.map(message => [message.id, message]))
    const legacyMessageIds = new Set<string>()
    historyMessages.forEach(message => {
      if (message.id.startsWith('red-pack-claimed:')) {
        const sourceMessageId = message.id.slice('red-pack-claimed:'.length)
        const claimedPrefix = 'red-pack-claimed:' + sourceMessageId + ':'
        const systemPrefix = 'red-pack-system:' + sourceMessageId + ':'
        for (const existingMessageId of mergedMessages.keys()) {
          if (
            existingMessageId.startsWith(claimedPrefix) ||
            existingMessageId.startsWith(systemPrefix)
          ) {
            mergedMessages.delete(existingMessageId)
            legacyMessageIds.add(existingMessageId)
          }
        }
      }
      const existingMessage = mergedMessages.get(message.id)
      mergedMessages.set(message.id, existingMessage ? { ...existingMessage, ...message } : message)
      persistActiveConversationMessage(message)
      void hydrateReplyMediaFromCache(message)
    })
    messages.value = [...mergedMessages.values()].sort((left, right) => {
      const timestampDifference = (Number(left.timestamp) || 0) - (Number(right.timestamp) || 0)
      return timestampDifference || left.id.localeCompare(right.id)
    })
    syncClaimedRedPacketIds()
    syncActiveConversationPreview()

    if (legacyMessageIds.size && activeConversation.value) {
      const cacheKey = getConversationCacheKey(
        currentChatUserId.value,
        dealerCode.value,
        activeConversation.value
      )
      void deleteCachedChatMessages(cacheKey, [...legacyMessageIds])
    }
  }

  /** 已登录会员优先读取服务端保留的七天历史；游客仅使用本地七天缓存。 */
  const loadServerHistoryPage = async (conversation: ConversationItem, page: number) => {
    if (isCurrentChatUserGuest.value || loadingServerHistory) return false

    const version = conversationVersion
    const conversationCacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    loadingServerHistory = true

    try {
      const response = await Api.chat.queryChatHistory(
        {
          customerId: conversation.id,
          page: { size: CHAT_HISTORY_PAGE_SIZE, current: page }
        },
        { showErrorToast: false }
      )
      if (response.code !== 'C2') return false
      if (
        version !== conversationVersion ||
        !activeConversation.value ||
        getConversationCacheKey(
          currentChatUserId.value,
          dealerCode.value,
          activeConversation.value
        ) !== conversationCacheKey
      ) {
        return false
      }

      const historyPage = (response.result ?? {}) as ChatHistoryPage
      const historyMessages = toArray<ChatHistoryRecord>(historyPage.records).flatMap(
        mapHistoryRecord
      )
      mergeHistoryMessages(historyMessages)

      const currentPage = Number(historyPage.current) || page
      const pageCount =
        Number(historyPage.pages) ||
        Math.ceil(
          (Number(historyPage.total) || 0) / (Number(historyPage.size) || CHAT_HISTORY_PAGE_SIZE)
        )
      serverHistoryHasMore = currentPage < pageCount
      serverHistoryNextPage = currentPage + 1
      hasMoreCachedMessages.value = serverHistoryHasMore || hasMoreCachedMessages.value
      return true
    } catch {
      return false
    } finally {
      if (version === conversationVersion) {
        loadingServerHistory = false
      }
    }
  }

  /** 收到红包消息后按协议发送已读回执，通知客服端消息已被客户端接收。 */
  const sendRedPacketReadReceipt = (messageId: string) => {
    const to = buildCustomerParticipant()
    if (!to) return false

    return send({
      type: 'readReceipt',
      messageId: createMessageId(),
      content: '',
      contentType: 'text',
      to,
      msgIds: [messageId]
    })
  }

  /** Socket 连通后将当前客服会话全部未读消息标记为已读，空数组表示当前会话全量已读。 */
  const sendConversationReadReceipt = () => {
    const customer = buildCustomerParticipant()
    if (!customer) return false

    const sent = send({
      type: 'readReceipt',
      messageId: `receipt-${createMessageId()}`,
      to: {
        userId: customer.userId,
        type: 'customer'
      },
      msgIds: []
    })

    if (sent && activeConversation.value) {
      activeConversation.value.unreadCount = 0
    }

    return sent
  }

  /** 处理连接配置、发送确认和客服消息推送。 */
  const handleSocketPayload = (payload: unknown) => {
    if (!payload || typeof payload !== 'object') return

    const record = payload as Record<string, unknown>
    if (record.type === 'ack' && typeof record.messageId === 'string') {
      const message = messages.value.find(item => item.id === record.messageId)
      if (message) {
        message.status = 'sent'
        message.read = true
        persistActiveConversationMessage(message)
      }
      return
    }

    if (record.type !== 'msg' || typeof record.messageId !== 'string') return

    const message = mapSocketMessage(record as unknown as ChatSocketMessage)
    upsertMessage(message)
    void hydrateReplyMediaFromCache(message)

    if (message.type === 'red-pack') {
      sendRedPacketReadReceipt(message.id)
    }

    // 图文自动回复可能在同一条响应中附带多张图片，按独立图片消息展示。
    if (message.type === 'auto-reply' && message.imageList?.length) {
      appendAutoReplyImages(message)
    }
  }

  /** 请求在线客服列表；在线客服优先，再按后端排序字段稳定展示。 */
  const loadConversations = async ({ silent = false }: { silent?: boolean } = {}) => {
    if (isLoadingConversations) return

    isLoadingConversations = true
    if (!silent) {
      loadingConversations.value = true
    }

    try {
      const response = await Api.chat.queryOnlineCustomer(
        {
          memberRowId: currentChatUserId.value,
          // 后端以 3 返回全部客服；会话列表不再以本地缓存补充客服项。
          onlineStatus: 3
        },
        { showErrorToast: false }
      )

      if (response.code !== 'C2') {
        throw new Error(response.message || 'Failed to load customer service list')
      }

      const customerConversations = toArray<OnlineChatCustomer>(response.result)
        .sort((left, right) => {
          const leftIsOnline = String(left.onlineStatus) === '0'
          const rightIsOnline = String(right.onlineStatus) === '0'

          if (leftIsOnline !== rightIsOnline) return leftIsOnline ? -1 : 1
          return (Number(left.sort) || 0) - (Number(right.sort) || 0)
        })
        .map(item => ({ ...item, id: String(item.id) }))
      conversations.value = await Promise.all(
        customerConversations.map(hydrateConversationHistoryPreview)
      )
    } catch (error) {
      if (!silent) {
        conversations.value = []
        globalShowToast({
          message: error instanceof Error ? error.message : 'Failed to load customer service list',
          type: 'fail'
        })
      }
    } finally {
      isLoadingConversations = false
      if (!silent) {
        loadingConversations.value = false
      }
    }
  }

  /** 请求自动回复分类，并转换为快捷问题入口。 */
  const loadQuickIssues = async () => {
    try {
      const response = await Api.chat.queryAutoReplyTypes({ showErrorToast: false })
      if (response.code !== 'C2') {
        throw new Error(response.message || 'Failed to load auto replies')
      }

      quickIssues.value = toArray<AutoReplyType>(response.result)
    } catch {
      quickIssues.value = []
    }
  }

  /** 请求选中自动回复分类下可发送的问题。 */
  const loadAutoReplies = async (issue: QuickIssue) => {
    const issueKey = String(issue.id)
    const requestId = ++autoReplyRequestId
    const cachedItems = autoReplyItemsByIssue.get(issueKey)

    // 已请求过的分类直接复用内存数据，避免弹层重复出现加载状态。
    if (cachedItems) {
      autoReplyItems.value = cachedItems
      loadingAutoReplies.value = false
      return
    }

    // 切换至未缓存分类时先清空上一个分类的数据，仅展示加载中状态。
    autoReplyItems.value = []
    loadingAutoReplies.value = true

    try {
      const response = await Api.chat.queryAutoReplies(
        { param: { questionType: issue.id } },
        { showErrorToast: false }
      )

      if (response.code !== 'C2') {
        throw new Error(response.message || 'Failed to load auto replies')
      }

      const items = toArray<AutoReplyItem>(response.result)
      autoReplyItemsByIssue.set(issueKey, items)

      // 用户切换分类后，忽略上一次请求的迟到响应。
      if (requestId === autoReplyRequestId) {
        autoReplyItems.value = items
      }
    } catch (error) {
      if (requestId === autoReplyRequestId) {
        autoReplyItems.value = []
        globalShowToast({
          message: error instanceof Error ? error.message : 'Failed to load auto replies',
          type: 'fail'
        })
      }
    } finally {
      if (requestId === autoReplyRequestId) {
        loadingAutoReplies.value = false
      }
    }
  }

  /**
   * 仅为空会话读取客服欢迎语并写入消息列表。
   * 已有本地历史的会话不应在刷新浏览器后再次插入欢迎语。
   */
  const loadWelcomeReminder = async (conversation: ConversationItem) => {
    if (messages.value.length > 0) return

    const conversationKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    if (requestedWelcomeReminderConversationKeys.has(conversationKey)) return
    requestedWelcomeReminderConversationKeys.add(conversationKey)

    try {
      const config = await requestWelcomeReminderConfig()
      const qaConfig = parseChatQaConfig(config?.qaConfig)
      const reminderText = String(qaConfig?.reminderText ?? '').trim()

      if (
        qaConfig?.isEnabled !== true ||
        !reminderText ||
        activeConversation.value?.id !== conversation.id ||
        messages.value.length > 0 ||
        messages.value.some(message => message.contentType === 'welcome-reminder')
      ) {
        return
      }

      const timestamp = Date.now()
      upsertMessage({
        id: `welcome-reminder:${conversation.id}:${timestamp}`,
        direction: 'incoming',
        type: 'text',
        text: reminderText,
        time: formatChatMessageTime(timestamp),
        period: getChatTimePeriod(timestamp),
        timestamp,
        contentType: 'welcome-reminder',
        authorId: conversation.id,
        authorName: decodeChatDisplayName(conversation.nickName),
        authorAvatar: resolveChatMediaUrl(conversation.avatar)
      })
    } catch {
      // 欢迎语请求失败不影响聊天连接与正常消息发送。
    }
  }

  /** 建立选中客服的连接前读取对应 IndexedDB 消息缓存。 */
  const selectConversation = async (conversation: ConversationItem) => {
    disconnect()
    conversationVersion += 1
    serverHistoryHasMore = false
    serverHistoryNextPage = 1
    loadingServerHistory = false
    activeConversation.value = conversation
    pendingRedPacketMessageId.value = undefined
    redPacketClaimingMessageIds.value = []
    closeRedPacketSuccess()
    messages.value = []
    hasMoreCachedMessages.value = false
    const conversationCacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    const cachedPage = await loadCachedChatMessages(conversationCacheKey, {
      limit: CHAT_CACHE_PAGE_SIZE
    })
    if (
      !activeConversation.value ||
      getConversationCacheKey(
        currentChatUserId.value,
        dealerCode.value,
        activeConversation.value
      ) !== conversationCacheKey
    ) {
      return
    }

    messages.value = hydrateCachedMessages(cachedPage.messages, conversation)
    messages.value.forEach(message => void hydrateReplyMediaFromCache(message))
    hasMoreCachedMessages.value = cachedPage.hasMore
    syncClaimedRedPacketIds()
    void loadWelcomeReminder(conversation)
    // 本地缓存优先用于秒开；随后补齐服务端最近七天的分页历史。
    void loadServerHistoryPage(conversation, 1)

    const socketUrl = buildSocketUrl()
    if (!socketUrl) {
      globalShowToast({
        message: i18n.global.t('chatPublic.customerServiceUnavailable'),
        type: 'fail'
      })
      return
    }

    connect({
      url: socketUrl,
      onMessage: handleSocketPayload,
      onConnected: sendConversationReadReceipt
    })
  }

  /** 读取当前已加载消息之前的一页本地历史，并追加至消息列表顶部。 */
  const loadOlderMessages = async () => {
    if (!activeConversation.value || loadingOlderMessages.value) {
      return
    }

    if (serverHistoryHasMore) {
      const conversation = activeConversation.value
      loadingOlderMessages.value = true
      try {
        await loadServerHistoryPage(conversation, serverHistoryNextPage)
      } finally {
        loadingOlderMessages.value = false
      }
      return
    }

    if (!hasMoreCachedMessages.value) return

    const oldestMessage = messages.value[0]
    if (!oldestMessage?.id) {
      hasMoreCachedMessages.value = false
      return
    }

    const conversation = activeConversation.value
    const conversationCacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    loadingOlderMessages.value = true

    try {
      const cachedPage = await loadCachedChatMessages(conversationCacheKey, {
        before: {
          timestamp: Number(oldestMessage.timestamp) || 0,
          messageId: oldestMessage.id
        },
        limit: CHAT_CACHE_PAGE_SIZE
      })
      if (
        !activeConversation.value ||
        getConversationCacheKey(
          currentChatUserId.value,
          dealerCode.value,
          activeConversation.value
        ) !== conversationCacheKey
      ) {
        return
      }

      const currentMessageIds = new Set(messages.value.map(message => message.id))
      const olderMessages = hydrateCachedMessages(cachedPage.messages, conversation).filter(
        message => !currentMessageIds.has(message.id)
      )
      messages.value = [...olderMessages, ...messages.value]
      olderMessages.forEach(message => void hydrateReplyMediaFromCache(message))
      hasMoreCachedMessages.value = serverHistoryHasMore || cachedPage.hasMore
    } finally {
      loadingOlderMessages.value = false
    }
  }

  /** 补齐旧缓存缺失的作者字段，保证搜索定位后的引用回复仍可正常展示。 */
  const hydrateCachedMessages = (cachedMessages: ChatMessage[], conversation: ConversationItem) => {
    const member = buildMemberParticipant()

    return cachedMessages.map((message): ChatMessage => {
      // 旧缓存里的自动答复及其拆分附件也要按客服身份展示。
      if (
        message.direction === 'outgoing' &&
        (message.contentType === 'autoReplyResp' ||
          (message.type === 'image' && /:image:\d+$/.test(message.id)))
      ) {
        return {
          ...message,
          direction: 'incoming',
          status: undefined,
          authorId: conversation.id,
          authorName: decodeChatDisplayName(conversation.nickName),
          authorAvatar: resolveChatMediaUrl(conversation.avatar)
        }
      }
      return {
        ...message,
        authorId:
          message.authorId || (message.direction === 'outgoing' ? member.userId : conversation.id),
        authorName:
          decodeChatDisplayName(message.authorName) ||
          (message.direction === 'outgoing'
            ? decodeChatDisplayName(member.nickName)
            : decodeChatDisplayName(conversation.nickName)),
        authorAvatar:
          message.authorAvatar ||
          (message.direction === 'outgoing'
            ? member.avatar
            : resolveChatMediaUrl(conversation.avatar))
      }
    })
  }

  /** 搜索当前客服会话全部 IndexedDB 历史中的文本、自动回复和引用内容。 */
  const searchCurrentConversationMessages = async (keyword: string) => {
    const conversation = activeConversation.value
    const normalizedKeyword = keyword.trim().toLowerCase()
    if (!conversation || !normalizedKeyword) return []

    const cacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    const cachedMessages = await loadAllCachedChatMessages(cacheKey)

    return hydrateCachedMessages(cachedMessages, conversation).filter(message => {
      const searchableContent = [
        getChatPlainText(message.text),
        getChatPlainText(message.socketContent),
        message.reply?.preview
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchableContent.includes(normalizedKeyword)
    })
  }

  /** 根据消息 ID 补齐当前会话本地缓存，并让界面可以滚动定位到搜索结果。 */
  const locateCurrentConversationMessage = async (messageId: string) => {
    const conversation = activeConversation.value
    if (!conversation || !messageId) return false

    const cacheKey = getConversationCacheKey(
      currentChatUserId.value,
      dealerCode.value,
      conversation
    )
    const targetMessage = await loadCachedChatMessageById(cacheKey, messageId)
    if (!targetMessage) return false

    if (!messages.value.some(message => message.id === messageId)) {
      const cachedMessages = await loadAllCachedChatMessages(cacheKey)
      if (
        !activeConversation.value ||
        getConversationCacheKey(
          currentChatUserId.value,
          dealerCode.value,
          activeConversation.value
        ) !== cacheKey
      ) {
        return false
      }

      messages.value = hydrateCachedMessages(cachedMessages, conversation)
      messages.value.forEach(message => void hydrateReplyMediaFromCache(message))
      hasMoreCachedMessages.value = false
      syncClaimedRedPacketIds()
    }

    return true
  }

  /** 退出当前客服会话并重置当前会话的临时数据。 */
  const leaveConversation = () => {
    autoReplyRequestId += 1
    conversationVersion += 1
    serverHistoryHasMore = false
    serverHistoryNextPage = 1
    loadingServerHistory = false
    // 断开连接前提交当前会话的全量已读回执，避免客服端保留旧未读数。
    sendConversationReadReceipt()
    disconnect()
    activeConversation.value = null
    pendingRedPacketMessageId.value = undefined
    closeRedPacketSuccess()
    messages.value = []
    hasMoreCachedMessages.value = false
    loadingOlderMessages.value = false
    redPacketClaimingMessageIds.value = []
    claimedRedPacketIds.value = []
    autoReplyItems.value = []
    loadingAutoReplies.value = false
  }

  /** 构建并发送文本或自动回复请求，同时先插入 sending 状态消息。 */
  const sendMessage = (
    content: string,
    contentType: ChatSocketMessage['contentType'] = 'text',
    imageList?: ChatImageItem[],
    replyTarget?: ChatReplyTarget | null,
    localDirection: MessageDirection = 'outgoing',
    localType?: MessageType,
    autoReplyType?: string
  ) => {
    const mine = buildMemberParticipant()
    const to = buildCustomerParticipant()
    const normalizedContent = content.trim()
    if (!to || (!normalizedContent && !imageList?.length)) return false

    const messageId = createMessageId()
    const timestamp = Date.now()
    const replyInfo = buildReplyInfo(replyTarget)
    const payload: ChatSocketMessage = {
      type: 'msg',
      messageId,
      content: normalizedContent,
      contentType,
      mine,
      to,
      imageList,
      replyInfo
    }
    const message: ChatMessage = {
      id: messageId,
      direction: localDirection,
      type:
        localType ??
        (contentType === 'image'
          ? 'image'
          : contentType === 'video'
            ? 'video'
            : replyTarget
              ? 'reply'
              : contentType === 'text'
                ? 'text'
                : 'auto-reply'),
      text: getChatPlainText(normalizedContent),
      image: imageList?.[0]?.imgUrl,
      video: contentType === 'video' ? resolveChatMediaUrl(normalizedContent) : undefined,
      imageList,
      time: formatChatMessageTime(timestamp),
      period: getChatTimePeriod(timestamp),
      timestamp,
      read: localDirection === 'incoming',
      status: localDirection === 'outgoing' ? 'sending' : undefined,
      contentType,
      socketContent: normalizedContent,
      autoReplyType,
      authorId: localDirection === 'outgoing' ? mine.userId : to.userId,
      authorName: decodeChatDisplayName(
        localDirection === 'outgoing' ? mine.nickName : to.nickName
      ),
      authorAvatar: localDirection === 'outgoing' ? mine.avatar : to.avatar,
      reply: replyTarget || undefined
    }

    upsertMessage(message)

    if (send(payload)) return true

    if (localDirection === 'outgoing') {
      message.status = 'failed'
    }
    persistActiveConversationMessage(message)
    globalShowToast({
      message: i18n.global.t('chatPublic.customerServiceReconnecting'),
      type: 'fail'
    })
    return false
  }

  /** 发送用户手动输入的普通文本或引用回复消息。 */
  const sendTextMessage = (text: string, replyTarget?: ChatReplyTarget | null) =>
    sendMessage(text, 'text', undefined, replyTarget)

  /** 重新发送连接失败的会员消息，保留原始消息 ID、图片和引用信息。 */
  const retryMessage = (message: ChatMessage) => {
    if (message.direction !== 'outgoing' || message.status !== 'failed') return false

    const mine = buildMemberParticipant()
    const to = buildCustomerParticipant()
    if (!to) return false

    const payload: ChatSocketMessage = {
      type: 'msg',
      messageId: message.id,
      content: message.socketContent ?? message.text ?? '',
      contentType: message.contentType || (message.type === 'image' ? 'image' : 'text'),
      mine,
      to,
      imageList: message.imageList,
      replyInfo: buildReplyInfo(message.reply)
    }

    message.status = 'sending'
    message.read = false
    persistActiveConversationMessage(message)

    if (send(payload)) return true

    message.status = 'failed'
    persistActiveConversationMessage(message)
    globalShowToast({
      message: i18n.global.t('chatPublic.customerServiceReconnecting'),
      type: 'fail'
    })
    return false
  }

  // 仅记录消息 ID，弹窗打开期间收到已领取状态时，以当前会话的最新消息为准。
  const pendingRedPacket = computed(() => {
    const id = pendingRedPacketMessageId.value
    if (!id) return
    const message = messages.value.find(item => item.id === id)
    if (message?.redPacket?.status !== 0) return
    if (claimedRedPacketIds.value.includes(String(message.redPacket.id))) return
    return message
  })

  const confirmRedPacketClaim = () => {
    if (userStore.isTrialAccount) return
    const message = pendingRedPacket.value
    pendingRedPacketMessageId.value = undefined
    if (message) void claimRedPacket(message)
  }

  /** 领取待领取红包；成功后保留原消息并追加已领取记录与系统提示。 */
  const claimRedPacket = async (message: ChatMessage) => {
    const redPacket = message.redPacket
    const conversation = activeConversation.value
    if (userStore.isTrialAccount || !conversation || !redPacket || redPacket.status !== 0)
      return false

    const packetId = String(redPacket.id)
    if (
      claimedRedPacketIds.value.includes(packetId) ||
      redPacketClaimingMessageIds.value.includes(message.id)
    ) {
      return false
    }

    const version = conversationVersion
    const userId = currentChatUserId.value
    const dealer = dealerCode.value
    const isSameAccount = () => userId === currentChatUserId.value && dealer === dealerCode.value
    const isCurrentClaim = () => version === conversationVersion && isSameAccount()
    redPacketClaimingMessageIds.value = [...redPacketClaimingMessageIds.value, message.id]

    try {
      const response = await Api.chat.receiveRedPackage(
        { id: redPacket.id },
        { showErrorToast: false }
      )
      if (response.code !== 'C2') {
        throw new Error(response.message || i18n.global.t('chatPublic.redPacketClaimFailed'))
      }

      // 同一会员切换客服后仍需刷新余额，消息和提示只属于发起领取的会话。
      if (!isSameAccount()) return false
      await userStore.refreshBalance({ force: true })
      if (!isCurrentClaim()) return false
      const timestamp = Date.now()
      const mine = buildMemberParticipant()
      const serviceName = conversation.nickName || ''
      // 领取成功后追加会员侧已领取红包，原客服侧待领取记录不替换。
      upsertMessage({
        id: 'red-pack-claimed:' + message.id,
        direction: 'outgoing',
        type: 'red-pack',
        text: '',
        time: formatChatMessageTime(timestamp),
        period: getChatTimePeriod(timestamp),
        timestamp,
        read: true,
        status: 'sent',
        contentType: 'redPack',
        authorId: mine.userId,
        authorName: mine.nickName,
        authorAvatar: mine.avatar,
        redPacket: { ...redPacket, status: 1 }
      })

      // 领取完成后追加系统记录，便于会员在会话历史中确认领取来源。
      upsertMessage({
        id: 'red-pack-system:' + message.id,
        direction: 'incoming',
        type: 'system',
        text: '',
        time: formatChatMessageTime(timestamp),
        period: getChatTimePeriod(timestamp),
        timestamp,
        contentType: 'redPackClaimed',
        system: { type: 'red-packet-claimed', serviceName }
      })

      redPacketSuccessAmount.value = redPacket.amount
      redPacketSuccessCurrency.value = redPacket.currency
      return true
    } catch (error) {
      if (!isCurrentClaim()) return false
      globalShowToast({
        message:
          error instanceof Error ? error.message : i18n.global.t('chatPublic.redPacketClaimFailed'),
        type: 'fail'
      })
      return false
    } finally {
      if (version === conversationVersion) {
        redPacketClaimingMessageIds.value = redPacketClaimingMessageIds.value.filter(
          messageId => messageId !== message.id
        )
      }
    }
  }

  /** 查看会员右侧已领取红包的奖励结果，不再次发起领取请求。 */
  const viewClaimedRedPacket = (message: ChatMessage) => {
    const redPacket = message.redPacket
    if (
      message.direction !== 'outgoing' ||
      !redPacket ||
      redPacket.status !== 1 ||
      redPacket.amount === ''
    ) {
      return false
    }

    redPacketSuccessAmount.value = redPacket.amount
    redPacketSuccessCurrency.value = redPacket.currency
    return true
  }

  /** 关闭领取成功弹窗，保留已写入本地会话缓存的领取记录。 */
  const closeRedPacketSuccess = () => {
    redPacketSuccessAmount.value = null
    redPacketSuccessCurrency.value = ''
  }

  /**
   * 保留原 autoReplyReq / autoReplyResp Socket 协议，同时立即在本地插入用户问题与客服答复。
   * 图文回复的图片继续拆成普通图片消息，保证与后端推送时的展示一致。
   */
  const sendAutoReplyMessage = (item: AutoReplyItem) => {
    const question = String(item.questionTitle ?? '').trim()
    const answer = String(item.content ?? '').trim()
    const images = getAutoReplyImages(item)
    const videoUrl = getAutoReplyVideoUrl(item)
    if (!question || (!answer && !images.length && !videoUrl)) return false

    const requestSent = sendMessage(`<div>【系统自动回复】</div>${question}`, 'autoReplyReq')
    if (!requestSent) return false

    // Socket 载荷沿用既有系统前缀；本地气泡只展示接口给出的 questionTitle。
    const requestMessage = messages.value[messages.value.length - 1]
    if (requestMessage?.contentType === 'autoReplyReq') {
      requestMessage.text = question
      persistActiveConversationMessage(requestMessage)
    }

    const responseSent = sendMessage(
      `<div id="h5SysMsg" style="display:none">${question}</div><div>${answer}</div>`,
      'autoReplyResp',
      images,
      undefined,
      'incoming',
      'auto-reply',
      getAutoReplyType(item)
    )
    if (!responseSent) return false

    const responseMessage = messages.value[messages.value.length - 1]
    if (responseMessage?.contentType === 'autoReplyResp') {
      appendAutoReplyImages(responseMessage)

      if (isAutoReplyVideo(item) && videoUrl) {
        upsertMessage({
          id: `${responseMessage.id}:video:0`,
          direction: 'incoming',
          type: 'video',
          video: resolveChatMediaUrl(videoUrl),
          text: '',
          time: responseMessage.time,
          period: responseMessage.period,
          timestamp: responseMessage.timestamp,
          read: true,
          contentType: 'video',
          authorId: responseMessage.authorId,
          authorName: responseMessage.authorName,
          authorAvatar: responseMessage.authorAvatar
        })
      }
    }

    return true
  }

  /** 上传用户选中的图片，成功后将上传地址作为 image Socket 消息发送。 */
  const sendImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      globalShowToast({ message: i18n.global.t('chatPublic.onlyImageFiles'), type: 'fail' })
      return false
    }
    if (file.size > CHAT_MAX_IMAGE_BYTES) {
      globalShowToast({ message: i18n.global.t('chatPublic.imageFileTooLarge'), type: 'fail' })
      return false
    }

    uploadingImage.value = true
    try {
      const [{ width, height }, uploadFile] = await Promise.all([
        getImageDimensions(file),
        // GIF 必须保留动画帧，因此不经过 Canvas 转码；其他图片压缩到聊天模块 10MB 上限内。
        isGifFile(file)
          ? Promise.resolve(file)
          : prepareUploadImage(file, { maxBytes: CHAT_MAX_IMAGE_BYTES })
      ])
      const extension =
        uploadFile.type === 'image/jpeg' ? 'jpg' : file.name.split('.').pop() || 'png'
      const fileName = `chat-${Date.now()}.${extension}`
      const response = await Api.picture.upload({ file: uploadFile, fileName })

      if (response.code !== 'C2') {
        throw new Error(response.message || i18n.global.t('chatPublic.imageUploadFailed'))
      }

      const imagePath = resolveUploadedImagePath(response.result)
      if (!imagePath) {
        throw new Error(response.message || i18n.global.t('chatPublic.imageUploadFailed'))
      }

      const image: ChatImageItem = {
        imgUrl: resolveChatMediaUrl(imagePath),
        fileName,
        fileFormat: extension,
        imgSize: String(uploadFile.size),
        imageWidth: width,
        imageHeight: height
      }

      return sendMessage('', 'image', [image])
    } catch (error) {
      globalShowToast({
        message:
          error instanceof Error ? error.message : i18n.global.t('chatPublic.imageUploadFailed'),
        type: 'fail'
      })
      return false
    } finally {
      uploadingImage.value = false
    }
  }

  /** 上传用户选择的视频文件，并以视频地址发送对应的 Socket 消息。 */
  const sendVideoFile = async (file: File) => {
    if (!isVideoFile(file)) {
      globalShowToast({ message: i18n.global.t('chatPublic.onlyVideoFiles'), type: 'fail' })
      return false
    }
    if (file.size > CHAT_MAX_VIDEO_BYTES) {
      globalShowToast({ message: i18n.global.t('chatPublic.videoFileTooLarge'), type: 'fail' })
      return false
    }

    uploadingImage.value = true
    try {
      const extension = file.name.split('.').pop() || 'mp4'
      const fileName = `chat-${Date.now()}.${extension}`
      const response = await Api.picture.upload({ file, fileName })

      if (response.code !== 'C2') {
        throw new Error(response.message || i18n.global.t('chatPublic.videoUploadFailed'))
      }

      const videoPath = resolveUploadedImagePath(response.result)
      if (!videoPath) {
        throw new Error(response.message || i18n.global.t('chatPublic.videoUploadFailed'))
      }

      return sendMessage(resolveChatMediaUrl(videoPath), 'video')
    } catch (error) {
      globalShowToast({
        message:
          error instanceof Error ? error.message : i18n.global.t('chatPublic.videoUploadFailed'),
        type: 'fail'
      })
      return false
    } finally {
      uploadingImage.value = false
    }
  }

  /** 根据本地文件类型分发图片或视频上传流程。 */
  const sendMediaFile = (file: File) => {
    if (file.type.startsWith('image/')) return sendImageFile(file)
    if (isVideoFile(file)) return sendVideoFile(file)

    globalShowToast({ message: i18n.global.t('chatPublic.onlyImageVideoFiles'), type: 'fail' })
    return Promise.resolve(false)
  }

  /** 并行刷新客服列表与自动回复分类，供客服页面首次进入使用。 */
  const initialize = async () => {
    await Promise.all([loadConversations(), loadQuickIssues(), pruneCachedChatMessages()])
  }

  onBeforeUnmount(() => {
    conversationVersion += 1
    // 路由直接离开会话时不会经过返回按钮，仍需在断开前提交一次已读回执。
    sendConversationReadReceipt()
    disconnect()
  })

  return {
    conversations,
    messages,
    quickIssues,
    autoReplyItems,
    activeConversation,
    loadingConversations,
    loadingAutoReplies,
    uploadingImage,
    redPacketClaimingMessageIds,
    claimedRedPacketIds,
    redPacketSuccessAmount,
    redPacketSuccessCurrency,
    hasMoreCachedMessages,
    loadingOlderMessages,
    connectionState,
    errorMessage,
    initialize,
    loadConversations,
    selectConversation,
    leaveConversation,
    loadOlderMessages,
    searchCurrentConversationMessages,
    locateCurrentConversationMessage,
    loadAutoReplies,
    sendTextMessage,
    retryMessage,
    pendingRedPacketMessageId,
    pendingRedPacket,
    confirmRedPacketClaim,
    viewClaimedRedPacket,
    closeRedPacketSuccess,
    sendAutoReplyMessage,
    sendImageFile,
    sendMediaFile
  }
}
