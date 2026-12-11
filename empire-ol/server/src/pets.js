// 宠物：最小数据模型（领养/查看/喂养/出战）。
//
// player.pets: [{ id, defId, name, level, exp, hp, maxHp, mp, maxMp, atk, def, speed }]
// player.activePetId
import { spendGold, goldOf } from './economy.js';

const PET_DEFS = [
  { defId: 9001, name: '荒野幼狼', baseHp: 60, baseMp: 10, atk: 8, def: 3, speed: 100 },
  { defId: 9002, name: '小山贼', baseHp: 80, baseMp: 5, atk: 10, def: 4, speed: 95 },
  { defId: 9003, name: '野猪崽', baseHp: 100, baseMp: 0, atk: 12, def: 6, speed: 90 },
];

let seq = 0;
function nextId() {
  seq = (seq + 1) % 1_000_000;
  return `pet_${Date.now().toString(36)}_${seq.toString(36)}`;
}

export function petDefs() {
  return PET_DEFS.map(x => ({ ...x }));
}

function box(player) {
  if (!Array.isArray(player.pets)) player.pets = [];
  return player.pets;
}

export function list(player) {
  return box(player).map(p => ({ ...p }));
}

export function activeOf(player) {
  return box(player).find(p => String(p.id) === String(player.activePetId)) || null;
}

export function adopt(player, defId = PET_DEFS[0].defId, name = '') {
  const def = PET_DEFS.find(x => Number(x.defId) === Number(defId));
  if (!def) return { ok: false, reason: 'unknown_pet' };
  const list0 = box(player);
  if (list0.length >= 5) return { ok: false, reason: 'pet_limit' };
  const pet = {
    id: nextId(), defId: def.defId, name: String(name || def.name).slice(0, 16),
    level: 1, exp: 0,
    hp: def.baseHp, maxHp: def.baseHp,
    mp: def.baseMp, maxMp: def.baseMp,
    atk: def.atk, def: def.def, speed: def.speed,
    createdAt: Date.now(),
  };
  list0.push(pet);
  if (!player.activePetId) player.activePetId = pet.id;
  return { ok: true, pet };
}

export function setActive(player, petId) {
  const pet = box(player).find(p => String(p.id) === String(petId));
  if (!pet) return { ok: false, reason: 'not_found' };
  player.activePetId = pet.id;
  return { ok: true, pet };
}

/** 喂养：花金币换经验，升级加属性。 */
export function feed(player, petId, { gold = 20 } = {}) {
  const pet = box(player).find(p => String(p.id) === String(petId));
  if (!pet) return { ok: false, reason: 'not_found' };
  const cost = Math.max(1, Math.trunc(Number(gold) || 20));
  const pay = spendGold(player, cost, { reason: 'pet_feed', ref: `pet_feed:${pet.id}:${Date.now()}` });
  if (!pay.ok) return { ok: false, reason: pay.reason, balance: goldOf(player) };
  pet.exp = (Number(pet.exp) || 0) + cost;
  while (pet.exp >= pet.level * 100) {
    pet.exp -= pet.level * 100;
    pet.level += 1;
    pet.maxHp += 10; pet.hp = pet.maxHp;
    pet.maxMp += 2; pet.mp = pet.maxMp;
    pet.atk += 2; pet.def += 1;
  }
  return { ok: true, pet: { ...pet }, gold: goldOf(player) };
}

/** r=43/44 的 bvDetailEntity 字段映射。 */
export function toDetail(player, pet) {
  const p = pet || activeOf(player) || box(player)[0] || null;
  if (!p) return null;
  return {
    id: 0, name: p.name, level: p.level,
    hp: p.hp, maxHp: p.maxHp, mp: p.mp, maxMp: p.maxMp,
    atk: p.atk, def: p.def, speed: p.speed,
    exp: p.exp || 0,
    bj: 2,
    owner: player.id,
  };
}
