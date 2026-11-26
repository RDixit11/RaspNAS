import { Button } from '@/components/ui/button'
import PageHeader from '@/components/PageHeader'

export default {
  title: 'Components/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
  args: {
    title: 'Files',
    description: 'Browse and manage files in the cluster.',
  },
  argTypes: {
    children: { control: false, table: { disable: true } },
  },
}

export const Default = {}

export const WithAction = {
  render: (args) => (
    <PageHeader {...args}>
      <Button>New folder</Button>
    </PageHeader>
  ),
}
