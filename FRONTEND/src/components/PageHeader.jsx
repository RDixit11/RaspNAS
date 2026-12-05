export default function PageHeader({ title, description, children, testId = 'account-header' }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 data-testid={testId} className="text-2xl font-bold tracking-tight wrap-anywhere">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}
