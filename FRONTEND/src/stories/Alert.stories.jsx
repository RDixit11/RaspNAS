import { CircleAlert, CircleCheck } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export default {
  title: 'UI/Alert',
  component: Alert,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Component used to inform users about saved changes or errors that occurred during an operation.',
      },
    },
  },
  argTypes: {
    variant: { control: 'select', options: ['default', 'destructive'] },
  },
}

export const Informational = {
  render: () => (
    <Alert className="max-w-lg">
      <CircleCheck />
      <AlertTitle>Changes Saved</AlertTitle>
      <AlertDescription>The configuration has been updated.</AlertDescription>
    </Alert>
  ),
}

export const Destructive = {
  render: () => (
    <Alert variant="destructive" className="max-w-lg">
      <CircleAlert />
      <AlertTitle>Failed to Perform Operation</AlertTitle>
      <AlertDescription>Please check your connection to the server and try again.</AlertDescription>
    </Alert>
  ),
}
