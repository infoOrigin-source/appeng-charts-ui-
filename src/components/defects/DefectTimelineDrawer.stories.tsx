import type { Meta, StoryObj } from '@storybook/react';
import { DefectTimelineDrawer } from './DefectTimelineDrawer';
import { defects, uiConfig } from '../../stories/fixtures';

const meta: Meta<typeof DefectTimelineDrawer> = {
  title: 'Defects/DefectTimelineDrawer',
  component: DefectTimelineDrawer,
  tags: ['autodocs'],
  args: {
    defect: defects[0],
    config: uiConfig,
    onClose: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof DefectTimelineDrawer>;

export const VerificationFlow: Story = {};

export const NewDefectNoHistory: Story = {
  args: {
    defect: {
      ...defects[0],
      status: 'New',
      events: [],
      title: 'New issue awaiting triage',
    },
  },
};

export const ClosedRejected: Story = {
  args: {
    defect: {
      ...defects[9],
      status: 'Rejected',
    },
  },
};
