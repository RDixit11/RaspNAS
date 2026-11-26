import { Input } from '@/components/ui/input'

export default {
  title: 'UI/Input',
  component: Input,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Input component used to capture user input.',
      },
    },
  },
  args: {
    placeholder: 'Enter text...',
    'aria-label': 'Text field',
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'search', 'number'],
    },
    disabled: { control: 'boolean' },
  },
}

export const Text = {}

export const Disabled = {
  args: { disabled: true },
}

export const Invalid = {
  args: { 'aria-invalid': true, value: 'Invalid value' },
}
