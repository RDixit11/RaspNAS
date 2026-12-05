import FormError from '@/components/FormError'

export default {
  title: 'Components/FormError',
  component: FormError,
  tags: ['autodocs'],
  args: { children: 'This field is required.' },
  argTypes: {
    children: { control: 'text', description: 'Validation error message.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'Component used to display form validation errors.',
      },
    },
  },
}

export const Visible = {}

export const Hidden = {
  args: { children: '' },
}
