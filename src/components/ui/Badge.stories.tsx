import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { Badge } from './Badge';

const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: {
    children: '42',
  },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const Count: Story = {
  args: { variant: 'count' },
};

export const Status: Story = {
  args: { variant: 'status', children: 'In Progress' },
};

export const Severity: Story = {
  args: { variant: 'severity', children: 'Major Problem' },
};

export const Aging: Story = {
  args: { variant: 'aging', children: '7+ days' },
};

export const Accent: Story = {
  args: { variant: 'accent', children: 'New' },
};

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      <Badge variant="count">8</Badge>
      <Badge variant="status">Assigned</Badge>
      <Badge variant="severity">Crash/Data Loss</Badge>
      <Badge variant="aging">3-7 days</Badge>
      <Badge variant="accent">Beta</Badge>
    </div>
  ),
};
