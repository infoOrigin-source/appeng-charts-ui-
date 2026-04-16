import type { Meta, StoryObj } from '@storybook/react';
import { EntityScreen } from './EntityScreen';
import { defectEntityConfig, taskEntityConfig } from '../../stories/fixtures';

const meta: Meta<typeof EntityScreen> = {
  title: 'Entity/EntityScreen',
  component: EntityScreen,
  tags: ['autodocs'],
  args: {
    config: defectEntityConfig,
  },
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof EntityScreen>;

export const Defects: Story = {};

export const Tasks: Story = {
  args: {
    config: taskEntityConfig,
  },
};

export const NoChartsByDefault: Story = {
  args: {
    config: {
      ...defectEntityConfig,
      commandBar: {
        ...defectEntityConfig.commandBar,
        tools: defectEntityConfig.commandBar?.tools?.map((tool) =>
          tool.id === 'charts' ? { ...tool, defaultOn: false } : tool,
        ) ?? [],
      },
    },
  },
};
