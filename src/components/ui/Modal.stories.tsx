import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

const meta: Meta<typeof Modal> = {
  title: 'UI/Modal',
  component: Modal,
  tags: ['autodocs'],
  args: {
    open: true,
    title: 'Create Defect',
    maxWidth: 550,
    onClose: () => undefined,
    children: <p style={{ margin: 0 }}>Modal body content</p>,
  },
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const Open: Story = {};

export const WidthVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Modal open onClose={() => undefined} title="Small" maxWidth={420}>
        <p>Compact modal layout.</p>
      </Modal>
      <Modal open onClose={() => undefined} title="Large" maxWidth={780}>
        <p>Wide modal layout for dense forms.</p>
      </Modal>
    </div>
  ),
};

export const Interactive: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button variant="primary" onClick={() => setOpen(true)}>Open Modal</Button>
          <Modal {...args} open={open} onClose={() => setOpen(false)}>
            <p style={{ marginTop: 0 }}>This modal can be dismissed with ESC or backdrop click.</p>
            <Button onClick={() => setOpen(false)} variant="outline">Close</Button>
          </Modal>
        </>
      );
    };
    return <Demo />;
  },
};
