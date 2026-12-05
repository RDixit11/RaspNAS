import { fn } from 'storybook/test'
import Pagination from '@/components/Pagination'

export default {
  title: 'Components/Pagination',
  component: Pagination,
  tags: ['autodocs'],
  args: {
    page: 0,
    pageSize: 10,
    total: 45,
    onChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: 'Component used to display pagination controls.',
      },
    },
  },
  argTypes: {
    page: { control: { type: 'number', min: 0 }, description: 'Current page number, zero-indexed.' },
    pageSize: { control: { type: 'number', min: 1 }, description: 'Number of items per page.' },
    total: { control: { type: 'number', min: 0 }, description: 'Total number of items.' },
    onChange: { control: false, description: 'Called when a page is selected.' },
  },
}

export const FirstPage = {}

export const MiddlePage = {
  args: { page: 2 },
}

export const LastPage = {
  args: { page: 4 },
}
