
importScripts('/dy/config.js?v=5')
importScripts('/dy/worker.js?v=5')
importScripts('/m/config.js?v=5')

importScripts(__uv$config.sw || '/m/sw.js?v=5')

var userKey = new URL(self.location.href).searchParams.get('userkey') || ''

const uv = new UVServiceWorker()
const dynamic = new Dynamic()

const ORIGIN = self.location.origin
const UV_PREFIX = '/a/'

self.dynamic = dynamic

self.addEventListener('install', event => {
    event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
    event.waitUntil(self.clients.claim())
})

function isUltravioletRequest(request) {
    const url = new URL(request.url)

    return url.origin === ORIGIN &&
        url.pathname.startsWith(UV_PREFIX)
}

async function handleRequest(event) {
    try {
        if (await dynamic.route(event)) {
            return await dynamic.fetch(event)
        }

        if (isUltravioletRequest(event.request)) {
            return await uv.fetch(event)
        }

        return await fetch(event.request)
    } catch (error) {
        console.error(
            '[Mahdi SW] Request failed:',
            event.request.url,
            error
        )

        return new Response(
            'Proxy request failed. Check the server logs for details.',
            {
                status: 502,
                headers: {
                    'Content-Type': 'text/plain; charset=utf-8',
                    'Cache-Control': 'no-store'
                }
            }
        )
    }
}

self.addEventListener('fetch', event => {
    event.respondWith(handleRequest(event))
})
