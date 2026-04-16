import type { Meta, StoryObj } from '@storybook/react';
import { EntityTimelineDrawer } from './EntityTimelineDrawer';
import { defectEntityConfig, defects } from '../../stories/fixtures';

const defectItem = defects[0] as unknown as Record<string, any>;

const meta: Meta<typeof EntityTimelineDrawer> = {
  title: 'Entity/EntityTimelineDrawer',
  component: EntityTimelineDrawer,
  tags: ['autodocs'],
  args: {
    open: true,
    onClose: () => undefined,
    item: defectItem,
    config: defectEntityConfig,
  },
};

export default meta;
type Story = StoryObj<typeof EntityTimelineDrawer>;

export const Open: Story = {};

export const WithNoEvents: Story = {
  args: {
    item: {
      ...defectItem,
      events: [],
      status: 'Assigned',
    },
  },
};

export const ClosedState: Story = {
  args: {
    item: {
      ...defectItem,
      status: 'Rejected',
    },
  },
};
