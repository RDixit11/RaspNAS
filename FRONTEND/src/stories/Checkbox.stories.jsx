import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

function CheckboxExample({ defaultChecked = false, disabled = false }) {
  const [checked, setChecked] = useState(defaultChecked)

  return (
    <div className="flex items-center gap-2">
      <Checkbox id="terms" checked={checked} onCheckedChange={setChecked} disabled={disabled} />
      <Label htmlFor="terms">Accept terms and conditions</Label>
    </div>
  )
}

export default {
  title: 'UI/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Checkbox component used to select or deselect an option.',
      },
    },
  },
  argTypes: {
    defaultChecked: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  render: (args) => <CheckboxExample {...args} />,
}

export const Unchecked = {}

export const Checked = {
  args: { defaultChecked: true },
}

export const Disabled = {
  args: { disabled: true },
}
