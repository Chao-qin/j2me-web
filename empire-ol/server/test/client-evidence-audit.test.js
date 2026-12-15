// 客户端证据审计（机器校验）：把「只读/无写入路径」的结论固化成断言，
// 避免以后把无源字段误当成漏实现，或把服务端扩展当成客户端功能。
//
// 没有 decompiled/ 时跳过（干净 worktree/CI 可能不检入反编译产物）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DECOMPILED = path.join(ROOT, 'decompiled');
const HAS_JAVA = fs.existsSync(path.join(DECOMPILED, 'ai.java'))
  && fs.existsSync(path.join(DECOMPILED, 'bi.java'));

function read(name) {
  return fs.readFileSync(path.join(DECOMPILED, name), 'utf8');
}

test('r=83 bf.D/bf.t 在客户端只有解析器写入（无玩家/命令写入路径）', (t) => {
  if (!HAS_JAVA) return t.skip('decompiled/*.java 未检出');
  const ai = read('ai.java');
  const bi = read('bi.java');

  // 唯一赋值点：r=83 解析器
  const dWrites = [...ai.matchAll(/bf2\.D\s*=\s*([^;]+);/g)].map(m => m[1].trim());
  const tWrites = [...ai.matchAll(/bf2\.t\s*=\s*([^;]+);/g)].map(m => m[1].trim());
  assert.deepEqual(dWrites, ['((DataInputStream)object).readByte()'], 'D 只能从 r=83 响应读入');
  assert.deepEqual(tWrites, ['((DataInputStream)object).readInt()'], 't 只能从 r=83 响应读入');

  // 其他文件不得给 bf 的 D/t 赋值
  for (const f of fs.readdirSync(DECOMPILED)) {
    if (!f.endsWith('.java') || f === 'ai.java') continue;
    const src = fs.readFileSync(path.join(DECOMPILED, f), 'utf8');
    assert.ok(!/bf[0-9]*\.D\s*=/.test(src), `${f} 不应写 bf.D`);
    assert.ok(!/bf[0-9]*\.t\s*=/.test(src), `${f} 不应写 bf.t`);
  }

  // 唯一读取点：国家总览的两行文本
  assert.equal((bi.match(/bf2\.D\b/g) || []).length, 1, 'D 只有国家总览读取');
  assert.equal((bi.match(/bf2\.t\b/g) || []).length, 1, 't 只有国家总览读取');

  // 客户端国家命令表没有等级/声望写入（strings 353-373 的已知集合）
  const strings = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'src', 'game-strings.json'), 'utf8'));
  const cmds = strings.filter(x => Array.isArray(x) && typeof x[1] === 'string' && x[1].startsWith('xcountry'))
    .map(x => x[1]);
  assert.deepEqual(cmds.sort(), [
    'xcountryaccept', 'xcountrybuild ', 'xcountrybuilingremove ', 'xcountrycreate ',
    'xcountrydegraderank', 'xcountrydismiss', 'xcountryjoin ', 'xcountrykick',
    'xcountryleave', 'xcountrymodify enterFee ', 'xcountrymodify msg',
    'xcountrymodify taxRate ', 'xcountryupgrade ', 'xcountryupgraderank',
  ].sort(), '国家命令只有官阶/建筑/文本，没有等级或声望');
});

test('r=94 客户端没有竞价请求（bid/buyout 是服务端扩展）', (t) => {
  if (!HAS_JAVA) return t.skip('decompiled/*.java 未检出');
  const bi = read('bi.java');
  const ops = [...bi.matchAll(/ai\.d\(\(byte\)(\d+)/g)].map(m => Number(m[1]));
  assert.ok(ops.length > 0);
  assert.deepEqual([...new Set(ops)].sort(), [1, 2, 3, 4],
    '客户端只发 op=1 买/2 撤单/3 供货/4 撤求购，没有 op=5/6 竞价');
});

test('农场命令只有 7 条，且没有建造/保护时长参数', (t) => {
  if (!HAS_JAVA) return t.skip('decompiled/*.java 未检出');
  const bi = read('bi.java');
  const cmds = [...new Set([...bi.matchAll(/"(xfarm[a-z]+)/g)].map(m => m[1]))].sort();
  assert.deepEqual(cmds, [
    'xfarmcreate', 'xfarmdelete', 'xfarmguarder', 'xfarmharvest',
    'xfarmproduce', 'xfarmsteal', 'xfarmupgrade',
  ], '农场命令集合');
  assert.match(bi, /"xfarmproduce "\s*\+\s*cs2\.a\s*\+\s*" "\s*\+\s*cs2\.h\s*\+\s*" "\s*\+\s*cs2\.i\s*\+\s*" "\s*\+\s*cs2\.j/,
    'produce 只有 槽位/工人/两个整型，没有时长');
});