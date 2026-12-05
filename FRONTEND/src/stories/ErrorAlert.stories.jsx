import { fn } from 'storybook/test'
import ErrorAlert from '@/components/ErrorAlert'

export default {
  title: 'Components/ErrorAlert',
  component: ErrorAlert,
  tags: ['autodocs'],
  args: {
    error: { status: 503, message: 'Unable to connect to the node.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'Component used to display error messages to the user.',
      },
    },
  },
  argTypes: {
    error: { control: 'object', description: 'API error with status code and message.' },
    onClose: { control: false, description: 'Optional handler for closing the alert.' },
  },
}

export const ServiceUnavailable = {}

export const WithCloseButton = {
  args: { onClose: fn() },
}

export const NotFound = {
  args: { error: { status: 404, message: 'Nie znaleziono żądanego pliku.' } },
}
