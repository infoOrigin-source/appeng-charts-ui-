import type { Meta, StoryObj } from '@storybook/react';
import { OperationalView } from './OperationalView';
import { defects, uiConfig, sample } from '../../stories/fixtures';

const meta: Meta<typeof OperationalView> = {
  title: 'Dashboard/OperationalView',
  component: OperationalView,
  tags: ['autodocs'],
  args: {
    defects: sample(defects, 40),
    config: uiConfig,
    onSelectDefect: () => undefined,
    onEditDefect: () => undefined,
    onDeleteDefect: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof OperationalView>;

export const Default: Story = {};

export const Empty: Story = {
  args: {
    defects: [],
  },
};

export const DenseRows: Story = {
  args: {
    defects,
  },
};
