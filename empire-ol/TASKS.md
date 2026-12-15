# 逆向对接任务清单（主树）

> 目标：找出「客户端会读、服务端没接/字段错位」的项并完成；反复扫描，直到不再发现可证据化的新任务。
> 每条任务都必须有客户端读取点（`decompiled/*.java:行号`）或真机/HTTP 证据；无数据源的项记录结论后不再重复开任务。

## 状态说明

- ✅ 已完成：已接线 + 回归测试 + HTTP/字节消费验证
- 📝 已结论：审计后确认无数据源或语义由客户端本地决定，保持原值并记录
- 🔍 待审计：尚未逐字段对照客户端解析器

## 待审计（开放任务）

| # | 窗口 | 客户端解析器 | 备注 |
|---|---|---|---|
| — | （无） | — | 待审计清单已清空，见下方「已审计无缺口」与「无源确认」 |

## 已审计无缺口（逐字段对照完成）

| 窗口 | 解析器 | 结论 |
|---|---|---|
| r=26 世界战争列表 | `ai.c(byte[]) @ ai.java:3919` | 18 个字段全部接线：a/b/c/d/e/f/g/h/i/j..o/p/q + 尾部 bc；明细窗 `ad.java` 用 d/e/h/f-g/j..o/i/q:p，均有真实来源 |
| r=30/36 战斗回合 | `ai.m(byte[]) @ ai.java:4835` | `[head][round][bid][seconds][aA] + ai.o(i16 n + n×12B + n×UTF) + 1B + ai.u` 与 `battleRoundResponse` 一致 |
| r=33 战斗结算 | `ai.h(byte[]) @ ai.java:5411` | status/int/by2/s3/exp/gold/命令块/背包/尾部标记与 `battleEndResponse` 一致（尾部 n5=0 分支正确） |
| r=45/46 佣兵 | `ai.e/@2262 → ai.a(dis,Vector)`、`ai.d/@2235`、`ai.c/@2194` | `bvEntity`/`simplePlayerListResponse`/`mercenaryDetailResponse` 字段顺序一致 |
| r=51/52 家园/温泉/排行 | `ai.m/@2951`、`ai.l/@2951` | `arenaDetailResponse`（bt：k/a/b/c/d/j/e..i）与 `rankListResponse` 一致 |
| r=23 任务/怪物图鉴 | `ai.s(byte[],Vector) @ ai.java:4080` | by3 + head[3] + `l.a(dis,by3,false)` 行与 `list23Response` 一致 |
| r=24 图鉴详情 | `ai.t(byte[]) @ ai.java:4109` + `l.a(dis,by3,true) @ l.java:31` | by3=0：b/d/k/c/e/f/g/l + i16 图片长度（0=无图）；by3=1：b/d/k/c/e/h/i/j；`list24Response` 一致 |
| r=56 排行分类 | `ai.e(byte[]) @ ai.java:4129` | `[56][i16 count][(u8 code, UTF name)]` 与 `stringTableResponse` 一致；code 由内容定义并被 r=55 直接使用 |
| r=76/108 商店 | `ai.d(byte[]) @ ai.java:4027` | `ai.k(code)` 分类：4000..4499→r=76、4500..4899→r=108；`cb` 行 aj..au 与解析器一致；三段价 as/at/au + 材料 aj/al×3 全部接线，购买一次扣三币并消耗材料（§134） |
| r=83 mode2/mode3 | `ai.a(dis,bf) @ ai.java:4918/3715` | mode2：L(slot/type/level/remaining) + M(type/level/金/银/铜/铁/木/石/time/reqType/reqLevel)，`nationBuildingResponse` 一致；mode3：5×UTF 与 `nationTextResponse` 一致 |
| r=21 工单/指令 | `ai.e(byte[],StringBuffer) @ ai.java:4638` | status<0 → UTF 提示；否则 i16 命令数 + n×12B；`combatCommandResponse([])` 返回 10 → 客户端关窗提示。att 30B = cf 的 l..q/g/h/k（金/银/铜/附件），服务端解码成摘要 |
| r=63 创建角色 | `ai.E @ ai.java:5688` | `[63][i16 status][i32 pid][UTF name][i32 bz][i32 bA][u8 look][u8 level]`；错误码 -105/-111/-107 均带 UTF |
| r=48 赛况/排行对 | `ai.i(byte[],Vector) @ ai.java:2433` | `[48][i16][u8 轮次][u8 n] + (i32 比赛id,UTF 左方,i32 右方id,UTF 右方)`；`match=<赛事 id>` → 比武对阵（§132），无 match 时回排行对 |
| r=47 比武大会 | `ai.j(byte[],Vector) @ ai.java:2468` | aq 行全部接线（赛事 id/开赛/截止/等级/人数/报名费/奖项/报名数）；`xapplymatch <赛事 id>` 报名扣费、结算 40%/20%、人数不足退款（§132） |
| r=54 区服登录 | `ai.g(byte[]) @ ai.java:4280` | `[54][i16 status][UTF au] + ai.d(dis)`（id/name/bz/bA/by/look/level/bf），`zoneLoginResponse` 一致 |
| r=59 服务器列表 | `ai.o(byte[]) @ ai.java:5611` | `[59][u8 count][(UTF name, UTF addr, UTF extra)]`，`handleServerList` 一致（addr 不带 http://） |
| r=57 版本校验 | `ai.i(byte[]) @ ai.java:4337` | `[57][i16 0][UTF bb][UTF 丢弃][UTF bc]` 与 `versionCheckResponse` 一致 |
| r=58 会话校验 | `ai.v(byte[],Vector) @ ai.java:4370` | `[58][i16 status][bool,bool,UTF,UTF]` 与 `sessionCheckResponse` 一致 |
| r=81 物品使用 | `ai.u(byte[],Vector) @ ai.java:4185` | status 位即条数 + n×bu，与 `itemUseResponse` 一致 |
| r=64 删除角色 | `ai.F @ ai.java:5723` | status<0 → UTF；成功 `i32 pid` 供客户端从角色列表移除；越权被守卫回 -111 |
| r=65 主登录 | `ai.j(byte[]) @ ai.java:4395` | status=0 → 客户端返回 11（进入场景）；<0 弹错；服务端 `ok(...,0,65)` |
| r=66 / r=67 登录上报 | `ai.f(byte[]) @ ai.java:4206` | 成功解 loginFull 段；-2/-45 特殊分支在本服未使用（无数据源） |
| r=68 账号操作 | `ai.h(byte[]) @ ai.java:4299` | `[68][u8 op][i16 status][UTF value]`；op=1/2/4 均正确回显；错误码 -104/-105/-106/-107/-111 |
| r=107 任务/成就 | `ai.o @ ai.java:3750` | 富行/短行 + page×10 分页；领取后 listRows 过滤已领取（HTTP 6→5） |
| r=105 status1/2/3 | `ai.p(byte[],Vector) @ ai.java:3798` | status2：csRecord 全字段（升级需求 u=等级×100、v/ w 道具）；status3：详情 a/b/c/g/h/i/k/j/l/o/e/f/d/biE/biH；`d`=Harvest protection 无模型保持 0，建筑状态 2（建造中）无模型；农场偷菜 `xfarmsteal` 端到端已验证（§135） |
| 国战/竞技/公会串行 | `declareWar/advanceWars`、`r=35/r=33`、`social.*` | 宣战→25h 自动结算（战利品 100、据点易主）、竞技积分 10/2→12/12、公会捐献/研究/仓库存取全部 HTTP 通过（§135、e2e-flows.test.js） |
| r=93 搜索/分页 | `ai.a(Vector,byte[]) @ ai.java:6377` | type=1 我的寄售 / type=2 名称搜索 / type=3 四字节过滤；page×SIZE=30 分页；status 1/2 选窗口 |
| r=94 拍卖动作 | `ai.q(byte[]) @ ai.java:6408` | op=1 买挂单 / op=2 撤挂单 / op=3 向求购单供货（cnt+背包槽，部分成交）/ op=4 撤销求购（回 n3）；`action` 1/2/3/4 与客户端文案一致（§134） |
| r=95 拍卖/分页 | `ai.G @ ai.java:6458` | kind 0/1/2 三种 UTF 分支；page×15 分页；a/h/d/e/f/g 行字段一致 |
| r=87 充值档位 | `ai.D @ ai.java:5587` | 语义=充值档位；`-100` 说明行/配置档位按 type 下发；外部 wappay 到账无回调协议（§133）；**兑换码到账已实现并 HTTP 验证**（`xcoupon`，§139） |
| r=88/89 国战 | `ai.a @ ai.java:1648`、`ai.m @ ai.java:1642` | r=88 `df=<国家数字 id>&m1=<金>&m2=<银>` = 宣战+储备；r=89 `war=<warId>` = 守方应战并支付同额储备；结算 2R/5%+拆建筑/守方胜拿攻方储备（§136） |
| r=90/107 | 见 PROTOCOL §119 | 结构逐字段一致；r=90 节点坐标/等级区间已加回归 |

