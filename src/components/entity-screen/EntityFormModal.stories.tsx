import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { EntityFormModal } from './EntityFormModal';
import { defectEntityConfig, defects } from '../../stories/fixtures';

const meta: Meta<typeof EntityFormModal> = {
  title: 'Entity/EntityFormModal',
  component: EntityFormModal,
  tags: ['autodocs'],
  args: {
    open: true,
    onClose: () => undefined,
    onSave: () => undefined,
    editItem: null,
    config: defectEntityConfig,
    mutating: false,
  },
};

export default meta;
type Story = StoryObj<typeof EntityFormModal>;

function StatefulEntityForm(args: React.ComponentProps<typeof EntityFormModal>) {
  const [open, setOpen] = useState(args.open);
  return (
    <EntityFormModal
      {...args}
      open={open}
      onClose={() => setOpen(false)}
      onSave={() => setOpen(false)}
    />
  );
}

export const Create: Story = {
  render: (args) => <StatefulEntityForm {...args} />,
};

export const Edit: Story = {
  args: {
    editItem: defects[0] as unknown as Record<string, any>,
  },
  render: (args) => <StatefulEntityForm {...args} />,
};

export const SavingState: Story = {
  args: {
    mutating: true,
  },
  render: (args) => <StatefulEntityForm {...args} />,
};
