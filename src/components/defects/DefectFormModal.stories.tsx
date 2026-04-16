import type { Meta, StoryObj } from '@storybook/react';
import { DefectFormModal } from './DefectFormModal';
import { defects, uiConfig } from '../../stories/fixtures';

const meta: Meta<typeof DefectFormModal> = {
  title: 'Defects/DefectFormModal',
  component: DefectFormModal,
  tags: ['autodocs'],
  args: {
    config: uiConfig,
    onSave: () => undefined,
    onClose: () => undefined,
    defect: null,
  },
};

export default meta;
type Story = StoryObj<typeof DefectFormModal>;

export const CreateMode: Story = {};

export const EditMode: Story = {
  args: {
    defect: defects[0],
  },
};

export const WithLongText: Story = {
  args: {
    defect: {
      ...defects[2],
      description:
        'This story validates textarea rendering, validation behavior, and AI classify button placement when handling larger content strings that simulate detailed reproduction steps and expected/actual notes.',
    },
  },
};
