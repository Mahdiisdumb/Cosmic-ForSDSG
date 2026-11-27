const iframe = document.getElementById('ifra')


// Iframe
window.onload = function () {
  let GoUrl = sessionStorage.getItem('GoUrl')
  let dyValue = localStorage.getItem('dy')

  if (!GoUrl) {
    console.warn('[Cosmic] No destination URL was found in this tab session.')
    return
  }

  if (!GoUrl.startsWith('/e/')) {
    if (dyValue === 'true' || dyValue === 'auto') {
      GoUrl = '/a/q/' + GoUrl
    } else {
      GoUrl = '/a/' + GoUrl
    }
  }
  console.log(GoUrl)
  if (iframe) {
    iframe.src = GoUrl
  }
}

// Decode URL
function decodeXor(input) {
  if (!input) return input
  let [str, ...search] = input.split('?')

  return (
    decodeURIComponent(str)
      .split('')
      .map((char, ind) => (ind % 2 ? String.fromCharCode(char.charCodeAt(NaN) ^ 2) : char))
      .join('') + (search.length ? '?' + search.join('?') : '')
  )
}

window.iframeLoad = function iframeLoad() {
  if (!iframe || document.readyState !== 'complete') return

  try {
    const currentUrl = iframe.contentWindow?.location.href
    if (!currentUrl) return

    const pathname = new URL(currentUrl).pathname
    let encoded = ''

    if (pathname.startsWith('/a/q/')) {
      encoded = pathname.slice('/a/q/'.length)
    } else if (pathname.startsWith('/a/')) {
      encoded = pathname.slice('/a/'.length)
    }

    if (!encoded) return

    const decoded = decodeXor(encoded)
    const address = document.getElementById('is')

    if (address) address.value = decoded
    localStorage.setItem('decoded', decoded)
  } catch (error) {
    console.debug('[Cosmic] Iframe URL is not readable from this page.', error)
  }
}

// Reload
function reload() {
  if (iframe) {
    iframe.src = iframe.src
  }
}
// Popout
function popout() {
  const newWindow = window.open('about:blank', '_blank')

  if (newWindow) {
    const name = localStorage.getItem('name') || 'My Drive - Google Drive'
    const icon = localStorage.getItem('icon') || 'https://ssl.gstatic.com/docs/doclist/images/drive_2022q3_32dp.png'

    newWindow.document.title = name

    const link = newWindow.document.createElement('link')
    link.rel = 'icon'
    link.href = encodeURI(icon)
    newWindow.document.head.appendChild(link)

    const newIframe = newWindow.document.createElement('iframe')
    const style = newIframe.style
    style.position = 'fixed'
    style.top = style.bottom = style.left = style.right = 0
    style.border = style.outline = 'none'
    style.width = style.height = '100%'

    newIframe.src = iframe.src

    newWindow.document.body.appendChild(newIframe)
  }
}
// Eruda
function erudaToggle() {
  if (!iframe) return

  const erudaWindow = iframe.contentWindow
  const erudaDocument = iframe.contentDocument

  if (!erudaWindow || !erudaDocument) return

  if (erudaWindow.eruda?._isInit) {
    erudaWindow.eruda.destroy()
  } else {
    let script = erudaDocument.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/eruda'
    script.onload = function () {
      if (!erudaWindow) return
      erudaWindow.eruda.init()
      erudaWindow.eruda.show()
    }
    erudaDocument.head.appendChild(script)
  }
}
// Fullscreen
const fullscreenButton = document.getElementById('fullscreen-button')
fullscreenButton.addEventListener('click', function () {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
})
// Home
const homeButton = document.getElementById('home-page')
homeButton.addEventListener('click', function () {
  window.location.href = './'
})
// Back
function goBack() {
  if (iframe) {
    iframe.contentWindow.history.back()
  } else {
    console.error('No iframe found')
  }
}
// Forward
function goForward() {
  if (iframe) {
    iframe.contentWindow.history.forward()
  } else {
    console.error('No iframe found')
  }
}

// Remove Nav
document.addEventListener('fullscreenchange', function () {
  const isFullscreen = Boolean(document.fullscreenElement)
  document.body.classList.toggle('fullscreen', isFullscreen)
})

/*
// Now
let decodedSet = false
const decoded = localStorage.getItem('decoded')
const key = ['nowgg', 'now.gg']

if (localStorage.getItem('decoded') !== null) {
  decodedSet = true
  console.log('Starting process.')
  now()
} else {
  decodedSet = false
  console.log('Decoded not found.')
}

function now() {
  console.log('Executing now() function.')
  if (decoded) {
    let found = false
    for (const keyword of key) {
      if (decoded.includes(keyword)) {
        console.log(`${keyword} found`)
        found = true
        break
      }
    }
    if (found) {
      let count = 0
      let notfound = 0
      const limit = 10
      const max = 45
      const reloadInterval = setInterval(() => {
        if (count < limit && iframe) {
          const iframeDocument = iframe.contentDocument || iframe.contentWindow.document
          const element = iframeDocument.querySelector('.sc-hGPBjI.gGkQpt')
          if (element) {
            console.log('Class found inside the iframe.')
            document.querySelector('.overlay').style.display = 'block'
            document.getElementById('ifra').style.display = 'none'
            iframeDocument.location.reload()
            count += 1
            notfound = 0
          } else {
            console.log('Class not found inside the iframe.')
            notfound += 1
            if (notfound >= max) {
              clearInterval(reloadInterval)
              document.getElementById('ifra').style.display = 'block'
              document.querySelector('.overlay').style.display = 'none'
            }
          }
        } else {
          clearInterval(reloadInterval)
        }
      }, 500)
    }
  } else {
    console.log('Decoded not found in localStorage.')
  }
} */
