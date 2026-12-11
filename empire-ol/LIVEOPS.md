# 运营系统 API（商店 / 任务 / 邮件 / 社交 / 竞技 / 拍卖 / 账号 / GM）

与 J2ME 的 `/m/h` 协议并存。新 Web/WS 客户端、GM 后台、客服工具统一走
`/api/*` JSON 接口。所有玩家作用域接口需要 `Authorization: Bearer <token>`
（token 从 `POST /api/auth/login` 获取），且只能操作 token 所属账号下的角色；
`admin` / `cs` 角色可以越权。

错误统一为 `{ "ok": false, "error": "..." }`，HTTP 状态码表达语义：
`400` 参数/业务错误，`401` 未登录，`403` 无权限，`404` 不存在，`429` 限流。

## 账号

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/login` | `{un,pwd}` → `{token,uid,role,players}` |
| POST | `/api/auth/logout` | 撤销当前 token |
| POST | `/api/auth/forgot` | `{un}` → 生成 15 分钟一次性验证码；`EMPIRE_SHOW_RESET_CODE=1` 时响应带 `code`（仅开发） |
| POST | `/api/auth/reset` | `{un,code,pwd}` 重置密码 |
| GET | `/api/me` | 当前 token 的账号/角色 |
| POST | `/api/account/password` | `{un?,oldPwd,newPwd}` 改密（会轮换会话 key） |
| POST | `/api/account/rename` | `{pid,name}` 角色改名 |
| POST | `/api/account/delete` | `{pid}` 删除自己的角色 |

J2ME 侧：`r64` 删角（需 `un/key`）、`r68 op=1` 改密 / `op=2` 改名。

## 经济与商店

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/shop?pid=&map=` | 商店列表（含玩家持有数） |
| POST | `/api/shop/buy` | `{pid,defId,count,map?,ref?}`；同 `ref` 幂等 |
| POST | `/api/shop/sell` | `{pid,defId,count,map?,ref?}`；50% 回收价 |
| GET | `/api/ledger?pid=&limit=` | 金币余额 + 最近账本 |

金币一律经 `economy.js` 记账；战斗、任务、邮件、拍卖、GM 发放都写 `goldLedger`。
J2ME 侧：`r80` 列表，`r94 op=1` 买 / `op=2` 卖 / `op=4` 拍卖撤单。

## 任务

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/quests?pid=` | 全部任务及状态 `available/active/done/claimed` |
| POST | `/api/quests/accept` | `{pid,id}` |
| POST | `/api/quests/claim` | `{pid,id}`，必须 `done`；奖励幂等 |

内置任务：1001 初次狩猎、1002 山贼清剿、1003 备药、1004 野猪威胁。
`r33` PvE 胜利时按怪物定义 id 自动推进击杀任务，掉落入包时推进收集任务。
J2ME 侧：`r107` 返回真实任务列表。

## 邮件

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/mail?pid=` | 收件箱 |
| POST | `/api/mail/read` | `{pid,id}` |
| POST | `/api/mail/claim` | `{pid,id}` 领取附件（金币+物品），幂等 |
| POST | `/api/mail/send` | `{pid,title,body,gold?,items?,fromPid?}`；玩家发附件需 `fromPid` 且从该角色扣除 |

J2ME 侧：`r47` 邮件列表。

