
import express from 'express'
import basicAuth from 'express-basic-auth'
import http from 'node:http'
import { Readable } from 'node:stream'
import { createBareServer } from '@tomphttp/bare-server-node'
import path from 'node:path'
import cors from 'cors'
import config from './config.js'

const ROOT = process.cwd()
const PORT = Number(process.env.PORT) || 8080
const HOST = process.env.HOST || '0.0.0.0'

const app = express()
const server = http.createServer()
const bareServer = createBareServer('/o/')

const UPSTREAMS = [
  'https://raw.githubusercontent.com/v-5x/x/fixy',
  'https://raw.githubusercontent.com/ypxa/y/main',
  'https://raw.githubusercontent.com/ypxa/w/master',
]

const REQUEST_TIMEOUT = 12000
const MAX_PATH_LENGTH = 2048

app.disable('x-powered-by')

app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})

if (config.challenge) {
  app.use(
    basicAuth({
      users: config.users,
      challenge: true,
      realm: 'Mahdi Proxy',
    })
  )

  console.log('Password protection enabled.')
}

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

app.use(
  cors({
    origin: config.corsOrigin ?? '*',
    methods: ['GET', 'HEAD', 'POST', 'OPTIONS'],
  })
)

app.use(
  express.static(path.join(ROOT, 'static'), {
    index: 'index.html',
    maxAge: '1h',
    etag: true,
    fallthrough: true,
  })
)

const routes = [
  { path: '/ap', file: 'apps.html' },
  { path: '/g', file: 'games.html' },
  { path: '/s', file: 'settings.html' },
  { path: '/t', file: 'tabs.html' },
  { path: '/p', file: 'go.html' },
  { path: '/', file: 'index.html' },
  { path: '/tos', file: 'tos.html' },
  { path: '/emu', file: 'emu.html' },
]

if (config.routes !== false) {
  for (const route of routes) {
    app.get(route.path, (req, res, next) => {
      res.sendFile(
        path.join(ROOT, 'static', route.file),
        (error) => {
          if (error) next(error)
        }
      )
    })
  }
}

const validateProxyPath = (value) => {
  if (
    typeof value !== 'string' ||
    !value.length ||
    value.length > MAX_PATH_LENGTH ||
    value.includes('\\') ||
    /[\x00-\x1f\x7f]/.test(value)
  ) {
    return false
  }

  let decoded

  try {
    decoded = decodeURIComponent(value)
  } catch {
    return false
  }

  return !decoded.split('/').some(
    segment => segment === '.' || segment === '..'
  )
}

const fetchData = async (req, res, next) => {
  if (config.local === false) {
    return next()
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.set('Allow', 'GET, HEAD')
    return res.sendStatus(405)
  }

  const resource = req.params[0]

  if (!validateProxyPath(resource)) {
    return res.sendStatus(400)
  }

  const encodedResource = resource
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/')

  let lastError

  for (const baseUrl of UPSTREAMS) {
    const controller = new AbortController()
    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT
    )

    try {
      const response = await fetch(
        `${baseUrl}/${encodedResource}`,
        {
          method: req.method,
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mahdi-Proxy/2.0',
            Accept: '*/*',
          },
          redirect: 'follow',
        }
      )

      if (!response.ok) {
        if (response.body) {
          await response.body.cancel().catch(() => {})
        }

        if (response.status === 404 || response.status >= 500) {
          continue
        }

        res.status(response.status)
        return res.end()
      }

      const headers = [
        'content-type',
        'content-length',
        'content-encoding',
        'etag',
        'last-modified',
      ]

      for (const header of headers) {
        const value = response.headers.get(header)

        if (value) {
          res.setHeader(header, value)
        }
      }

      res.setHeader('Cache-Control', 'public, max-age=300')
      res.setHeader('X-Proxy-Upstream', 'github')

      res.status(response.status)

      if (req.method === 'HEAD' || !response.body) {
        return res.end()
      }

      const stream = Readable.fromWeb(response.body)

      stream.on('error', error => {
        console.error('Upstream stream error:', error.message)

        if (!res.headersSent) {
          res.status(502).end('Upstream stream failed')
        } else {
          res.destroy(error)
        }
      })

      req.on('close', () => {
        if (!res.writableEnded) {
          stream.destroy()
        }
      })

      return stream.pipe(res)
    } catch (error) {
      lastError = error

      console.error(
        `Upstream failed (${baseUrl}):`,
        error.message
      )
    } finally {
      clearTimeout(timeout)
    }
  }

  if (lastError) {
    return res.status(502).send('All proxy upstreams failed')
  }

  next()
}

if (config.local !== false) {
  app.get(/^\/e\/(.+)$/, fetchData)
}

app.use((req, res) => {
  res.status(404).send('Not Found')
})

app.use((error, req, res, next) => {
  console.error('Express error:', error.message)

  if (res.headersSent) {
    return res.destroy()
  }

  res.status(500).send('Internal Server Error')
})

server.on('request', (req, res) => {
  if (bareServer.shouldRoute(req)) {
    bareServer.routeRequest(req, res)
  } else {
    app(req, res)
  }
})

server.on('upgrade', (req, socket, head) => {
  if (bareServer.shouldRoute(req)) {
    bareServer.routeUpgrade(req, socket, head)
  } else {
    socket.destroy()
  }
})

server.on('error', error => {
  console.error('HTTP server error:', error)
})

server.on('listening', () => {
  const address = server.address()

  console.log(
    `Mahdi Proxy running at http://${HOST}:${address.port}`
  )
})

server.listen(PORT, HOST)

const shutdown = () => {
  console.log('Shutting down proxy...')

  server.close(error => {
    if (error) {
      console.error('Shutdown error:', error)
      process.exitCode = 1
    }
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
