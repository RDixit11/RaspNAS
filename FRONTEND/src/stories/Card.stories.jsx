import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default {
  title: 'UI/Card',
  component: Card,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Card component used to display and organize content and actions.',
      },
    },
  },
  argTypes: {
    size: { control: 'select', options: ['default', 'sm'] },
  },
}

export const Summary = {
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Storage Summary</CardTitle>
        <CardDescription>Overview of space usage.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">680 GB</p>
        <p className="text-muted-foreground">out of 1 TB available space</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm">Details</Button>
      </CardFooter>
    </Card>
  ),
}
