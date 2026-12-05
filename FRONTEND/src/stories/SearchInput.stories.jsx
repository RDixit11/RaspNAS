import SearchInput from '@/components/SearchInput'

export default {
  title: 'Components/SearchInput',
  component: SearchInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Input component used for searching files or other items.',
      },
    },
  },
  args: {
    'aria-label': 'Search files',
    placeholder: 'Search files...',
  },
  argTypes: {
    disabled: { control: 'boolean' },
  },
}

export const Default = {}

export const Disabled = {
  args: { disabled: true },
}
