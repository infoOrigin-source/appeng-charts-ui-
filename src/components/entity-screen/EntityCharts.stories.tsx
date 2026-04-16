import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { EntityCharts } from './EntityCharts';
import { defectEntityConfig, defects, defectEntityFilters, buildEntityFilters } from '../../stories/fixtures';
import type { FilterState } from '../../types/entity-screen.types';

const meta: Meta<typeof EntityCharts> = {
  title: 'Entity/EntityCharts',
  component: EntityCharts,
  tags: ['autodocs'],
  args: {
    items: defects as unknown as Record<string, any>[],
    config: defectEntityConfig,
    activeFilters: buildEntityFilters(defectEntityConfig),
    onFilterToggle: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof EntityCharts>;

function InteractiveEntityCharts(args: React.ComponentProps<typeof EntityCharts>) {
  const [filters, setFilters] = useState<FilterState>(args.activeFilters);
  return (
    <EntityCharts
      {...args}
      activeFilters={filters}
      onFilterToggle={(key, value) => {
        setFilters((prev) => {
          const current = prev[key] ?? [];
          const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
          return { ...prev, [key]: next };
        });
      }}
    />
  );
}

export const Default: Story = {
  render: (args) => <InteractiveEntityCharts {...args} />,
};

export const ActiveFilterHighlight: Story = {
  args: {
    activeFilters: defectEntityFilters,
  },
  render: (args) => <InteractiveEntityCharts {...args} />,
};

export const SparseData: Story = {
  args: {
    items: (defects.slice(0, 6) as unknown as Record<string, any>[]),
  },
  render: (args) => <InteractiveEntityCharts {...args} />,
};
