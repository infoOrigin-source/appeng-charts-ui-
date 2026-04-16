import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { Dropdown } from './Dropdown';

const options = [
  { value: 'new', label: 'New', count: 12 },
  { value: 'assigned', label: 'Assigned', count: 7 },
  { value: 'open', label: 'Open', count: 19 },
  { value: 'closed', label: 'Closed', count: 4 },
];

const meta: Meta<typeof Dropdown> = {
  title: 'UI/Dropdown',
  component: Dropdown,
  tags: ['autodocs'],
  args: {
    label: 'Status',
    options,
    selected: [],
    onToggle: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof Dropdown>;

function StatefulDropdown(args: React.ComponentProps<typeof Dropdown>) {
  const [selected, setSelected] = useState<string[]>(args.selected ?? []);
  return (
    <Dropdown
      {...args}
      selected={selected}
      onToggle={(value) => {
        setSelected((prev) =>
          prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
        );
      }}
    />
  );
}

export const Default: Story = {
  render: (args) => <StatefulDropdown {...args} />,
};

export const PreSelected: Story = {
  args: {
    selected: ['assigned', 'open'],
  },
  render: (args) => <StatefulDropdown {...args} />,
};

export const RightAligned: Story = {
  args: {
    align: 'right',
  },
  render: (args) => (
    <div style={{ width: 320, marginLeft: 'auto' }}>
      <StatefulDropdown {...args} />
    </div>
  ),
};
