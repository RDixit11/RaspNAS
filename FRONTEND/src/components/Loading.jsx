
export default function Loading({ className, children }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Wczytywanie…</span>
      {children}
    </div>
  )
}
