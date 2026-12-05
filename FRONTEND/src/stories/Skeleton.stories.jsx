import { Skeleton } from '@/components/ui/skeleton'

export default {
  title: 'UI/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Component used to display a placeholder while content is loading.',
      },
    },
  },
}

export const Text = {
  render: () => <Skeleton className="h-4 w-48" />,
}

export const CardPlaceholder = {
  render: () => (
    <div className="flex w-72 items-center gap-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  ),
}
