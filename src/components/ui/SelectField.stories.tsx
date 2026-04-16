import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { SelectField } from './SelectField';

const options = [
  { value: 'minor', label: 'Minor Problem' },
  { value: 'major', label: 'Major Problem' },
  { value: 'critical', label: 'Crash/Data Loss' },
];

const meta: Meta<typeof SelectField> = {
  title: 'UI/SelectField',
  component: SelectField,
  tags: ['autodocs'],
  args: {
    id: 'severity',
    label: 'Severity',
    value: 'minor',
    options,
    onChange: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof SelectField>;

function StatefulSelect(args: React.ComponentProps<typeof SelectField>) {
  const [value, setValue] = useState(args.value);
  return <SelectField {...args} value={value} onChange={setValue} />;
}

export const Default: Story = {
  render: (args) => <StatefulSelect {...args} />,
};

export const Required: Story = {
  args: {
    required: true,
  },
  render: (args) => <StatefulSelect {...args} />,
};

export const WithoutLabel: Story = {
  args: {
    label: undefined,
  },
  render: (args) => <StatefulSelect {...args} />,
};
