import '@testing-library/jest-dom/vitest'

// jsdom has no ResizeObserver; layout is not under test.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
