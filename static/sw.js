importScripts('/dy/config.js?v=6')
importScripts('/dy/worker.js?v=6')
importScripts('/m/sw.js?v=6')

const uv = new UVServiceWorker()
const dynamic = new Dynamic()

self.dynamic = dynamic

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})

async function handleRequest(event) {
  const request = event.request
  const url = new URL(request.url)

  try {
    if (url.origin === self.location.origin && url.pathname.startsWith('/a/q/')) {
      if (await dynamic.route(event)) {
        return await dynamic.fetch(event)
      }
    }

    if (url.origin === self.location.origin && url.pathname.startsWith('/a/')) {
      return await uv.fetch(event)
    }

    return await fetch(request)
  } catch (error) {
    console.error('[Mahdi SW] Request failed:', request.url, error)

    return new Response('Proxy request failed. Check the server logs for details.', {
      status: 502,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    })
  }
}

self.addEventListener('fetch', event => {
  event.respondWith(handleRequest(event))
})
