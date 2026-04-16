import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { VisualsRow } from './VisualsRow';
import { defects, uiConfig, defaultDefectFilters, activeDefectFilters, sample } from '../../stories/fixtures';
import type { DefectFilters } from '../../types';

const meta: Meta<typeof VisualsRow> = {
  title: 'Dashboard/VisualsRow',
  component: VisualsRow,
  tags: ['autodocs'],
  args: {
    defects: sample(defects, 40),
    activeFilters: defaultDefectFilters,
    config: uiConfig,
    onFilterToggle: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof VisualsRow>;

function InteractiveVisualsRow(args: React.ComponentProps<typeof VisualsRow>) {
  const [filters, setFilters] = useState<DefectFilters>(args.activeFilters);
  return <VisualsRow {...args} activeFilters={filters} onFilterToggle={setFilters} />;
}

export const Default: Story = {
  render: (args) => <InteractiveVisualsRow {...args} />,
};

export const WithActiveFilters: Story = {
  args: {
    activeFilters: activeDefectFilters,
  },
  render: (args) => <InteractiveVisualsRow {...args} />,
};

export const SparseData: Story = {
  args: {
    defects: sample(defects, 8),
  },
  render: (args) => <InteractiveVisualsRow {...args} />,
};
