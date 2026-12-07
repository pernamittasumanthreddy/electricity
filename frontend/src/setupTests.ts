import "@testing-library/jest-dom";

// Polyfill IntersectionObserver & ResizeObserver for Framer Motion / Recharts in JSDOM
class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.IntersectionObserver = MockObserver as unknown as typeof IntersectionObserver;
window.ResizeObserver = MockObserver as unknown as typeof ResizeObserver;
