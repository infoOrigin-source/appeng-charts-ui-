import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { DefectFilters } from './DefectFilters';
import { defects, uiConfig, defaultDefectFilters, activeDefectFilters } from '../../stories/fixtures';
import type { DefectFilters as DefectFiltersType } from '../../types';

const meta: Meta<typeof DefectFilters> = {
  title: 'Defects/DefectFilters',
  component: DefectFilters,
  tags: ['autodocs'],
  args: {
    defects,
    filters: defaultDefectFilters,
    config: uiConfig,
    onFilterChange: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof DefectFilters>;

function InteractiveDefectFilters(args: React.ComponentProps<typeof DefectFilters>) {
  const [filters, setFilters] = useState<DefectFiltersType>(args.filters);
  return <DefectFilters {...args} filters={filters} onFilterChange={setFilters} />;
}

export const Default: Story = {
  render: (args) => <InteractiveDefectFilters {...args} />,
};

export const ActiveSelections: Story = {
  args: {
    filters: activeDefectFilters,
  },
  render: (args) => <InteractiveDefectFilters {...args} />,
};
