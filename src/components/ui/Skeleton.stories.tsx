import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { Skeleton, TableSkeleton, ChartStripSkeleton, FilterBarSkeleton } from './Skeleton';

const meta: Meta<typeof Skeleton> = {
  title: 'UI/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  args: {
    width: 220,
    height: 16,
  },
};

export default meta;
type Story = StoryObj<typeof Skeleton>;

export const Line: Story = {};

export const MixedLines: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
      <Skeleton width="75%" height={18} />
      <Skeleton width="55%" height={14} />
      <Skeleton width="90%" height={14} />
      <Skeleton width="60%" height={14} />
    </div>
  ),
};

export const Table: Story = {
  render: () => <TableSkeleton rows={8} cols={9} />,
};

export const ChartStrip: Story = {
  render: () => <ChartStripSkeleton cards={5} />,
};

export const FilterBar: Story = {
  render: () => <FilterBarSkeleton />,
};
