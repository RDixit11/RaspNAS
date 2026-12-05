import { Progress } from '@/components/ui/progress'

export default {
  title: 'UI/Progress',
  component: Progress,
  tags: ['autodocs'],
  args: { value: 65, 'aria-label': 'Postęp zadania' },
  parameters: {
    docs: {
      description: {
        component: 'Components used to display progress of a task or operation.',
      },
    },
  },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 }, description: 'Postęp w procentach.' },
  },
}

export const InProgress = {}

export const Complete = {
  args: { value: 100 },
}
