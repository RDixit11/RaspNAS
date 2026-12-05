import PasswordInput from '@/components/PasswordInput'

export default {
  title: 'Components/PasswordInput',
  component: PasswordInput,
  tags: ['autodocs'],
  args: {
    placeholder: 'Enter password',
    autoComplete: 'current-password',
    'aria-label': 'Password',
  },
  parameters: {
    docs: {
      description: {
        component: 'Input component used to capture user password input.',
      },
    },
  },
  argTypes: {
    disabled: { control: 'boolean' },
    'data-testid': { control: false, table: { disable: true } },
  },
}

export const Default = {}

export const Disabled = {
  args: { disabled: true },
}
