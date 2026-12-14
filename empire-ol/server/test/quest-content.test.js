import test from 'node:test';
import assert from 'node:assert/strict';
import * as quests from '../src/quests.js';

test('内容任务表非空时以内容为准（删除内置任务生效）', () => {
  quests.setQuestDefs([{ id: 9001, name: '内容任务', type: 'kill', count: 1, targetDefIds: [5001] }]);
  const list = quests.allQuestDefs();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 9001);
});

test('内容为空时保留内置示例任务', () => {
  quests.setQuestDefs([]);
  const list = quests.allQuestDefs();
  assert.ok(list.some(q => q.id === 1001));
  assert.ok(list.length >= 4);
});
