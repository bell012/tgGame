import vue from '@vitejs/plugin-vue'
import imagemin from 'imagemin'
import imageminWebp from 'imagemin-webp'
import { readFileSync } from 'node:fs'
import { resolve } from 'path'
import { createLogger, defineConfig, type Plugin, type ProxyOptions } from 'vite'
import viteImagemin from 'vite-plugin-imagemin'
import { VitePWA } from 'vite-plugin-pwa'
import svgLoader from 'vite-svg-loader'

const themedSvgColorPattern = /^(?:white|#fff(?:fff)?|#b3bec1)$/i
const convertibleImagePattern = /\.(png|jpe?g)$/i

const createSvgInstanceIdPlugin = (): Plugin => ({
  name: 'tg-game:svg-instance-id',
  enforce: 'pre',
  transform(code, id) {
    if (!/\.svg(?:\?(?:component|skipsvgo))?$/.test(id)) return

    // vite-svg-loader 会生成 Vue 节点属性或整段静态 SVG，两种形式都要处理。
    const ids = new Set<string>()
    const prefix = '" + svgPrefix + "'
    const withIds = code.replace(/(\sid: "|\sid=\\")([^"\\]+)/g, (_, attr, value) => {
      ids.add(value)
      return attr + prefix + value
    })
    if (!ids.size) return

    // 只替换当前 SVG 定义的引用，保留颜色值、外部链接和原有的缺失引用。
    const scoped = withIds.replace(
      /(url\(\s*(?:\\"|')?#|\s(?:href|"xlink:href"): "#|\s(?:xlink:)?href=\\"#)([^)"'\\\s]+)/gi,
      (match, attr, value) => (ids.has(value) ? attr + prefix + value : match)
    )

    // 根节点属性可能被 Vue 提升为常量，和 render 一起放进 setup，每个实例只生成一次前缀。
    const start = scoped.search(/^(?:const |export function render)/m)
    const end = scoped.lastIndexOf('\nexport default ')
    if (start < 0 || end < start) this.error('无法识别 vite-svg-loader 的组件输出')
    const body = scoped
      .slice(start, end)
      .replace(/^export function render/m, 'return function render')
    return `${scoped.slice(0, start)}
      import { useId } from 'vue'
      export default {
        setup() {
          const svgPrefix = 'svg-' + useId() + '-'
          ${body}
        }
      }`
  }
})

const convertToWebp = (source: Buffer) =>
  imagemin.buffer(source, { plugins: [imageminWebp({ quality: 80 })] })

const supportsJpegToWebp = async () => {
  const sample = readFileSync(
    resolve(__dirname, 'src/static/img/chat/public/chat-image-sample.jpg')
  )

  try {
    await convertToWebp(sample)
    return true
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('JPEG support not compiled')) {
      throw error
    }

    createLogger().warn('[tg-game:webp-assets] cwebp 不支持 JPEG，保留 JPG/JPEG 原图。')
    return false
  }
}

const createWebpAssetsPlugin = (imagePattern: RegExp): Plugin => ({
  name: 'tg-game:webp-assets',
  apply: 'build',
  enforce: 'post',
  async generateBundle(_, bundle) {
    const assetEntries = Object.entries(bundle).filter(([, output]) => {
      return output.type === 'asset' && imagePattern.test(output.fileName)
    })

    await Promise.all(
      assetEntries.map(async ([, output]) => {
        if (output.type !== 'asset') {
          return
        }

        const sourceBuffer =
          typeof output.source === 'string'
            ? Buffer.from(output.source)
            : Buffer.from(output.source)
        const webpSource = await convertToWebp(sourceBuffer)

        this.emitFile({
          type: 'asset',
          fileName: output.fileName.replace(convertibleImagePattern, '.webp'),
          source: webpSource
        })
      })
    )
  }
})

const createPwaAssetsPlugin = (): Plugin => ({
  name: 'tg-game:pwa-assets',
  apply: 'build',
  generateBundle() {
    const assetPaths = [
      { source: 'src/static/img/180.png', output: 'pwa-icons/180.png' },
      { source: 'src/static/img/192.png', output: 'pwa-icons/192.png' },
      { source: 'src/static/img/512.png', output: 'pwa-icons/512.png' },
      { source: 'src/static/img/1125.png', output: 'pwa-icons/1125.png' }
    ]

    assetPaths.forEach(({ source, output }) => {
      this.emitFile({
        type: 'asset',
        fileName: output,
        source: readFileSync(resolve(process.cwd(), source))
      })
    })
  }
})

// https://vitejs.dev/config/
export default defineConfig(async ({ command }) => {
  // arm64 沿用现有的原生图片编码器跳过策略。
  const webpEnabled = command === 'build' && process.arch !== 'arm64'
  const jpegWebpEnabled = webpEnabled && (await supportsJpegToWebp())
  const apiProxy: ProxyOptions = {
    target: 'https://web.txtvv9.top/v1',
    changeOrigin: true,
    // Hash 游戏的两条 WebSocket 连接在开发环境同样通过 /api 转发。
    ws: true,
    rewrite: path => path.replace(/^\/api/, '')
  }
  return {
    define: {
      'import.meta.env.TG_WEBP_ENABLED': JSON.stringify(webpEnabled),
      'import.meta.env.TG_JPEG_WEBP_ENABLED': JSON.stringify(jpegWebpEnabled)
    },
    plugins: [
      vue(),
      svgLoader({
        svgoConfig: {
          plugins: [
            {
              name: 'preset-default',
              params: {
                overrides: {
                  removeViewBox: false,
                  cleanupIds: false // 保留 ID，避免冲突
                }
              }
            },
            {
              name: 'convertColors',
              params: {
                currentColor: themedSvgColorPattern
              }
            },
            {
              name: 'addClassesToSVGElement',
              params: {
                className: 'svg-icon'
              }
            },
            {
              name: 'prefixIds' // 为每个 SVG 的 ID 添加唯一前缀
            }
          ]
        }
      }),
      createSvgInstanceIdPlugin(),
      createPwaAssetsPlugin(),
      ...(process.arch === 'arm64'
        ? []
        : [
            createWebpAssetsPlugin(jpegWebpEnabled ? convertibleImagePattern : /\.png$/i),
            viteImagemin({
              filter: /\.(png|jpe?g)$/i,
              mozjpeg: {
                quality: 80
              },

              pngquant: {
                // png 压缩
                quality: [0.7, 0.85],
                speed: 4
              },

              optipng: false,
              svgo: false,
              gifsicle: false,
              jpegTran: false
            })
          ]),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['mask-icon.svg'],
        manifest: {
          id: '/',
          name: 'TG Game',
          short_name: 'TGGame',
          theme_color: '#323738',
          background_color: '#323738',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: undefined,
          icons: [
            {
              src: '/pwa-icons/180.png',
              sizes: '180x180',
              type: 'image/png'
            },
            {
              src: '/pwa-icons/192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: '/pwa-icons/512.png',
              sizes: '512x512',
              type: 'image/png'
            }
          ]
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          // 不缓存 index.html，确保每次都能获取最新版本
          globPatterns: ['**/*.{js,css,ico,png,webp,svg,json,woff2}'],
          // 排除页面和运行时站点配置，避免预缓存旧配置。
          globIgnores: ['**/index.html', '**/webConfig.json'],
          // 导航请求使用网络优先策略
          navigateFallback: null,
          runtimeCaching: [
            {
              // index.html 使用网络优先策略，确保总是获取最新版本
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'pages-cache',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 5,
                  maxAgeSeconds: 60 * 60 * 24 // 24 小时
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /\/api\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 5
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        },
        devOptions: {
          enabled: true,
          type: 'module'
        }
      })
    ],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
      }
    },
    server: {
      host: '0.0.0.0',
      port: 4000,
      open: true,
      cors: true,
      proxy: {
        '/api': apiProxy
      }
    }
  }
})
