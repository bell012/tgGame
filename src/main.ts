import { loadWebConfig } from '@/utils/webConfig'
import { initAdAttribution } from '@/utils/adAttribution'
import { initInstallAttribution } from '@/utils/installAttribution'

initAdAttribution()
initInstallAttribution()

async function startApp() {
  try {
    await loadWebConfig()
    await import('./bootstrap')
  } catch (error) {
    console.error('Application startup failed:', error)
    document.getElementById('pwa-splash-screen')?.remove()
    const app = document.getElementById('app')
    if (app) app.textContent = 'Unable to start the application. Please try again later.'
  }
}

void startApp()