## 已结论（无数据源 / 客户端本地决定）

| 项 | 结论 | 证据 |
|---|---|---|
| r=83 `t` 国家声望 | 全客户端无计算公式/写入点，保持 0 | PROTOCOL §98/§106/§137 |
| r=83 `D` 国家等级 | 客户端有读取点，但没有国家升级动作/公式；保持 1 | PROTOCOL §137 |
| r=83 `e/f/g` 入境费 | 客户端三币显示；命令只有 `enterFee` 一个金额，银/铜恒 0 | PROTOCOL §137 |
| 客户端 x 命令全量 | 94 条中推送类 27 条；其余请求全部有 case；新增逐条 handled 回归 | PROTOCOL §139 + xcommands-coverage.test.js |
| 兑换码到账 | `xcoupon` 金币+物品+次数/过期/每人一次；HTTP +500 金、二次兑换被拒 | PROTOCOL §139 |
| 心跳任务/背包命令 | 12B 记录必须 `compressCeRecord` 成 ce.d 压缩流，否则客户端整批丢命令 | PROTOCOL §138/§140 + heartbeat-cmd-codec.test.js |
| 国战储备银 | `reserveSilver` 已存储/扣款；r=83 r/s、r=26 j/k、r=25 k 全部接线 | PROTOCOL §140 |
| r=51 家园升级费用/时间 | 客户端 bt 读取四项；命令无参数、原服数值无来源 → 金价即时升级，其余 0 | PROTOCOL §140 |
| r=83 t/D | 静态证明仅解析器写（ai.java:4939/4952）；已持久化 level/rep + 后台 meta 写入口，r=83 下发 | PROTOCOL §146 |
| r=105 d/状态2 | 状态2=成熟可收获（字符串971）；d=守卫剩余秒（字符串1295/1304） | PROTOCOL §146 |
| r=93 三币种 | 挂单存单价金/银/铜，r=93 回 ab/ac/ad + 税率 5；购买按三币种+税结算 | PROTOCOL §144 + auction-in-game.test.js |
| 路由总审计 | 客户端 65 条 r= 字面量全部注册；服务端 67 条（r33/r79 动态）；x 命令 63 条全覆盖 | PROTOCOL §145 |
| 机器证据审计 | client-evidence-audit + route-coverage：bf.D/t 只读、无竞价请求、x 命令全覆盖 | PROTOCOL §147 |
| 字段台账 | field-ledger：67 路由 handler、129 builder、PROTOCOL §2 32 解析器逐字段行号校验 | PROTOCOL §149 |
| 原版素材注入 | EMPIRE_WORLD_MAP_PNG/ICON_PNG 可替换生成图，无需改码 | PROTOCOL §147 |
| 原版资产考古 | jar/APK/域名/GitHub/Web 均无原服源码或世界地图素材，记录于 ARCHAEOLOGY.md | PROTOCOL §148 |
| 最终无源项 | wappay 回调 / 照片 WAP 外部依赖；r83 计算源/原版地图素材需原服资产 | PROTOCOL §145-§148 |
| 世界状态 ce18 | 实体 Y/Z/aa/ac/ad/ae + 心跳 type18 全链路；客户端无申请入口，后台 `/api/admin/status` 为唯一写入源；解毒草清 debuff | PROTOCOL §141 + world-status.test.js |
| 农场点发放 | `farm.grantPoints` + `/api/admin/farm/points`（正数/100 万封顶/审计），守卫走真实 xfarmguarder | PROTOCOL §141 |
| r=30/36 记录 70/71 | e/f/g/h/i/j/k 与暴击位按 ce.b/ab.a 解码回归 | PROTOCOL §141 + battle-round-wire.test.js |
| r=90 世界地图连线 | `placements.portals[].targetMapId` → aj.a 线段（端点=地图节点坐标） | PROTOCOL §142 + protocol.test.js |
| r=92 上架回包 | 成功返回 2 + ce14 e=9 背包槽增量；修复物品不消失/二次上架失败 | PROTOCOL §142 + auction-in-game.test.js |
| 「r=40 照片」 | 实为外部 WAP `lkt/bbs/myalbum.do`（bi.java:16359-16366），非 J2ME 协议；r=40 是好友/黑名单/同任务/婚礼邀请 | PROTOCOL §142 |
| r=85 批准入国 | `xcountryaccept` 后回写 nationId；HTTP r85 rank7 清空、bI 7→1 | PROTOCOL §138 |
| r=84 `z/A` 宣战最低储备 | 语义=最低储备（低于 z 且低于 A → 客户端报错）；数值无客户端常量，服务端配 0 | PROTOCOL §106/§136 |
| r=40 type=7「照片」组 `0x2/0x1` | 无自定义头像/照片字段（造型只有 face 0..3） | PROTOCOL §117 |
| r=90 `aj.a` 道路连线 | 内容无 portals/links，无数据源 | PROTOCOL §119 |
| r=85 排序方向 4/5 | 已实现：最后登录 / 入国时间（createdAt） | PROTOCOL §118 |
| r=92 `by2` 成功动作值 | 无抓包证据，保持 0/空 msg | PROTOCOL §113 |
| r=105 status3 `biE/biHSeconds` | 农场窗口无读取点，保持 0 | PROTOCOL §108 补 |

