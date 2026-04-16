import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { EntityFilters } from './EntityFilters';
import { defectEntityConfig, defects, defectEntityFilters, buildEntityFilters } from '../../stories/fixtures';
import type { FilterState } from '../../types/entity-screen.types';

const meta: Meta<typeof EntityFilters> = {
  title: 'Entity/EntityFilters',
  component: EntityFilters,
  tags: ['autodocs'],
  args: {
    items: defects as unknown as Record<string, any>[],
    config: defectEntityConfig,
    filters: buildEntityFilters(defectEntityConfig),
    onFilterChange: () => undefined,
    onReset: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof EntityFilters>;

function InteractiveEntityFilters(args: React.ComponentProps<typeof EntityFilters>) {
  const [filters, setFilters] = useState<FilterState>(args.filters);
  return (
    <EntityFilters
      {...args}
      filters={filters}
      onFilterChange={(key, values) => setFilters((prev) => ({ ...prev, [key]: values }))}
      onReset={() => setFilters(buildEntityFilters(args.config))}
    />
  );
}

export const Default: Story = {
  render: (args) => <InteractiveEntityFilters {...args} />,
};

export const ActiveFilters: Story = {
  args: {
    filters: defectEntityFilters,
  },
  render: (args) => <InteractiveEntityFilters {...args} />,
};