## 好友 / 公会 / 国家

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/friends?pid=` | 好友列表 |
| POST | `/api/friends/add` | `{pid,targetPid}` |
| POST | `/api/friends/remove` | `{pid,targetPid}` |
| GET | `/api/guilds` | 公会列表 |
| POST | `/api/guilds/create` | `{pid,name}` |
| POST | `/api/guilds/join` | `{pid,guildId}` |
| POST | `/api/guilds/leave` | `{pid}` |
| GET | `/api/nations` | 国家列表 |
| POST | `/api/nations/create` | `{pid,name}` |
| POST | `/api/nations/join` | `{pid,nationId}` |
| POST | `/api/nations/leave` | `{pid}` |

J2ME 侧：`r45/46` 好友（原雇佣兵窗口）；`r83/r84/r85` 国家文本/成员/成员列表。

## 宠物 / 竞技场 / 拍卖 / 宝石

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/pets?pid=` | 宠物列表 + 图鉴 |
| POST | `/api/pets/adopt` | `{pid,defId,name?}`，最多 5 只 |
| POST | `/api/pets/active` | `{pid,petId}` 出战 |
| POST | `/api/pets/feed` | `{pid,petId,gold?}` 金币换经验 |
| GET | `/api/arena?pid=&limit=` | 队列 + 积分榜 + 我的排名 |
| POST | `/api/arena/queue` | `{pid}` 排队并尝试匹配（等级 ±5） |
| POST | `/api/arena/leave` | `{pid}` 退出队列 |
| GET | `/api/rank?limit=` | 积分榜 |
| GET | `/api/auction?status=open` | 挂单列表 |
| POST | `/api/auction/sell` | `{pid,defId,count,price}` |
| POST | `/api/auction/buy` | `{pid,listingId}`；5% 交易税 |
| POST | `/api/auction/cancel` | `{pid,listingId}` 退回物品 |
| GET | `/api/gems?pid=` | 宝石库存 |
| POST | `/api/gems/combine` | `{pid,type,level}`；3 颗同级 → 1 颗高一级 |

PvP 结算（`r35` 开局 + `r30/36` 回合 + `r33` 结束）服务端权威：胜方 +10 积分，
负方 +2，金币走账本。J2ME 侧：`r43/r44` 宠物、`r48/r49/r52` 排行/竞技场、
`r95` 拍卖、`r96` 宝石。

## 工单

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| POST | `/api/tickets/create` | 玩家 | `{pid,title,body}` |
| GET | `/api/tickets?status=` | 玩家/客服 | 玩家只看自己的 |
| POST | `/api/tickets/reply` | 玩家/客服 | `{id,text}`；`by=player` 时置回 `open` |
| GET | `/api/admin/tickets?pid=&status=` | admin/cs | 全部工单 |
| POST | `/api/admin/tickets/reply` | admin/cs | `{id,text}` |
| POST | `/api/admin/tickets/close` | admin/cs | `{id}` |

## GM / 客服后台

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/overview` | 玩家数/在线/liveops 统计/金币总量 |
| GET | `/api/admin/players?q=&page=` | 玩家分页检索（已有） |
| GET | `/api/admin/player?pid=` | 角色 + 账号状态 + 账本尾部 + 快照 |
| POST | `/api/admin/ban` | `{pid,banned,reason?}` 封禁/解封 |
| POST | `/api/admin/grant` | `{pid,gold?,items?,reason?}`；发放前自动快照 |
| POST | `/api/admin/mail` | `{pid,title,body,gold?,items?}` 补偿邮件 |
| POST | `/api/admin/snapshot` | `{pid}` 手动快照（每角色保留 20 份） |
| GET | `/api/admin/snapshots?pid=` | 快照列表 |
| POST | `/api/admin/rollback` | `{pid,snapshotId?}` 回滚到快照 |
| GET | `/api/admin/audit?limit=` | 审计日志（最近 2000 条） |
| POST | `/api/admin/broadcast` | `{channel,text}` WS 广播（已有） |

封禁会在登录（`-115`）和 `requirePlayer` 守卫处生效；已有 token 也会被后续
游戏请求拒绝。管理操作写 `liveops.state.audit`，便于追责与回滚。

## 数据与扩展

- `liveops.json`：公会/国家/拍卖/工单/找回码/快照/审计。
- 角色自身数据仍在 `accounts/players`（JSON 或 PostgreSQL JSONB）。
- 多实例部署前需要把 liveops 集合拆到 PG/Redis，并给拍卖/竞技场队列加锁。
- 找回验证码目前只生成并返回（开发模式），生产要接短信/邮件网关。