## 已完成（本轮之前的主要批次）

- 造型/商城/背包/佣兵/国战/锻造/摆摊/附魔/合成/宠物/据点/仓库/任务/称号/农场/商店/拍卖/宝石
- r=83 mode1 全字段、r=84 国家列表（国力/战功/建筑筛选）、r=85 成员+申请人(bI=7)+官阶+排序、r=40 社交列表+搜索位图
- r=94 `n3` 回显、r=96 宝石合成、r=22 `q` 回显、r=90 世界地图节点字段
- 详见 `PROTOCOL.md` §1–§120 与 `PROGRESS.md`

## 退出条件

1. 上表「待审计」全部逐字段核对完毕；
2. 每个读取点要么有服务端数据源并配回归测试，要么在 `PROTOCOL.md` 记录无数据源结论；
3. 全量测试通过（含 `wsGateway`），容器重建后 `healthz ok=true`。
## 无源确认（最终复核，2026-12-15）

以下项已逐条复核，确认没有可证据化的服务端数据源或公式，保持默认值并记录：

| 项 | 复核结论 | 证据 |
|---|---|---|
| r=83 `t` 国家声望 | 客户端只显示，无写入/公式；服务端 n.rep 无写入点 | PROTOCOL §98/§106/§137 |
| r=83 `D` 国家等级 | 无国家升级动作；保持 1 | PROTOCOL §137 |
| r=84 `z/A` 宣战最低储备 | 语义=最低储备；数值无客户端常量，服务端配 0 | PROTOCOL §106/§136 |
| r=40 type=7 照片组 `0x2/0x1` | 创角选项只有 种族/性别/造型/职业，无「照片」字段 | PROTOCOL §117 |
| r=90 `aj.a` 道路连线 | v2 内容 portals 总数为 0，无连线数据 | `world.v2.json` + PROTOCOL §119 |
| r=92 `by2` 成功动作值 | 无抓包可证原服成功码，保持 0/空 msg | PROTOCOL §113 |
| r=105 `d` Harvest protection / 状态 2 | 客户端只展示 `cs.d`/`g=2`，没有任何命令/时长参数可设置；保持 0 与 0/1 状态 | `cs.java:36-68/204`、`bn.java:12`、PROTOCOL §139 |
| 婚礼祝福限时增益 | 客户端只发 `xhome_bless`、只显示祝福人数；无效果字段/读取点 | PROTOCOL §130 |

## 主任务状态

- 待审计窗口：**0**
- 无源项：全部记录（上表）
- 回归：878 条（877 通过 + 1 PG 跳过）
- 结论：本轮循环未再发现新的可证据化任务；后续若出现新真机抓包/内容数据，再按同一流程开新任务。
