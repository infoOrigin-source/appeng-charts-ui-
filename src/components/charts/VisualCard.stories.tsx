import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { VisualCard } from './VisualCard';
import { Button } from '../ui/Button';

const meta: Meta<typeof VisualCard> = {
  title: 'Charts/VisualCard',
  component: VisualCard,
  tags: ['autodocs'],
  args: {
    title: 'Workflow Pulse',
    children: <div style={{ height: 140, display: 'grid', placeItems: 'center', color: '#64748b' }}>Chart body</div>,
  },
};

export default meta;
type Story = StoryObj<typeof VisualCard>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    action: <Button size="sm" variant="ghost">Configure</Button>,
  },
};

export const WidthVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <VisualCard title="Narrow" minWidth={280}><div style={{ height: 90 }} /></VisualCard>
      <VisualCard title="Wide" minWidth={520}><div style={{ height: 90 }} /></VisualCard>
    </div>
  ),
};
