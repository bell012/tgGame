import { ref } from 'vue'

const CONVERTIBLE_IMAGE_PATTERN = /\.(png|jpe?g)(\?.*)?(#.*)?$/i
const REMOTE_URL_PATTERN = /^https?:\/\//i
const ABSOLUTE_IMAGE_URL_PATTERN = /^(data:|blob:|https?:\/\/)/i
const SITE_CONFIG_STORAGE_KEY = 'config'

const getImageMimeType = (value: string) => {
  return /\.png(?:\?.*)?(?:#.*)?$/i.test(value) ? 'image/png' : 'image/jpeg'
}

const readSiteConfigValue = <T = unknown>(key: string): T | undefined => {
  if (typeof window === 'undefined') {
    return undefined
  }

  const storedValue = window.localStorage.getItem(SITE_CONFIG_STORAGE_KEY)
  if (!storedValue) {
    return undefined
  }

  try {
    const parsedValue = JSON.parse(storedValue) as Record<string, unknown>
    return parsedValue?.[key] as T | undefined
  } catch (error) {
    console.error(error)
    return undefined
  }
}

// 图片前缀取接口
export const getGameImageBaseUrl = () => {
  // ossDomain 由 config中的baseSiteConfig下的ossDomain字段 存储从 sy/dlicgh接口 中获取并缓存，因此图片的前缀不会读取环境变量（env）。
  const baseSiteConfig = readSiteConfigValue<Record<string, unknown>>('baseSiteConfig')
  const ossDomain = String(baseSiteConfig?.ossDomain ?? readSiteConfigValue('ossDomain') ?? '')
    .trim()
    .replace(/\/+$/, '')

  return ossDomain
}

export const resolveGameImageUrl = (value: unknown) => {
  const imagePath = String(value ?? '').trim()

  if (!imagePath) {
    return ''
  }

  if (ABSOLUTE_IMAGE_URL_PATTERN.test(imagePath)) {
    return imagePath
  }

  const baseUrl = getGameImageBaseUrl()
  if (!baseUrl) {
    return imagePath
  }

  return `${baseUrl}/${imagePath.replace(/^\/+/, '')}`
}

const gameImageBaseUrl = ref(getGameImageBaseUrl())

/** 站点配置写入后同步图片域名；配置被清空时保留原来的域名，已显示的图片不受影响 */
export const syncGameImageBaseUrl = () => {
  const baseUrl = getGameImageBaseUrl()
  if (baseUrl) {
    gameImageBaseUrl.value = baseUrl
  }
}

/** 与 resolveGameImageUrl 的区别：用在 computed 或模板里会随图片域名更新；域名未到时相对地址返回空串 */
export const resolveReactiveGameImageUrl = (value: unknown) => {
  const imagePath = String(value ?? '').trim()

  if (!imagePath || ABSOLUTE_IMAGE_URL_PATTERN.test(imagePath)) {
    return imagePath
  }

  return gameImageBaseUrl.value ? `${gameImageBaseUrl.value}/${imagePath.replace(/^\/+/, '')}` : ''
}

/** CDN / 外链不保证存在同名 .webp，禁止靠改扩展名猜测 */
const isRemoteImageWithoutWebpTwin = (source: string) => {
  if (REMOTE_URL_PATTERN.test(source)) {
    return true
  }

  const gameImageBaseUrl = getGameImageBaseUrl()
  return Boolean(gameImageBaseUrl && source.startsWith(gameImageBaseUrl))
}

export const canGenerateWebpVariant = (value: string) => {
  const source = String(value ?? '').trim()
  if (!source || isRemoteImageWithoutWebpTwin(source)) {
    return false
  }

  return CONVERTIBLE_IMAGE_PATTERN.test(source)
}

export const resolveWebpUrl = (value: string) => {
  const source = String(value ?? '')

  if (
    !import.meta.env.PROD ||
    !import.meta.env.TG_WEBP_ENABLED ||
    !canGenerateWebpVariant(source)
  ) {
    return ''
  }

  if (!import.meta.env.TG_JPEG_WEBP_ENABLED && getImageMimeType(source) === 'image/jpeg') {
    return ''
  }

  return source.replace(CONVERTIBLE_IMAGE_PATTERN, '.webp$2$3')
}

export const resolveImageUrl = (value: string) => {
  return String(value ?? '')
}

export const resolveBackgroundImage = (value: string) => {
  const source = resolveImageUrl(value)

  if (!source) {
    return ''
  }

  const webpSource = resolveWebpUrl(source)

  if (!webpSource) {
    return `url("${source}")`
  }

  return `image-set(url("${webpSource}") type("image/webp"), url("${source}") type("${getImageMimeType(source)}"))`
}
