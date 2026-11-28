require('@testing-library/jest-dom');

const { TextDecoder, TextEncoder } = require('node:util')

globalThis.TextDecoder = TextDecoder
globalThis.TextEncoder = TextEncoder

globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
