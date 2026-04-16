import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { Toaster } from './Toast';
import { useToast } from '../../hooks/useToast';
import { Button } from './Button';

const meta: Meta<typeof Toaster> = {
  title: 'UI/Toast',
  component: Toaster,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Toaster>;

function ToastDemo() {
  const { toast } = useToast();
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      <Button
        variant="outline"
        onClick={() => toast({ title: 'Saved', description: 'Your change was persisted.', variant: 'success' })}
      >
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() => toast({ title: 'Heads up', description: 'Background job is running.', variant: 'default' })}
      >
        Default
      </Button>
      <Button
        variant="danger"
        onClick={() => toast({ title: 'Request failed', description: 'Please retry.', variant: 'destructive' })}
      >
        Error
      </Button>
      <Toaster />
    </div>
  );
}

export const Variants: Story = {
  render: () => <ToastDemo />,
};
