import { Spinner } from '@/components/ui/spinner'

export default {
  title: 'UI/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Component used to indicate loading or ongoing processes.',
      },
    },
  },
}

export const Default = {}

export const Large = {
  args: { className: 'size-8' },
}
