// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'
import { TextEncoder, TextDecoder } from 'util'
import { webcrypto } from 'crypto'

// Node test environment polyfills
if (typeof globalThis.TextEncoder === 'undefined') {
  // @ts-ignore
  globalThis.TextEncoder = TextEncoder
}
if (typeof globalThis.TextDecoder === 'undefined') {
  // @ts-ignore
  globalThis.TextDecoder = TextDecoder
}

if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
  // @ts-ignore
  globalThis.crypto = webcrypto
}
// Fallback for environments where the import above is undefined
if (!globalThis.crypto || !globalThis.crypto.subtle) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const nodeCrypto = require('crypto').webcrypto
  // @ts-ignore
  globalThis.crypto = nodeCrypto
}
// Ensure window.crypto is available in jsdom environment
if (typeof window !== 'undefined' && (!window.crypto || !window.crypto.subtle)) {
  // @ts-ignore
  window.crypto = globalThis.crypto
}

// Polyfill for Web APIs needed by Next.js in test environment
// These are minimal mocks for testing - full implementation not needed
if (typeof globalThis.Request === 'undefined') {
  // Simple Request mock for tests
  globalThis.Request = class Request {
    constructor(input, init = {}) {
      const url = typeof input === 'string' ? input : (input?.url || 'http://localhost')
      // Use defineProperty to make url read-only (like NextRequest)
      Object.defineProperty(this, 'url', {
        value: url,
        writable: false,
        enumerable: true,
        configurable: false,
      })
      this.method = init.method || 'GET'
      this.headers = new Map(Object.entries(init.headers || {}))
      this._body = init.body
    }
    
    // Add json() method for parsing request body (used by NextRequest)
    async json() {
      if (!this._body) {
        return {}
      }
      if (typeof this._body === 'string') {
        return JSON.parse(this._body)
      }
      return this._body
    }
  }
}

if (typeof globalThis.Response === 'undefined') {
  // Simple Response mock for tests
  globalThis.Response = class Response {
    constructor(body, init = {}) {
      this.body = body
      this.status = init.status || 200
      this.statusText = init.statusText || 'OK'
      this.headers = new Map(Object.entries(init.headers || {}))
      this.ok = this.status >= 200 && this.status < 300
    }
    async json() {
      return JSON.parse(this.body || '{}')
    }
    async text() {
      return this.body || ''
    }
  }
  
  // Static json method (used by NextResponse.json)
  globalThis.Response.json = function(body, init = {}) {
    return new Response(JSON.stringify(body), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
      },
    })
  }
}

if (typeof globalThis.Headers === 'undefined') {
  // Simple Headers mock for tests
  globalThis.Headers = class Headers extends Map {
    get(name) {
      return super.get(name.toLowerCase())
    }
    set(name, value) {
      return super.set(name.toLowerCase(), value)
    }
  }
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      pathname: '/',
      query: {},
      asPath: '/',
    }
  },
  useSearchParams() {
    return new URLSearchParams()
  },
  usePathname() {
    return '/'
  },
}))

// Mock Next.js Image component
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />
  },
}))

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  takeRecords() {
    return []
  }
  unobserve() {}
}

// Suppress console errors in tests (optional - remove if you want to see errors)
// const originalError = console.error
// beforeAll(() => {
//   console.error = (...args) => {
//     if (
//       typeof args[0] === 'string' &&
//       (args[0].includes('Warning: ReactDOM.render') ||
//         args[0].includes('Warning: validateDOMNesting'))
//     ) {
//       return
//     }
//     originalError.call(console, ...args)
//   }
// })

// afterAll(() => {
//   console.error = originalError
// })

