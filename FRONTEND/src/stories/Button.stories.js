import { fn } from 'storybook/test';
import { Button } from '@/components/ui/button';

export default {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Button component used to trigger action or event.',
      },
    },
  },
  argTypes: {
    variant: { control: 'select', options: ['default', 'destructive'] },
  },
  argTypes: {
    variant: {
      description: 'Visual style of the button.',
      control: 'select',
      options: ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
    },
    size: {
      description: 'Size of the button.',
      control: 'select',
      options: ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'],
    },
    children: { control: 'text', description: 'Text content of the button.' },
    onClick: { control: false, description: 'Handler for click events.' },
    asChild: { control: false, table: { disable: true } },
  },
  args: { children: 'Save', onClick: fn() },
};

export const Primary = {};

export const Destructive = {
  args: { variant: 'destructive', children: 'Delete' },
};

export const Disabled = {
  args: { disabled: true },
};
