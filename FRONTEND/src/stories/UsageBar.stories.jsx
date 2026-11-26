import UsageBar from '@/components/UsageBar'

export default {
  title: 'Components/UsageBar',
  component: UsageBar,
  tags: ['autodocs'],
  args: {
    used: 68,
    capacity: 100,
  },
  parameters: {
    docs: {
      description: {
        component: 'Bar component used to display usage information.',
      },
    },
  },
  argTypes: {
    used: { control: { type: 'number', min: 0 } },
    capacity: { control: { type: 'number', min: 1 } },
  },
}

export const Normal = {}

export const NearlyFull = {
  args: { used: 94 },
}

export const Full = {
  args: { used: 100 },
}
