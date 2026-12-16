'use client'

export default function ErrorView({ reset }: { reset: () => void }) {
  return <section><h2>Orders are unavailable</h2><button onClick={reset}>Retry</button></section>
}
