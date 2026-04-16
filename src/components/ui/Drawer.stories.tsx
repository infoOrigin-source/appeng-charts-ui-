import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { Drawer } from './Drawer';
import { Button } from './Button';

const meta: Meta<typeof Drawer> = {
  title: 'UI/Drawer',
  component: Drawer,
  tags: ['autodocs'],
  args: {
    open: true,
    title: 'Timeline',
    onClose: () => undefined,
    children: <div style={{ padding: 16 }}>Drawer content</div>,
  },
};

export default meta;
type Story = StoryObj<typeof Drawer>;

export const Open: Story = {};

export const Interactive: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button variant="primary" onClick={() => setOpen(true)}>Open Drawer</Button>
          <Drawer {...args} open={open} onClose={() => setOpen(false)}>
            <div style={{ padding: 16 }}>
              <h3 style={{ marginBottom: 8 }}>Defect Timeline</h3>
              <p style={{ color: '#475569' }}>This panel supports ESC and backdrop click to close.</p>
            </div>
          </Drawer>
        </>
      );
    };
    return <Demo />;
  },
};
