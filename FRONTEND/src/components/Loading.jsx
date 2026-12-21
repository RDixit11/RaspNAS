
export default function Loading({ className, children, ...props }) {
  return (
    <div role="status" className={className} {...props}>
      <span className="sr-only">Wczytywanie…</span>
      {children}
    </div>
  )
}
