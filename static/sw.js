
importScripts('/dy/config.js?v=5')
importScripts('/dy/worker.js?v=5')
importScripts('/m/bundle.js?v=5')
importScripts('/m/config.js?v=5')
importScripts(__uv$config.sw || '/m/sw.js?v=5')

const uv = new UVServiceWorker()
const dynamic = new Dynamic()

const ORIGIN = self.location.origin
const UV_PREFIX = '/a/'
const CACHE_NAME = 'mahdi-proxy-v5'

self.dynamic = dynamic

// Service worker lifecycle
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()

      const keys = await caches.keys()

      await Promise.all(
        keys
          .filter(key => key.startsWith('mahdi-proxy-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    })()
  )
})

// Request classification
function isSameOrigin(url) {
  return url.origin === ORIGIN
}

function isUltravioletRequest(url) {
  return isSameOrigin(url) && url.pathname.startsWith(UV_PREFIX)
}

function isDynamicRequest(event) {
  return event.request.method === 'GET' &&
    event.request.destination !== 'document'
}

// Fetch handling
self.addEventListener('fetch', event => {
  const request = event.request

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return
  }

  event.respondWith(handleRequest(event))
})

async function handleRequest(event) {
  const request = event.request

  try {
    // Dynamic routing
    if (isDynamicRequest(event)) {
      if (await dynamic.route(event)) {
        return await dynamic.fetch(event)
      }
    }

    // Ultraviolet routing
    const url = new URL(request.url)

    if (isUltravioletRequest(url)) {
      return await uv.fetch(event)
    }

    // Normal network requests
    return await fetch(request)
  } catch (error) {
    console.error('[Mahdi SW] Request failed:', error)

    return new Response(
      'Proxy request failed. Check your connection and try again.',
      {
        status: 502,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    )
  }
}
