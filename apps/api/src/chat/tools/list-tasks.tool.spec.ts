import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { TasksService } from '../../tasks/tasks.service';
import { ListTasksTool } from './list-tasks.tool';

function task(i: number, status: string, due: Date) {
  return { id: `t${i}`, title: `Task ${i}`, status, priority: 'medium', dueDate: due, category: null };
}

describe('ListTasksTool', () => {
  const old = new Date(2025, 0, 1);
  const soon = new Date(2027, 0, 1);
  // 60 finished tasks with old deadlines come first in due-date order, then one upcoming open task.
  const rows = [
    ...Array.from({ length: 60 }, (_, i) => task(i, 'done', old)),
    task(99, 'pending', soon),
  ];
  const tool = new ListTasksTool({ list: async () => rows } as unknown as TasksService);

  it('open_only leaves finished tasks out, so upcoming ones are not pushed past the 50 shown', async () => {
    const r = await tool.execute({ userId: 'u1' }, { open_only: true });
    assert.ok(r.observation.startsWith('Unfinished tasks (1)'));
    assert.ok(r.observation.includes('id=t99'));
  });

  it('without open_only all statuses are listed and capped at 50 lines', async () => {
    const r = await tool.execute({ userId: 'u1' }, {});
    assert.ok(r.observation.startsWith('Tasks (61)'));
    assert.equal(r.observation.split('\n').length - 1, 50);
    assert.ok(!r.observation.includes('id=t99'));
  });
});
