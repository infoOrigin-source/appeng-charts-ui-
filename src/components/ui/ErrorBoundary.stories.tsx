import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { Button } from './Button';

const meta: Meta<typeof ErrorBoundary> = {
  title: 'UI/ErrorBoundary',
  component: ErrorBoundary,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ErrorBoundary>;

function ThrowingChild(): React.ReactElement {
  throw new Error('Render failure in child component');
}

export const HealthyChild: Story = {
  render: () => (
    <ErrorBoundary context="HealthyStory">
      <div style={{ padding: 12 }}>No error thrown. Content renders normally.</div>
    </ErrorBoundary>
  ),
};

export const CaughtError: Story = {
  render: () => (
    <ErrorBoundary context="CrashStory">
      <ThrowingChild />
    </ErrorBoundary>
  ),
};

export const CustomFallback: Story = {
  render: () => (
    <ErrorBoundary fallback={<Button variant="outline">Custom fallback UI</Button>}>
      <ThrowingChild />
    </ErrorBoundary>
  ),
};
