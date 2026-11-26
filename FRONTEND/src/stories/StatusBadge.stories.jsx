import StatusBadge from '@/components/StatusBadge'

export default {
  title: 'Components/StatusBadge',
  component: StatusBadge,
  tags: ['autodocs'],
  args: {
    children: 'Online',
    tone: 'ok',
  },
  parameters: {
    docs: {
      description: {
        component: 'Badge component used to display the status of a resource.',
      },
    },
  },
  argTypes: {
    tone: {
      control: 'select',
      options: ['ok', 'warning', 'error', 'info', 'off'],
    },
  },
}

export const Online = {}

export const AttentionRequired = {
  args: { children: 'Requires Attention', tone: 'warning' },
}

export const Offline = {
  args: { children: 'Offline', tone: 'off' },
}
