import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import ErrorBoundary from './ErrorBoundary';

const meta: Meta<typeof ErrorBoundary> = {
  title: 'Core/ErrorBoundary',
  component: ErrorBoundary,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ErrorBoundary>;

function Crash(): React.ReactElement {
  throw new Error('Unhandled rendering exception in screen shell');
}

export const Healthy: Story = {
  render: () => (
    <ErrorBoundary>
      <div style={{ padding: 16 }}>Main application shell content</div>
    </ErrorBoundary>
  ),
};

export const CatchesError: Story = {
  render: () => (
    <ErrorBoundary>
      <Crash />
    </ErrorBoundary>
  ),
};
