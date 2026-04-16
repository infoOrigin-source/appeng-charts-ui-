import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { EntityTable } from './EntityTable';
import { defectEntityConfig, defects } from '../../stories/fixtures';
import type { SortState } from '../../types/entity-screen.types';

const items = defects as unknown as Record<string, any>[];

const meta: Meta<typeof EntityTable> = {
  title: 'Entity/EntityTable',
  component: EntityTable,
  tags: ['autodocs'],
  args: {
    items,
    config: defectEntityConfig,
    loading: false,
    sort: { key: defectEntityConfig.entity.defaultSortKey ?? 'id', dir: 'desc' },
    page: 1,
    pageSize: 10,
    onSortChange: () => undefined,
    onPageChange: () => undefined,
    onPageSizeChange: () => undefined,
    onEdit: () => undefined,
    onDelete: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof EntityTable>;

function InteractiveEntityTable(args: React.ComponentProps<typeof EntityTable>) {
  const [sort, setSort] = useState<SortState>(args.sort);
  const [page, setPage] = useState<number>(args.page);
  const [pageSize, setPageSize] = useState<number>(args.pageSize);

  return (
    <EntityTable
      {...args}
      sort={sort}
      page={page}
      pageSize={pageSize}
      onSortChange={(key) => {
        setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
      }}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
    />
  );
}

export const Default: Story = {
  render: (args) => <InteractiveEntityTable {...args} />,
};

export const Loading: Story = {
  args: {
    loading: true,
  },
  render: (args) => <InteractiveEntityTable {...args} />,
};

export const Empty: Story = {
  args: {
    items: [],
  },
  render: (args) => <InteractiveEntityTable {...args} />,
};

export const Dense: Story = {
  args: {
    items,
    pageSize: 20,
  },
  render: (args) => <InteractiveEntityTable {...args} />,
};
