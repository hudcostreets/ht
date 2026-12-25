declare module '*.wasm' {
  const module: WebAssembly.Module
  export default module
}

declare module '*.ttf' {
  const data: ArrayBuffer
  export default data
}

// `src/lib/kine/clock.ts` animates with these in the browser. Share cards only pause and seek without a tween, so the
// Worker never calls them.
declare function requestAnimationFrame(callback: (now: number) => void): number
declare function cancelAnimationFrame(handle: number): void
