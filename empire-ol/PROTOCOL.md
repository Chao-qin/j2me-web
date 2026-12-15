# Empire OL 完整协议规格（穷尽版）

> 自动生成：`decompiled/ai.java` 全部 `"r=NN"` 构造点 + `bi.b(byte[])` 响应分发 + 全部 `ai.X(byte[])` 解析器。
> 证据定位 `ai.java:<行号>`；细节见 `MANIFEST.md`、`analysis/protocol-commands.md`。

## 一、请求命令全表（65 个）

参数来源：`ai.g.bk`=角色pid `av.bm`=uid `av.bn`=session key `aJ`=mapId `bo`=tick `K`=角色id `av.d(x)`=hex编码。

| r | 行号 | 方法 | 请求参数（来源） | 响应解析器 | 服务端 |
|---|---|---|---|---|---|
| 12 | :5966 | ai.Q() | `pid`=K, `map`=aJ, `d`=string2, `t`=n2, `msg`=string | `ai.k()` :6333 | ✅ |
| 13 | :1837 | ai.a | `pid`=K, `pwd`, `b`=n2, `map`=aJ, `t`=bo, `rs`, `d`=string | `ai.n()` :5068 | ✅ |
| 15 | :1958 | ai.b | `pid`=ai.g.bk, `d`=string, `map`=ai.D.b, `t`=bo, `up`=bl, `a`=by2, `b`=ai.a() | — | fallback |
| 18 | :6132 | ai.R | `pid`=K, `d`=ce.a(true), `t`=bo | — | fallback |
| 20 | :1937 | ai.a | `pid`=ai.g.bk, `page`=n2, `psize`, `id`=n3, `type`=by2, `sl`=string | — | fallback |
| 21 | :1928 | ai.Q() | `pid`, `att`, `msg` | — | fallback |
| 22 | :1995 | ai.b | `pid`=ai.g.bk, `op`=by2, `id`=n2 | — | fallback |
| 23 | :1631 | ai.a | `pid`=ai.g.bk, `page`=n2, `psize`, `type`=by2, `stype`=by3, `value`=by4 | `ai.s()` :4080 | fallback |
| 24 | :1637 | ai.a | `pid`=ai.g.bk, `type`=by2, `bookid`=n2 | `ai.t()` :4109 | fallback |
| 25 | :1610 | ai.t | `pid`=ai.g.bk | `ai.q()` :6408 | ✅ |
| 26 | :1616 | ai.u | `pid`=ai.g.bk | `ai.c()` :4170 | ✅ |
| 27 | :1622 | ai.a | `pid`=ai.g.bk, `type`=by2, `wmap`=n2, `warDate`=string | `ai.r()` :3961 | fallback |
| 28 | :1601 | ai.a | `pid`=ai.g.bk, `type`=by2, `pwd`=string | `ai.b()` :6314 | fallback |
| 30 | :2032 | ai.a | `bid`, `pid`=K, `rnd`, `p`, `msg`=ai.h(aP) | — | fallback |
| 35 | :2014 | ai.b | `pid`=K, `tid`=n2, `map`=aJ, `t`=bo, `b`=ai.a(), `d`=string, `msg`=ai.h(aP) | — | fallback |
| 36 | :2025 | ai.a | `bid`, `pid`=K, `rnd`, `msg`=ai.h(aP) | — | fallback |
| 40 | :1883 | ai.a | `pid`=ai.g.bk, `type`=by2, `sort`, `page`=by4, `psize`, `f`=n2 | — | fallback |
| 41 | :2106 | ai.r | `pid`=ai.g.bk, `tid`=n2 | — | fallback |
| 42 | :1952 | ai.q | `pid`=ai.g.bk, `store`=n2 | — | fallback |
| 43 | :2141 | ai.e | `pid`=K, `petid`=n3, `tid`=n2, `match`=n2 | — | fallback |
| 44 | :2511 | ai.b | `pid`=K, `type`=n4 | — | fallback |
| 45 | :2167 | ai.a | `pid`=ai.g.bk, `type`=by4, `sort`=n2, `page`=by2, `psize`, `f`=n3 | — | fallback |
| 46 | :2184 | ai.t | `pid`=ai.g.bk, `sid`=n2, `type` | — | fallback |
| 47 | :2151 | ai.A | `pid`=K | — | fallback |
| 48 | :2146 | ai.s | `pid`=K, `match`=n2 | — | fallback |
| 49 | :2936 | ai.H | `pid`=ai.g.bk | — | fallback |
| 50 | :2161 | ai.c | `type`=by2, `mapid`=n2, `pid`=K, `page`=n3 | — | fallback |
| 51 | :2942 | ai.a | `type`=by2, `pid`=ai.g.bk | — | fallback |
| 52 | :2947 | ai.I | `pid`=ai.g.bk | — | fallback |
| 54 | :1673 | ai.c | `uid`=av.bm, `pwd`=ad, `zone`=string, `cp`=O, `rop`, `s`=bZ, `v`, `lan`, `scc`=Q | — | fallback |
| 55 | :1888 | ai.b | `pid`=ai.g.bk, `type`=by2, `sort`, `page`=by4, `psize`, `f` | — | fallback |
| 56 | :2136 | ai.z | `pid`=K, `petid`=n3, `tid`=n2 | `ai.d()` :4415 | ✅ |
| 57 | :4333 | ai.L | `v`, `lan` | — | fallback |
| 58 | :4366 | ai.M | `lan`, `v`, `uid`=av.bm | — | fallback |
| 59 | :2121 | ai.y | `v`, `lan`, `scc`=Q, `hs`=R, `page`=n3, `cid`=n2, `pid`=K, `rank`=n4, `level`=n5 | `ai.o()` :5611 | ✅ |
| 60 | :1661 | ai.v | `un`=ac, `pwd`=ad, `cp`=O, `rop`, `v`, `lan`, `scc`=Q, `hs`=R | `ai.f()` :4670 | ✅ |
| 63 | :1985 | ai.x | `uid`=av.bm, `un`=ac, `cn`=string, `cp`=O, `d`=av.d(byArray2), `lan`, `pid`=n2, `key`=av.bn, `pwd`=string | `ai.E()` :5688 | ✅ |
| 64 | :1990 | ai.a | `lan`, `pid`=n2, `key`=av.bn, `un`=ac, `pwd`=string, `op`=by2, `id`=n2 | — | fallback |
| 65 | :1679 | ai.w | `uid`=av.bm, `pid`=K, `pwd`, `v`, `hs`=R, `b`=n2, `cp`=O, `lan`, `scc`=Q, `ke`=aN | `ai.b()` :6314 | ✅ |
| 66 | :1667 | ai.a | `un`=string, `pwd`=string2, `cp`=O, `asno`=N, `rop`, `mob`=string3, `v`, `lan`, `scc`=Q, `hs`=R | — | fallback |
| 67 | :1969 | ai.a | `v`, `lan`, `scc`=Q, `hs`=R, `cp`=O, `rop`, `d`=av.d(byArray2) | — | fallback |
| 68 | :1687 | ai.a | `op`=by2, `pid`=n2, `key`=av.bn, `v`, `asno`=N, `un`=string, `oun`=ac, `pwd`=string3, `opwd`=ad, `cn`=string2, `acode`=string4 | `ai.h()` :5411 | fallback |
| 69 | :6309 | ai.S | `pid`=ai.g.bk | `ai.b()` :6314 | fallback |
| 76 | :4016 | ai.w | `pid`=ai.g.bk, `shop`=n2 | `ai.d()` :4415 | ✅ |
| 77 | :1942 | ai.d | `pid`=ai.g.bk, `sl`=string, `shop`=n2, `type` | — | fallback |
| 80 | :1947 | ai.p | `pid`=ai.g.bk, `shop`=n2, `type`, `store`=n2 | — | fallback |
| 81 | :1655 | ai.a | `pid`=ai.g.bk, `item`=av.b(nArray) | — | fallback |
| 83 | :2131 | ai.d | `type`=n2, `cid`=n3, `pid`=K | — | fallback |
| 84 | :2113 | ai.a | `pid`=ai.g.bk, `cid`=ai.g.bG, `page`=n2, `type`=n3, `v`, `lan`, `blg`=n4, `name`=av.d(av.a(string, true) | — | fallback |
| 85 | :2126 | ai.a | `page`=n3, `cid`=n2, `pid`=K, `rank`=n4, `level`=n5, `lan`, `type`=n2 | — | fallback |
| 87 | :2098 | ai.c | `pid`=ai.g.bk, `rmb`=n3, `type`=n2 | — | fallback |
| 88 | :1649 | ai.a | `pid`=ai.g.bk, `df`=n2 | — | fallback |
| 89 | :1643 | ai.m | `pid`=ai.g.bk, `war`=n2 | — | fallback |
| 90 | :1764 | ai.o | `pid`=K, `map`=n2, `type` | — | fallback |
| 91 | :1697 | ai.d | `pid`=K, `aid`=n2, `op`=by2 | — | fallback |
| 92 | :2548 | ai.a | `pid`=ai.g.bk, `sl`=string, `type`=by2, `itemid`=n3, `page`=n4, `psize` | — | fallback |
| 93 | :2558 | ai.a | `pid`=ai.g.bk, `type`=n2, `value`=n3, `page`=n4, `psize`, `name`=av.d(av.a(string, true) | — | fallback |
| 94 | :2566 | ai.d | `pid`=ai.g.bk, `op`=by2, `mid`=n2, `cnt`=n3 | — | fallback |
| 95 | :2553 | ai.b | `pid`=ai.g.bk, `type`=n2, `itemid`=n3, `page`=n4, `psize`, `value`=n3 | — | fallback |
| 96 | :2574 | ai.e | `pid`=ai.g.bk, `hid`=n2, `type`=by2, `map`=aJ, `shop`=n2, `b`=ai.a() | — | fallback |
| 97 | :2579 | ai.c | `pid`=ai.g.bk, `map`=aJ, `shop`=n2, `b`=ai.a(), `d`=string, `t`=bo | — | fallback |
| 98 | :2588 | ai.u | `pid`=ai.g.bk, `map`=aJ, `shop` | — | fallback |
| 105 | :1595 | ai.b | `pid`=ai.g.bk, `type`=by2, `pos`=n3, `tid`=n2 | — | fallback |
| 107 | :1589 | ai.a | `pid`=ai.g.bk, `type`=by2, `page`=n2, `psize` | — | fallback |
| 108 | :4022 | ai.x | `pid`=ai.g.bk, `shop`=n2 | `ai.d()` :4415 | ✅ |

## 二、响应解析器字节格式（逐字段）

格式：`[u8 type][i16 status]<字段序列>`；status<0 时字段为 UTF 错误消息。

| 解析器 | 行号 | 字段序列（读取类型 → 赋值目标） | 裸读取 |
|---|---|---|---|
| ai.r | :3961 | Short:s2 → UTF:av.bi → Byte:s2 → Short:n2 → Int:.a → UTF:bf2.b → Short:bf2.c → Short:bf2.i → UTF:stringArray[0] → UTF:stringArray2[1] → UTF:stringArray2[2] | 12 |
| ai.s | :4080 | Short:by2 → UTF:av.bi → Byte:by3 → Byte:nArray → Short:s2 → Short:s3 → Byte:n2 | 8 |
| ai.t | :4109 | Short:by2 → UTF:av.bi → Byte:by3 | 4 |
| ai.c | :4170 | Short:s2 → UTF:object | 3 |
| ai.u | :4185 | Short:n2 | 3 |
| ai.v | :4370 | Short:bl → UTF:string → Boolean:bl2 → Boolean:bl3 → UTF:string → UTF:object | 7 |
| ai.w | :4568 | Short:s2 → UTF:av.bi | 3 |
| ai.l | :4586 | Short:s2 → UTF:av.bi | 3 |
| ai.x | :4613 | Short:n2 → UTF:av.bi → Byte:n2 → Byte:.a → UTF:be2.c → Int:be2.b | 7 |
| ai.e | :4638 | Short:s2 → UTF:string → Short:n2 | 4 |
| ai.f | :4670 | Short:s2 → UTF:string → Int:q → Byte:by2 → Short:n3 → Byte:by3 | 7 |
| ai.g | :4729 | Int:n2 → Byte:u → Byte:n3 → Int:n4 → Int:n5 → Int:n6 | 8 |
| ai.y | :4788 | Short:s2 → UTF:av.bi → Byte:s2 → Byte:n2 | 5 |
| ai.m | :4835 | Byte:by3 → Int:n3 → Short:s2 → Byte:by2 | 6 |
| ai.z | :4876 | Byte:n2 → Short:s2 → UTF:av.bi → Int:n2 → Byte:by2 → Short:s3 → Short:s4 → Byte:by3 | 8 |
| ai.a | :5002 | Short:n3 → Int:.a → UTF:bf2.b → Int:bf2.i → Int:bf2.e → Int:bf2.f → Int:bf2.g → Byte:n2 → Byte:by2 → Int:B → Int:C → Int:z | 15 |
| ai.A | :5040 | Short:n2 → Int:J → Int:.bk → UTF:bx2.bl → Byte:bx2.bw → Byte:bx2.bu → Byte:bx2.bI → Byte:bx2.bM → Int:av.aQ | 10 |
| ai.n | :5068 | **段位图解析器**（头部8×i32 + 22个flag段，见 MANIFEST §15）| 31 |
| ai.h | :5411 | Short:s2 → UTF:string → Byte:by2 → Short:s3 → Int:n3 → Int:n4 → Short:s4 → Byte:n5 → Short:x → Short:y → Int:bK → Int:n5 | 18 |
| ai.B | :5536 | Short:n2 → Short:n2 → Byte:bx2.bM | 5 |
| ai.C | :5561 | Short:n2 → Short:n2 → Int:.bk → UTF:bx2.bl → Int:bx2.bz | 7 |
| ai.D | :5587 | Short:n2 → UTF:av.bi → Int:nArray[j] → UTF:stringArray[j] | 5 |
| ai.o | :5611 | Byte:n2 → Byte:n2 → UTF:bi.t → UTF:n2 → UTF:stringArray[j] → UTF:stringArray2[j] → UTF:stringArray3[j] | 7 |
| ai.p | :5651 | Short:s2 → UTF:av.bi → Int:bv2.aA → Byte:bv2.bI → Int:bv2.ar → UTF:bv2.aH → Int:bv2.aE → Int:bv2.aF | 9 |
| ai.E | :5688 | Short:n2 → UTF:av.bi → Int:n2 → UTF:string → Int:n3 → Int:n4 → Byte:by2 → Byte:by3 | 9 |
| ai.F | :5723 | Short:s2 → UTF:av.bi → Int:n2 | 4 |
| ai.j | :5757 | Short:s2 | 3 |
| ai.b | :6314 | Short:s2 → Int:n2 | 4 |
| ai.k | :6333 | Short:s2 → UTF:object2 → Byte:by2 → Short:n2 | 5 |
| ai.q | :6408 | Short:n3 → UTF:av.bi → Int:n3 → Byte:by2 → Short:n4 → Byte:by3 | 7 |
| ai.G | :6458 | Short:s2 → UTF:av.bi → Byte:s2 → Byte:n2 → Int:.a → Short:au2.h → Short:au2.d → Int:au2.e → Int:au2.f → Int:au2.g → UTF:s2 → UTF:s2 | 15 |
| ai.H | :6495 | Short:s2 → UTF:av.bi → Byte:by2 → Byte:by2 → Int:.a → UTF:d2.b → Byte:d2.d → Int:.a → UTF:d3.b → UTF:d3.c | 11 |

## 三、类型约定

```
u8=readByte i16/u16=readShort i32=readInt i64=readLong UTF=readUTF(2字节长度+字节) bool=readBoolean
```

## 四、核心链路（已完整逆向）

```
启动: r59(网络) → r60(登录: uid/key/bx角色列表)
创建: r63(cn=hex(u16长度+名字), d=hex(4字节选择)) → status>0 + [i32 id][UTF name][i32 x][i32 y][u8 dir][u8]
进入: r65(status=0 关键) → r13(map=-1) → r13(map=1, b位图22段) → 状态10
游戏: r12 心跳 / r15 移动 / r13 增量段(i/spx/fra=已加载索引)
```

## 五、编码约定（踩过的坑）

- ★ **文本有两种，别混**：`readUTF()` 段 = Java modified-UTF8（`[u16 len][bytes]`，用 `utf()`）；
  而**长度字节前缀的裸文本段**（聊天内容、`ai.d` 的公告）是 `av.c` 打包流——
  每字符 2 字节大端（≈UTF-16BE），客户端读回后走 `new String(av.b(bytes), "UTF-8")`。
  发 UTF-8 会变成乱码（`'A','b'` → U+4162）。服务端用 `protocol.packText()`。
  证据：av.java:722（b）/av.java:753（c）/ai.java:4824。详见 §11.1。
- `cn`、`d` = `av.d(byte[])` → hex；cn 解 `[u16 len][名字UTF8]`，d 解 `[性别,种族,职业,造型]`
- `bx` 首字节 = 位域 `bx.i()`：bit7 性别、bit4-6 种族、bit0-3 职业
- `r=65` 必须 status=0（ai.j 返回 11 → 状态机推进），>0 卡死
- `r=13` flags 必须有 bit256(return10)、bit0x100000(状态37)、bit8192(初始化 co.m)、bit2048(co 场景)
- `ai.z` 递进表 bA=[256,0x100000,0x6008600,262144,524288]，按已有 flags 请求下一段

## 六、服务端覆盖与优先级

已实现 11 个（登录链 + 地图 + 心跳 + 公告）：`12,13,25,26,56,59,60,63,65,76,108`。
其余 54 个走 fallback 空包——按游戏流程优先级：

| 优先级 | 命令 | 说明 |
|---|---|---|
| P0（已在用） | 59,60,63,65,13,12 | 登录→地图→心跳链，已实现 |
| P1（进游戏后立刻触发） | 15 移动 / 18 广播 / 20 背包 / 22 物品操作 / 56 字符串表 | 游戏内基础交互 |
| P2（功能系统） | 23,24,25,26,27,28 列表 / 30,35,36 战斗 / 40-52 装备宠物 | 按玩法逐步补 |
| P3（社交/商城） | 54,57,58,66-68,76-108 | 登录变体/商城/排行 |

fallback 返回 `[u8 r][i16 0]`（空成功包），客户端不卡死但无实际效果。

## 七、运行时初始化依赖（补：格式之外的状态层）

> 本节补 `PROTOCOL.md` 前六节的盲区：**字段格式逆向完了 ≠ 运行时依赖理清了**。
> `co.m` 两次 NPE 都是这一层缺失导致的——只能靠堆栈暴露，静态格式扫描抓不到。
> 方法：扫 `ai.n(byte[])` 全部 case 里的 `D.xxx =` / `D.a(...)` 写入点，
> 对照 `bo.a(int)` 各分支对 `ai.D` 字段的读取，列成依赖表。

### 段 → 字段初始化映射（ai.n 全部写入点）

| 段(flag值) | 写入 | 初始化的字段 | 消费者（谁会读） |
|---|---|---|---|
| bit1 (值2) | `v.s = g` @ai.java:5149 | `v.s`（玩家实体） | `co.a(s).br` @co.java:671 ← `v.b()` 每帧 paint |
| bit13 (8192) | `D.a(baArray)` @ai.java:5272 | `co.m`（ba[]） | `bo.a(4)` @bo.java:53 `co3.m.length` |
| bit17 (131072) | `bi.a(vector)` @ai.java:5348 | 实体列表 | `bi.j()` 游戏内逻辑 |
| bit15 (32768) | `bi.a(D, bI, byArray)` @ai.java:5337 | 贴图资源 | `co.a(Graphics)` 渲染 |
| bit25 (0x2000000) | `bi.k = stringBuffer` @ai.java:5341 | 公告文本 | 状态15/10 显示 |

### bo.a(int) 分支读取 ai.D 字段（ai.z 递进请求触发）

| bo.a 参数 | 读取字段 | 依赖哪个段初始化 | 缺段后果 |
|---|---|---|---|
| `2` (0x100000 段) | `co2.k.length` | bit11 co 场景（coScene） | null 保护 ✓ 不崩 |
| `4` (0x40000/0x400000 段) | **`co3.m.length`** | **bit13 空 ba[]** | **NPE → 退出**（两次踩） |
| `8` (0x80000 段) | — | — | — |

### 结论：必须恒定返回的「状态段」

这两个段**不在 `ai.z` 递进表 `bA` 里**，恒定返回不会造成刷屏，但缺失会崩：

```
bit1  (值2)   玩家实体 → v.s → co.a(s).br   （渲染 NPE，每帧）
bit13 (8192)  空 ba[] → co.m → bo.a(4)      （退出 NPE）
```

`handleMap` 已对**所有请求**（首次 map=-1/b=2304、增量 b=0x6038600）恒定带这两段。

## 八、服务端覆盖现状（12-05 续，取代第六节旧结论）

**65/65 个请求命令全部注册 handler**（`server/src/index.js`）。

### 8.1 分发器纠错（必须以此为准）

`bi.b(byte[])` 主分发器（`decompiled/bi.java:6811-8399`）的 case → 解析器：

| r | 解析器 | 语义 |
|---|---|---|
| 15/106 | `ai.a(byte[],Vector,StringBuffer)` @4476 | 移动/场景动作应答（含命令、背包、技能、bx、文本） |
| 43 | `ai.j(byte[],StringBuffer)` @5757 → `ai.a(dis,true,false)` @3632 | 宠物/角色详情实体 |
| 44 | `ai.k(byte[],Vector)` @2515 → int[12] | 宠物属性详情（bd） |
| 47 | `ai.j(byte[],Vector)` @2468 → aq | 竞技场对手列表 |
| 76/108 | `ai.d(byte[])` @4027 | 商店/商人列表（**status=i32**） |

旧实现把 43 当邮件、47 当 bv 列表、76/108 当公告，已按分发器改正。
公告文本走响应头 **126**（`ai.d(byte[],StringBuffer)` @4415：`[126][u8 status][raw UTF-8]`）。

### 8.2 已知双分支

- `case 20`：`ai.bg==100 → ai.x`（be 列表），否则 `ai.w` @4568（cf 列表）。
- `case 50`：按 `bi.C` 选 `ai.h`（0）/ `ai.f`（1）/ `ai.g`（2/3）。
- `case 76/108`：`ai.d(byte[])` 的 status 是 **i32**，不是 i16。
- `case 81`：count 就在 status 位置。
- `case 87`：count 就在 status 位置。

### 8.3 测试

`cd server && npm test` → **134/134**。每个响应都按客户端读取顺序逐字节消费到结尾。

### 8.4 移动（r=15）已接通服务端权威坐标

- `d` 队列 type1=`ce.b(dir,bk)`（移动一步）、type2=`ce.c(dir,bk)`（转向）。
- 方向 0→x+1 / 1→x-1 / 2→y+1 / 3→y-1（cd.java:780-790），1 格=24px。
- 服务端把结果写 `world.spawn`，r=13 头部与 playerEntity 的 J/K/L 都回真实坐标。
- r=20 按 `type`（=ai.bg）分流：100→be 列表，其它→cf 列表。

### 8.5 r=13 段位图的两个致命细节（实机验证）

1. **背包 = flag 16（bit4）**：`ai.n case 16 → ai.c(dis) → am → g.bN`。
   `flag 65536（bit16）` 是 `ai.i(dis)` 属性表，不是背包。写错会
   `NegativeArraySizeException`（客户端退回登录）。
2. **段必须按 bit 升序写**：客户端 `for j=0..31` 顺序读；
   写段顺序错位会让后续段整体错位（典型：bx 列表 count 读成 256，
   随后 `UTFDataFormatException`）。`handleMap` 已强制排序。

## 九、PvE 战斗：从客户端反推出的原版分工

> 这一节纠正此前"服务端检测碰撞、服务端调度回合"的错误假设。
> 原版 **PvE 战斗 100% 在客户端**；服务端只提供世界数据、应答进场申请、结算奖励。

### 9.1 怪物是什么

- 地图怪物 = r13 **bit13 ba 物件**（`ba.a(dis,1)` @ ba.java:137），不是 bit8 实体。
- 怪物 ba 的关键字段：
  - `bj`(kind) = **1**：`bp.a(ba)` @ bp.java:822 只取 `p[0]`，生成 **bp 节点 31**（battle）。
  - `b` = **3**：可交互。玩家移动落点命中（bi.java:4742）/怪物贴近（ba.f() @ ba.java:291）都触发。
  - `p[0]` = **怪物组 id**：节点 31 执行 `ai.C(p[0])` @ bp.java:285。
  - `w` = 1：`ba.f()` 每 2~5 秒在 home±x/±y 内本地游走。
- 战斗所需的组/定义必须由 bit16（`ai.i` 怪物组）+ bit17（`ai.h` 怪物定义）下发，
  由 `ai.A(组id)` @ ai.java:6212 组装；缺 bit17 → `ai.A` 返回 null → 状态 27 直接退出。

### 9.2 进场（客户端自己做）

```
玩家按方向走向怪物格
  → bi.java:4742 co.c(x,y) 找到 ba
  → bp.a = ai.a(ba, 方向) 打开 ba 菜单树
  → bp 节点 31 @ bp.java:285: ai.C(组id) @ ai.java:6909
  → ai.C 把 ce type50 放进 ce.a（r=12 的 d=），并返回 0
  → bp 里 bi.c = 27
  → 状态 27 @ bi.java:10372: 用 ai.A(组id) + ai.aF 种子本地构造 cr，进入战斗
```

- `ai.C` 的两种分支：普通单人（`bJ==null`）发 `ce50 i=-5` 并返回 0（**不等服务端**）；
  骑乘/组队等分支发 `ce50 i=组id` 并返回 1，等服务器应答 `e=2` 后由 bit8 →
  `ai.C(ai.az)` → 状态 27。
- 服务端唯一职责：解析 r=12 `d=` 里的 ce type50，并在响应尾巴回：
  - `i = 组id` → `e=2`（客户端 `ai.az=i`、`bn=5`，返回标志 8）
  - `i = -5`  → `e=0`（客户端 `w.bn=5`，不改变组）
  - 执行点只有 `ce.java:1717 case 50`；head=15 的 `ce.c()` 只查 e==8，不执行命令。

### 9.3 回合（PvE 客户端本地算，服务端不参与）

- 状态 26 → `bi.C(int)` @ bi.java:10750：整理指令后调用 `bi.z.a()`
  → `cr.a()` @ cr.java:99 本地确定性模拟一整回合（用 `cr.m = new Random(seed)`）。
- 状态 24 → `bi.o(int,int)` @ bi.java:10823 播放动画、判定胜负。
- **r=30/r=36 只在 `ai.r()`（`ai.g.bn==2`）时发送**，而 bn=2 只由 r=35 的响应设置
  （`ai.z(byte[],Vector)` @ ai.java:4876）。`bn` 在 PvE 里是 5，所以 PvE **从不发** r30/r36。
  → r=30/r=36 是 **PvP** 的服务端权威回合协议，与打怪无关。

### 9.4 结算（客户端上报，服务端发奖）

- 战斗结束 → 状态 45 → `ai.a(cr,int)` @ ai.java:2037 发 `r=33`：
  `mgid`(组id)、`bs`(cr.c 结果)、`p`(压缩战斗日志)、`hp/mp/ehp/emp`、`seed`。
  **r=33 不带 `map` 参数**：服务端必须按「permit 签发地图 > 会话地图」回填，
  否则非 1 号地图（副本/野外）会因 `reason=map` 被 strict 拒绝（真机已复现）。
- `bs` 含义（cr.java:160-175）：**2 = 敌方全灭（胜）**、1 = 我方全灭、3 = 同归于尽、
  4 = 30 回合超时、5 = 继续。服务端按 `bs===2` 发经验/金币。
- 响应 `ai.h(byte[],StringBuffer)` @ ai.java:5411：status、exp、gold、战斗日志 ce[]、
  奖励物品；by2=1 时客户端回地图（状态 11）。

### 9.5 多用户"抢怪"

原版 PvE 没有共享怪物：每个客户端用本地 bit16/bit17 + 本地种子各打一份，
服务端在 r=33 之前不知道结果。因此"两个用户打同一只怪"在协议层就是各自独立的实例。
若要做真正的抢怪，必须改成 PvP 式的服务端权威会话（r=35 开局 + r=30/36 回合），
那是另一套协议，不是原版 PvE 的行为。

### 9.6 bit13 只能"进图首发一次"（怪物不动的根因）

- 客户端每 ~18 秒会重发 `r=13&map=1&b=2304` 做地图同步。
- `ai.ag()` @ ai.java:587：每收到一次 bit13，就把玩家 2 格内 `bj==1 && b==3`
  的 ba 调 `e()` → `F=false`、`K=1000` 帧（主循环 50ms/帧 ≈ 50 秒）内不游走。
- 所以日常 `b=2304` 同步**不能重发 bit13**，否则站在怪旁边会不断重置冷却，
  怪物看起来永远不动、位置也被拽回 home。
- `handleMap` 现在按 pid 记录已下发过 bit13 的地图：只在 `map=-1` / `b=0` /
  pid 首次进该图 / 客户端显式 `b & 8192` 时下发（回归测试已覆盖）。

### 9.7 世界地图 / 多地图（r=90）

- 构造：`ai.o(int) @ ai.java:1763` → `r=90&pid=&map=<目标|-1>&type=1`。
- 解析：`ai.b(byte[],Vector) @ ai.java:1770`
  - `[u8 90][i16 status 1..10]`
  - `ai.r(dis)`：`u8 n` + n×`{i16 c(地图id), UTF g(名称), i16 e/f(世界地图坐标), u8,u8, u8 h(最低等级), u8 i(最高等级)}`
  - `ai.s(dis)`：`i16 n` + n×4×i16（连线）
  - `u8 是否带两张附加图`（0 = 不带）
  - status > 10 时只读一个 UTF 描述，挂到 `aj.c == status` 的条目上。
- 客户端 `bi.b case 90`：status 1..10 → 清 tile 缓存、进入世界地图界面（`cj`）。
- **换图落地**：服务端收到 `map=<目标>` 后挂起；下一次 r=13 响应头 `n3` 改成目标图，
  客户端 `ai.n case 256` 检测 `aJ != n3` → `ai.ae()` 清缓存并按新图重新请求。
- 服务端实现：`handleMapSwitch` + `pendingMaps`（handlers.js），换图时落点重置为目标图 `entry`。

### 9.8 co(bit11) ⇒ ba(bit13)（逃跑/回地图崩溃的根因）

- 客户端 `co.a(dis)` 会**整体替换** `ai.D`；新 co 的 `m = null`，只有 bit13 会填 `co.m`。
- 服务端若回了 bit11 却没回 bit13，客户端下一帧 `ai.z(bn)` 在 `bn=0x6008600` 时
  调 `bo.a(4)` 读 `co.m.length` → **NullPointerException**（实机：逃跑后回到 HandlerUI）。
- 规则（已实现 + 回归测试）：
  1. 日常 `b=2304` 同步**不重建 co**（也顺带不重建 ba，避免 `ai.ag()` 冻结怪物）；
  2. 只要本次响应带 bit11，就必须同包带 bit13；
  3. 进图第一次（`map=-1` / `b=0` / pid 首次进该图）整包下发 co+ba。

### 9.9 战斗闭环：逃跑 / 胜利后怪物去哪了

**逃跑指令**：战斗菜单「逃跑」→ `ce.o = 54`（`ce.a(byte) @ ce.java:472`）。
`cr` 解析成动作码 5/6，生成 `g=5`（逃跑）/`g=6`（逃跑失败）的战斗事件（`ab.java:479`）。

**结算**：逃跑成功会让“我方单位”从战场上消失，`cr.b(2)` 判定我方全灭 → `cr.c = 1`，
客户端照常发 `r=33&bs=1`。实机日志：`bs=1` 且 `hp/ehp=280`（满血）就是逃跑，不是死亡。
所以服务端可以用 `bs===1 && ehp>0` 区分“逃跑”和“战败”（目前都按不胜处理）。

**怪物的生命周期（全在客户端）**：
1. 玩家进入战斗时 `ai.a(ba, 方向)` 调用 `ba.e()`：`J=false`（可见）、`F=false`（停 AI）、
   `K=1000` 帧。
2. 主循环 `bi.run()` 按 50ms/帧（约 20fps）→ K=1000 ≈ **50 秒**。
3. 战斗期间地图不更新，`ba.f()` 不执行，K 不递减；回到地图后才开始倒数。
4. `K<=0` 时 `ba.f()` 执行 `a(true); F=true;` → 怪物恢复可见和游走。
5. 客户端**没有删除 ba 的代码**：`co.m` 只有 bit13 整体替换、bit14 改选项两条写入路径；
   胜利/失败/逃跑都不会移除怪物。所以 50 秒后同一只怪会重新出现并可再次战斗。

**结论**：逃跑后怪物仍然存在，只是进入了 50 秒“脱战冷却”；它不是服务端决定的，
服务端只收到 r=33（`bs=1`），既不删除也不重生怪物。若要做“击杀后长期不刷新”，
必须由服务端在下次 bit13 里下发不含该怪的数组（或另做 bit14/自定义段），
这是原版协议没有的行为。

## 十、12-11 P0：怪物三件套与战斗凭证

### 10.1 r13 bit13/16/17 必须同时下发

| bit | 值 | 客户端 | 服务端载荷 |
|---|---|---|---|
| 13 | 8192 | `ba.a(dis,1)` @ ba.java:137 | NPC + 怪物 ba；怪物 `bj=1`、`p[0]=怪物组 id`、`b=3` |
| 16 | 65536 | `ai.i(dis)` @ ai.java:3202 | `u8 组数`，每组 `i16 id,u8 bC,u8 成员数`，成员 `i16 定义 id,u8` |
| 17 | 131072 | `ai.h(dis)` + `ai.a(dis,false)` @ ai.java:3140 | 怪物定义（名称/模型/等级/HP/15 short/4 组动作）+ 空外观表 |

缺 bit17 → `bF` 为空 → `ai.A(groupId)`（ai.java:6212）返回 null → 状态 27
直接退出（撞怪没战斗）。上一版把 bit16/17 清空、bit13 只发 NPC，正是
“能进图但没怪/不能打”的根因。

`BASE` 现为：`2|8|16|256|2048|8192|0x10000|0x20000|0x100000|524288`。
bit4 背包仍用地图模板（玩家真实背包由 r20/r40 同步），不要和怪物段一起改。

### 10.2 一次性战斗凭证（battle permit）

PvE 由客户端本地模拟，服务端只在 r33 记账。为了挡住“直接 POST r33 刷奖励”：

1. 客户端 `ce type50`（`i=组id` / `i=-5`）进场握手时，服务端签发 permit：
   `id + pid + mapId + groupId + seed(=r13 的 ai.aF)`，同一场战斗复用 id。
2. `r=33` 必须带同一 permit：group/seed/地图匹配、未过期、一次性。
3. `permit.id` 作为 PvE 结算幂等键（PvE 的 r33 没有 bid）。
4. 无效/缺失 permit → `[33][i16 -112][UTF]`，不发经验/金币/掉落；
   同一 permit 的重发 → 空结算成功包（客户端不卡）。

Seed 不符会写 `battleLogOf(pid).reason='seed'` / `seedMismatch=true`，默认只记录。

### 10.3 pid → 登录会话

原始客户端后续请求只带 pid，不带 key。服务端用 r60/r54 的登录 IP + r63/r65 的
key/IP 绑定 pid；带 pid 的写操作要求 key 匹配或同 IP。`EMPIRE_AUTH_MODE`
可设为 `strict|warn|off`。这是内部演示级保护，不是完整的 token 鉴权。

### 10.4 ce 动作命令（12-12 按反编译修正）

| 命令 | 真实语义 | 证据 |
|---|---|---|
| `ce type4` | 活动窗「Enter event map」：`e=行.f`、`f=行.g`、`m=行.e`（目标 id） | ce.java:600 / cq.java:78 / bi.java:16714 |
| `ce type14` | 背包镜像：`e`=动作、`f`=数量、`g`=槽位、`m`=物品 id | ce.java:1484-1640 |
| `ce type15 e=3` | 学/升级技能：`j`=技能 id、`f`=等级 | ce.java:1290+ |
| `ce type15 e=6` | 商店购买：`j`=物品 id、`f`=数量 | ce.java:1395+ |
| `ce type15 e=4` | 宠物技能菜单（不是活动入口） | bi.java:16657 |

> 旧实现把 `type15 e=4` 当活动入口、把 `type4` 当自造动作码，两者都不可达/会误分发。
> 现在服务端只按 `type4.m` 在活动/任务 id 命名空间分发。

`&cmd=` / `&msg=`（r12/r15）：客户端按钮的主要入口，见 `server/src/xcommands.js`。
命令名来自 t4 字符串表（357-374、747、750、762）与客户端字面量
（`xachievereward` / `xapplymatch` / `xread_mail` / `xsettitle` / `xenter` 等）。
未知命令返回 `{ok:false,reason:'unknown_command'}`，不再静默丢弃。

r91 补充：详情请求是 `r=91&aid=..&op=1/2/3`；活动 id 必须 `>=10000`
（`ai.n()` 阈值），否则客户端把它当普通条目。r91 只放活动，任务走 NPC/r107。
r47 是比武/竞技场对手列表，邮件列表走 `r20 type=100`。
r94：`op=1` 买、`op=2` 卖、`op=3` 拍卖购买（`mid`/`pos`）、`op=4` 撤单、
`op=5` 服务端扩展上架。

## 十一、12-13 回归调研：逐条字节码复核

> ⚠ 本节全部行号均为**本轮用 sed/grep 直接读 `decompiled/` 核对过**的。
> 本轮曾并行派子代理做同类审计，其中一份报告的行号与实际文件不符
> （如把 `bx.b` 说成 `ba.b`、给出不存在的 `bi.java:19799`），其结论已弃用；
> 引用请以本文实测为准。

### 11.1 聊天/文本段的编码 [定]（旧实现是错的）

本轮不做「模拟器点一点」（站点内置 j2me.js 跑这个 MIDlet 必卡死主线程，见
`tools/microemu.sh` 头部说明），改为把每个 P0 假设直接对到客户端字节码上，
能在本地跑的先固化成断言（`server/test/regression-audit.test.js`）。
标记：**[定]** = 本轮已亲验并落到代码/测试；**[证]** = 证据确凿但服务端暂未涉；
**[待]** = 仍缺证据，别当结论用。

### 11.1 聊天/文本段的编码 [定]（旧实现是错的）

| 位置 | 事实 |
|---|---|
| av.java:722 `b(byte[])` | 每 **2 字节**一对 `(n3,n4)` 还原 UTF-8：`(0xFE,0xFF)` 当填充跳过；`n3==0&&n4<=127` → ASCII；`n3<7` → 2 字节（cp=`((n3&7)<<8)\|n4`）；否则 3 字节（cp=`(n3<<8)\|n4`）；奇数长度丢尾字节 |
| av.java:753 `c(byte[])` | 逆变换，BMP 内等价于 UTF-16BE；遇 4 字节 UTF-8 引导直接 break |
| ai.java:4812-4830 `ai.u` | 聊天泡泡：`[u8 条数]` + `u8 频道 + i32 pid + readUTF 名字 + u8 长度 + 打包文本` |
| ai.java:5336 `ai.n` `case 1024` | r13 的 bit1024 就是走 `ai.u` —— 布局我们本来就对，**只有编码错** |

旧实现发的是裸 UTF-8，客户端 `av.b` 会把 `'A','b'` 解成 U+4162 → 中文全废。
现在 `protocol.packText()` 产出打包流，`unpackText()` 是 av.b 的复刻（仅供测试对拍）。
注意别和 ai.java:4528 的循环混用：那条会 `substring(1)` 丢首字符且丢弃名字，是公告通道。

### 11.2 心跳不能夹 head=35 [定]

`ai.k(byte[])` @ ai.java:4432 第一行 `if (readByte() != 12) return 255;`（ai.java:4438-4440）
→ r=12 响应里推 `head=35` 整包被丢。上一版「配对成功后下一次心跳推 head=35 mode=2」是死代码，
已删除；改为：`pvpPending` 保留给 r=35 覆盖 tid + 通过 11.1 的聊天通道通知玩家对手 id。

客户端开局是**主动**的：`ai.b(int tid, String d)` @ ai.java:2013-2022 构造
`r=35&pid=&tid=<目标>&map=&t=&b=[&d=][&msg=]`，触发点 bi.java:16196（选菜单项后立即把 UI
切到状态 35）。所以排队匹配的 PvP 必须「通知玩家发出 r=35」，服务端无法注入。

### 11.3 `ce` 命令记录是 12 字节定长 [定]

ai.java:4510-4518：`[i16 条数]` + 每条 `av.a(dis, buf, 0, 12)` → `ce.b(byte[12])`；
压缩流形态见 ai.java:4416-4424（`[4B 共享 l][type][7B 载荷]`）。
`ce` 字段（ce.java:311-356 构造器）：`e/f/g` = u8、`i/j/k` = i16、`l` = i32、`o` = type。
服务端 `heartbeatBattleResponse()` 写的 12 字节与此一致。

### 11.4 `ce type4` 执行的是坐标赋值，不是攻击 [定]

ce.java:1137-1147 `case 4`：`ai.g(this.l)`（返回 **bx**，见 ai.java:462）非空时调
`bx.b((byte)e, f)` @ bx.java:583-589 —— 只做 `bp/bq = 入参; br/bs = bp*24/bq*24; x()`，
**不发任何请求、不开战**。因此：
- 服务端下发窗口时 `l` 填 0/不存在的实体 id 即安全（`ai.g` 返回 null 直接跳过）；
- 「点了没反应」不是因为会误发攻击，而是 11.2（head 被丢）与 11.5（入口是客户端主动）。
- 活动 id 走 `m` 分发这条保持不变（activities.js `dispatchCommands`）。

### 11.5 NPC 菜单 / 任务接取入口 [定，见 §12]

窗口条目的字段顺序、`q/r` 的语义已在 §12 逐字段核对完成（旧结论「q=1/2/3 是动作语义」是错的）。
接任务仍未接到 NPC 菜单上：`options` 的 `p` 被客户端当作**怪物组 id**（§12.2），
放任务 id 会变成「点一下就开战」，所以任务承接仍走 r91/r107 + `chat:pm` 引导。

### 11.6 背包窗数据源 [待]

`r=20` 的非 `type=100` 分支仍返回地图静态 `cfItems`。背包窗解析函数的确切偏移与字段宽度
未逐字节核对，改之前先把「条目结构 + 尾部字段」对齐到真实 read 序列，否则会造成整窗错位。
r13 bit4（`ai.c(dis)` → `g.bN`）同理。

### 11.7 技能/商店的本地扣费 [证]

ce.java:1280-1299（type15 分支）在本地对背包对象的伪槽位做增量：
`(byte)15/16/17/109` 各扣 `cost * 数量`，学技能用 109，另一分支用 17 —— 即客户端
**先斩后奏**地扣了它的三种货币。ai.java:1564-1566 又在请求里上传 `15:J / 16:K / 17:L`。
服务端只扣 `gold` → 客户端本地扣的银/铜与服务端账本不同源，下次全量同步必然回跳。

**唯一可靠的治法是重新下发对应窗口**（r20 背包 / r87 属性 / r94 商店），
~~用 `xalterplayer` 做数值纠偏~~ —— 11.8 复核后作废，见下。

### 11.8 r13 聊天段同时是「服务端命令推送」通道 [定]

ai.java:4824 解出文本后先问 `bi.a(String)`（bi.java:19212）：以 `xalter` / `xreset` /
`xfullupdate` / `xenter` / `xnewtopic` 开头的不显示，直接进 `bi.b(String)`（bi.java:19231+）
按空格分词执行。已确认可用的命令：

| 命令 | 参数 | 效果（行号） |
|---|---|---|
| `xalterpet` | pid attr value | `bx.a((byte)attr, value)`（19249） |
| `xalterplayer` | pid attr value | 同上，作用于任意在线实体（19256-19268） |
| `xalter_playername` | pid name | 改名（19280-19300） |
| `xalteropenmail` | mailId | 客户端**回头发请求** `r=88&df=0&m1=5&m2=<mailId>`（19270-19279 → ai.java:1648-1652） |
| `xalter_weather` | n | `af.a = n` 重绘天气（19302-19308） |
| `xalternextmap` | a b | 预加载下一张图（19310-19316） |
| `xalter_store_id` | id | 集市窗（j==219）挂上该商店（19318-19330） |
| `xalter_guide_missionid` | a b | 新手引导任务指针（19243-19247） |
| `xalter_wedding_ready/state` | n | 婚礼流程弹窗（19332+） |

★ **`xalterplayer/xalterpet` 改不了数值**：`bx.a(byte,int)` @ bx.java:980-998 是个
三键 switch，只认 `attr=30 → bx.bn`（状态位，见 bx.java:50 判 1/2/5）、
`attr=32 → bx.bB`（换装外观位图，`bx.j(n)` 按位取，默认 4524361）、
`attr=113 → bx.bC`，**其它一律 `return false` 什么都不做**。
金币/经验/属性都不在其中，别拿它做纠偏（服务端已按此拒绝：`push.setAttr` 白名单 30/32/113）。

★ **`xalteropenmail` 依赖邮件 id 是 i32**：`bi.b` 用 `av.a(object[1], 0)` 按整数解析
（bi.java:19276），而 `mailListResponse` 的 `a` 字段也是 i32。历史上 `mail.js`
用 `mail_<base36时间>_<seq>` 字符串 id，协议侧再 `replace(/\D/g,'')` 剥数字 →
base36 时间戳自带数字，会撞号（点 A 读到 B）。现在 id 改为持久化单调整数。

★ **r=88 是弹窗通道，且用 readUTF 而不是打包流**：
应答解析器 `ai.b(byte[], StringBuffer)` @ ai.java:4155-4168 是
`[u8 head][i16 status][readUTF 文本]`，`bi.b` case 88（bi.java:7785）把文本
塞进标题为 `av.d(7)` 的弹窗。所以「打包流=聊天内容段、readUTF=名字与 r88 正文」
两套编码在同一条链上并存，别混用。

结论：公会科技 / 国家战争 / 拍卖竞价这类「后端已做、客户端没入口」的系统，
`xalteropenmail`（弹窗）+ `chat:pm`（定向通知）是现成通道；
`xalter_store_id` 要求集市窗已打开，单独用不上。

## 十二、NPC 菜单文法（12-13 B 线，全部亲验）

### 12.1 `ba` 实体线上格式（r13 bit13 → `ba.a(dis, mask=1)` @ ba.java:137-240）

```
i16 条数
每条：
  i16 bk                      实体 id（客户端 h 表全局注册，别跨图复用）
  ── mask & 1（bit13 走这条）──
  utf  bl                     名字
  i8   bj                     类别：0=NPC、1=怪物（bp.a(ba) 据此决定是否进战节点 31）
  i8   bp / i8 bq             格子坐标
  i8   打包：低 4 位 = bo(朝向)、高 4 位 = C
  i16  bz                     造型/模型 id
  i8   b                      3 = 可交互/自动贴近
  i8   J(bool)  ,  i8 (读掉)
  bool F  ,  bool B
  i8 w , i8 x , i8 y
  utf  d                      标题（ba.c 组条目的窗标题，空则回落 av.d(29)）
  i8 nA → nA×[i16 j][utf i][i16 k][i16 l][i16 m][i8 n]   ← actions 组（type-9 节点）
  i8 nB → nB×[i16 p][utf o][i16 q][i8 r]                 ← options 组（type-31 节点）
  i8 nC → nC×[i16 t][utf s][i16 u][i8 v]                 ← extra 组（type-40 节点）
  utf  e , utf f , utf g      对话三段（e=条目文本、f=正文、g=名牌，B=true 才画）
  i8 nH → nH×[i16 H][i8][i8][i32][i16][i8][i8][i32][i16][i8][i8][i32][i16][i32][i32]  ← az 掉落/条件
  ── mask & 2（bit14）──
  i8 n → n×az（ai.a(dis) 轻量条目，填 ba.c 向量）
```
服务端 `protocol.baSegment()` 与此**逐字节吻合**，对拍见 `test/npc-menu.test.js`
（要求 `consumed === total`）。所以历史上「NPC 菜单是死的」不是格式错。

### 12.2 三组条目在客户端各自做什么（bp.java:835-935）

| 组 | 可见性闸门 | 条目可用条件 | 选中后执行 |
|---|---|---|---|
| actions（i/j/k/l/m/n） | `bp.a(m[j], n[j])` | `ba.a(ba,j)` | 建 **type-9** 节点，携带 `(j,k,l)` 三个 short |
| **options（o/p/q/r）** | `bp.a(q[j], r[j])` | `ba.b(ba,j)`：**p>0 且 o 非空**（ba.java:403-418） | **type-31** → `ai.C(p)`（bp.java:285-296），p 被当作**怪物组 id**，经 ce type50 进场握手开战；返回 0 时把状态切到 27 |
| extra（s/t/u/v） | `bp.a(u[j], v[j])` | `ba.c(ba,j)`：t>0 且 s 非空 | **type-40** → `bi.a(t)` 内置窗口分发表（见 12.3） |

闸门实现 `bp.a(short s2, byte by2)` @ bp.java:1394-1399：
`s2 == 0 → 恒可见`，否则 `az.h(s2) == by2`；而 `az.h(n)` @ az.java:426 读的是
**客户端任务状态位图** `ak[n>>2] >> ((n&3)<<1) & 3`（越界返回 -1）。
→ 旧实现把 `q` 当「语义标记」填 1/2/3、把商店/任务 id 塞进 `p`：
要么整条被闸门吞掉（菜单空白），要么点下去拿商店 id 去 `ai.C()` 开战。
**现在 `q` 一律 0，`p` 只放本图存在的怪物组 id**（`world.npcMenuRows()`）。

### 12.3 `bi.a(short)` 内置窗口代号（bi.java:5605+，已核实部分）

| 代号 | 行为 |
|---|---|
| 20 | 开 `w` 窗口（win **19**） |
| 32 | 开 `s` 窗口（win **128**，条目来自字符串表 `av.ar`） |
| 33 | 开 `w` 窗口（win **133**） |
| 34 | 开 `cc` 窗口（win **134**） |
| 35 | 弹提示文本（`av.d(512)+av.d(958)`） |
| 38 / 39 | `this.u(0,0)` / `this.u(1,0)` |
| 40 / 41 / 43 | 发请求 `ai.D()`(r46) / `ai.B()`(r45) / `ai.A()`(r47)，本地状态切到 46/45/47 |
| 44 | 婚礼列表窗（win **209**） |
| 45 / 52 | 婚礼竞价/日记窗（win **211**） |
| 46 | `ai.a((byte)16,0,0,20,0)` 请求 → 状态 40 |
| 47 / 48 / 51 | 客户端自发 `xwedding_ready` / `xwedding_candy` / `xwedding_restart` |
| 49 | **家园仓库窗**（win 221，菜单：Browse/Upgrade home warehouse） |
| 50 | **温泉窗**（win 223，菜单：Upgrade Home Spa / Get spa items） |
| 23 | 开 **类型 61** 的列表窗，条目 = `av.aq`（7 项拍卖标签：我的寄售/寄售物品/我的订单/已购/代购/补给/最新成交，字符串 816-822） |
| 25 | `bi.a(0, (byte)0)`（某列表请求） |
| 26 | `ai.d(-1,(byte)0)` 请求 → 状态 91 |
| 27 / 28 | `ce.b(30,0,pid,4)` + `ai.c(s2, ce.a(true))` → 状态 97 |
| 33 / 34 | 开 `w`(win 133) / `cc`(win 134) |
| 36 | `this.C()`（内部刷新） |
| 37 | 开 `bd` 窗口 |
| 42 | `this.r(0)` |
| 3999 | `ai.K()` 门禁 + `ai.q(3)` 请求 → 状态 42 |
| 其它 | 兜底 `MainMidlet.c.a(t)`；未核实的代号用前必须自己读一遍 |

★ **代号 23 是「半残」入口**：窗口类型是 **61**，而 `case 61` 的点击处理器
（bi.java:12268 → `bi.a(s,String,int)` @13064）是按**主菜单标签**分派的
（`"Home"` / `av.d(0)` / `av.d(2)` / `av.d(782)` …），`av.aq` 的拍卖标签在里面没有分支。
也就是说：**挂上 23 会打开一个点不动的拍卖列表**。拍卖要走已验证的通道
（`/api/auction`、r=95 列表、`xalteropenmail` 通知），不要指望这个代号。
代号 32 用的是 `av.ar` = [See fighting, Information base]（字符串 916/917），
窗口同理需要确认点击分支，用前先读。

→ 服务端把 NPC 的 `windows: [{name, code}]` 写进 extra 组，就能让老客户端打开这些**内置窗口**，
不用新造 UI。r20 内容里已给守林人配了 `attackGroupIds`，内置图配了 `野猪林·挑战`。

### 12.4 运行内容的来源优先级（本轮踩坑，务必知道）

```
EMPIRE_CONTENT_FILE  >  <EMPIRE_DATA_DIR|server/.data>/world.json  >  world.js 内置默认
                                    ↑ 若 PG 连着，启动时还会被它盖掉
```
- `server/.data/world.json` 只要存在就是权威，**会静默压住** `content/world.v2.json`
  与内置默认 → `WorldStore.driftWarning()` 在包更新更晚时告警。
- 连着 PostgreSQL 时 `index.js` 会 `world.applyDbMaps()`：**PG 有地图就赢**，
  这是创作台的写入路径，但同样会静默压住文件/内容包改动。
  现在启动会打 `[world] 运行内容以 PG 的 N 张图为准…`，
  并支持 `EMPIRE_WORLD_SOURCE=content` 显式忽略库内地图（不删数据）。

实测：默认（PG 生效）时 r13 bit13 里没有新加的菜单条目；
`EMPIRE_WORLD_SOURCE=content` 后内置图的 `野猪林·挑战`、内容包的 `荒野狼群` 都出现在响应字节里。

## 十三、任务系统的客户端侧模型（12-13 B 线续）

客户端把任务状态**存在自己身上**，服务端靠 r13 的两个段位驱动它：

| value | 位 | 客户端行为 | 载荷 |
|---|---|---|---|
| 4 | bit2 | `case 4:` 整块 `read(byte[1000])` → **`az.ak` 状态位图**（ai.java:5195-5200） | 固定 1000 字节，必须整块发（少发会残留上一张图的位） |
| 8 | bit3 | `case 8:` `u8 条数` + N×`az.a(dis, true)` → **`az.aj` 已接列表**（ai.java:5158-5192） | 最多 10 条（`aj = new az[10]`） |

### 13.1 `az.ak` 的 2 bit 语义（az.java:356-372 写 / 411-424 读）

```
index = id >> 2 ; shift = (id & 3) << 1 ; bits = ak[index] >> shift & 3
bit0 = 已接（az.d）      bit1 = 已完成（az.a）
```
菜单分支（bp.java:863-870）：
- `已接 && !已完成` → **交付**条目（type 2）
- `已接` → 进度条目（type 4）
- `未接` → 可接条目（type 3）
- `!T && 已完成` → 直接跳过（不再出现在菜单里）

服务端映射：`available→0`、`active/done→1`、`claimed→3`（`protocol.questFlagSegment`）。

### 13.2 `az` 轻格式（`az.a(dis, bl=true)`，az.java:304-410）

`bl=true` 会跳过 `d..o`、`B..U`、`ap/aq/ah/ai` 三段，实际读取顺序：

```
i16 a, utf b, utf c,
i32 p, utf q, i8 r, i8 s, i32 t, utf u, i8 v, i8 w, i32 x, utf y, i8 z, i8 A,
i16 V, utf W, utf X, i8 Y, i8 Z, i16 aa, utf ab, i8 ac, i8 ad, bool ae,
i32 af, i32 ag, i32 ar, i32 as, i32 at, i32 au
```
`a`=任务 id、`b`=名、`c`=描述（其余字段语义未逐一核实，服务端只写 id/名/描述 + 进度进 `p`，
其它一律 0/空）。实现 `protocol.questListSegment`，对拍见 `test/quest-protocol.test.js`
（要求「字节恰好消费完」）。

### 13.3 修正：value 8 过去被当成 NPC 列表

`MAP_SEGMENTS` 里 `[3,'npc']` 会把 `m.npcs` 用 `npcEntity` 写进 value 8 —— 而客户端在
value 8 上装载的是**已接任务表**，于是这些字节被按 az 轻格式解析成垃圾任务条目塞进 `az.aj`。
NPC 从来不需要单独段位：它就是 bit13 的 `ba` 实体（`kind=0`）。
本轮把 bit3 改为下发任务列表，并把内置图 1 的「商人」补成 bit13 的 ba 实体
（此前它只挂在 bit3，实际在地图上不可交互）。

### 13.4 任务承接还差的一环

`options.p` 被 `ai.C()` 占用（怪物组 id），所以「接任务」不能走 options 组。
剩余可行路径（按性价比）：
1. `ba.c`（bit14 的 `az` 交互表，`az.a(dis,false)` 全量格式）→ 走 13.1 的菜单分支；
   需要先核实 `bp.a(bp,ba,az,byte)`（bp.java:941-960）生成的节点被选中后发哪条请求。
2. r91 活动窗 + `chat:pm` 引导（已可用，但不是原生任务窗）。
3. `xalter_guide_missionid`（bi.java:19243）改的是引导指针 `ai.bi/bk/bj`，不是接取。

## 十四、接任务的原生入口（12-13 收尾，已打通）

任务闭环由**三件套**组成，缺一不可：

### 14.1 定义下发：bit14（value 16384）

`ai.n case 16384` → `ba.a(dis, mask=2)`：`[i16 实体数]` + 每实体 `[i16 bk][u8 n]` + n×**az 全量**。
`ba.java:236-243` 会 `ai.a(az3)` **注册进 `ai.bH`**，并 `ba3.c.addElement(az3)` 当菜单数据源。
不注册就拿不到 def，`az.a(2,id)` 直接 `return -3`。

az 全量字段序（az.java:304-410，`bl=false`）：
```
i16 a, utf b, utf c,
i8 d,e, i32 f, i16 g, i8 h,i, i32 j, i16 k, i8 l,m, i32 n, i16 o,
i32 p, utf q, i8 r,s, i32 t, utf u, i8 v,w, i32 x, utf y, i8 z,A,
i32 B, utf al, i8 C, i32 D, utf am, i8 E, i32 F, utf an, i8 G, i32 H, utf ao, i8 I,
i16 J,K,L, utf M,N,O,P,Q, bool R,S,T,U,
i16 V, utf W,X, i8 Y,Z, i16 aa, utf ab, i8 ac,ad, bool ae,
i16 ap, i8,i8, i16 aq, i16 ah, i16 ai,
i32 af, ag, ar, as, at, au
```

### 14.2 状态迁移：心跳命令块里的 `ce type12 / e=82`

`ce.java:1155-1166`（`case 12`）：`if (e == 82) az.a((byte)m, i)`。
12 字节布局（`ce.b(byte[])` 的 `case 12`，ce.java:2206-2212）：

```
[0]     = 12 (type)
[1..4]  = l   (i32)  目标实体，ai.f(l) 必须非空 → 填玩家自己 pid
[5..8]  = m   (i32)  mask
[9]     = e   (u8)   82
[10..11]= i   (i16)  任务 id
```

mask（az.java:350-400）：`bit0(1)` 清已接、**`bit1(2)` 接任务**、`bit2(4)` 清完成、**`bit3(8)` 完成/交付**。
接任务分支会自己把 def 放进 `aj`（10 槽上限）、置位、`ai.E(1)` 刷新 UI；完成分支 `ai.E(2)`。

★ 命令必须夹在 r=12 响应的命令块里（`[i16 blobLen]` + `[u8 块长度][12B…]`），head 仍是 12。
服务端实现：`protocol.ceMissionCommand()` + `heartbeatCommands()`；`quests.accept/claim` 成功后
`push.mission(pid, id, 2|8)`，下一次心跳下发（一次性、每 pid 上限 16）。

### 14.3 状态回读：bit2（ak）/ bit3（aj）

见 §13。客户端接取后自己置位；服务端仍是权威，两端靠这两段对齐。

### 14.4 进度增量：`ce type12 / e=99`

`ce.java:1160-1164` → `ai.a(entity, i, m)` → `ai.a(bx,int,int)` @ ai.java:785-838：
遍历 `az.aj`，命中 `az2.p == 目标id`（或 `t` / `x`）后 `+= 增量`（上限 99），
并刷新文本 `"x"+任务名+" "+q+"("+当前+"/"+需求+")"`。

12 字节：`[1..4]=l(实体) [5..8]=m(增量 i32) [9]=99 [10..11]=i(目标id)`。
服务端：`push.questProgress()` + `protocol.ceMissionProgress()`，四个进度入口
（onKill/onItemGain/onTalk/onVisit）自动排队，同一目标按心跳周期合并。

### 14.5 任务行的目标与奖励字段（全量格式）

| 字段 | 含义 | 证据 |
|---|---|---|
| `p` / `q` / `r` / `s` | 目标1 id / 文本 / 需求 / 当前 | ai.java:787-800 |
| `t,u,v,w` / `x,y,z,A` | 目标2、目标3 同构 | 同上 |
| `B,al,C` … `H,ao,I` | 4 组物品奖励（id、名称、数量；负数=可选奖励） | bp.java:1112-1180 + 字符串 433/434 |
| `J` | 经验（"增加经验N点"） | bp.java:1112 + 字符串 443/444 |
| `K` / `L` | 银币 / 铜币（"增加 银币N"） | bp.java:1122 + 字符串 398/399/445 |
| `ah` / `ai` | 声望值 / 国家贡献度 | bp.java:1136-1144 + 字符串 410/412 |

★ az **没有金币奖励字段** —— 客户端任务窗只画上面这些；金币仍由服务端 `grantGold` 发放，
并通过 `xalter_money1` 增量在 HUD 上体现（§16）。

`p` 落在 10000..59999（物品 id 段）时客户端会额外画物品图标，数量取 `r`
（bp.java:1100-1110）——所以收集任务把物品 id 写进 `p` 就能显示图标。

### 14.6 任务前置条件：`d..o` 三组门禁的真实语义

`az` 全量里的 `d,e,f,g` / `h,i,j,k` / `l,m,n,o` 是三组**前置条件**，不是随便填的
（`bp.java:981-1013` 把它们装进 `bp` 的 14 参工厂，`bp.java:771-792`）：

```
组 i：code(i8) op(i8) param(i32) expected(i16)
```

- 客户端只把 `code > 0` 的组算进条件数（`s7`），所以**写 0 等于该组不启用**
  （门禁 `bp.java:457`：`if (by2 <= 0) return true;`）。
- `op`（`bp.java:549-577`）：**0 = ≥、1 = ==、2 = ≤**；其它值恒 false。
- `code` 是条件码，**默认分支就是属性 id**（`bp.java:530-543`：`object.c(code)`），
  所以 `10`=等级、`4`=力量、`41`=护甲……与 `bv.c(byte)` 同一个 id 空间。
- 特殊条件码：

| code | 取值 | 证据 |
|---|---|---|
| 82 | `az.h(param)`（任务状态位，见 §13） | bp.java:471 |
| 83 | 背包里 `param` 物品的数量 | bp.java:465（`am.d`） |
| 84/85/86 | 任务状态 1/2/3（`az.a(code−84+1)`） | bp.java:500 |
| 87 | `az.d(param)`：该任务**已接**（`aj` 列表） | bp.java:475 |
| 88 | `az.a(param)`：该任务**已完成**（`ak` 位图） | bp.java:481 |
| 89 | `am.c()`：背包**已用格数** | bp.java:508 |
| 108 | `ai.T()` | bp.java:515 |
| 110 | `ai.K()`（是否在城里/安全区） | bp.java:519 |
| 111 | `ai.G()` | bp.java:525 |

- 另有特例（`bp.java:534-537`）：`code == 13 || code == 14` 且 `expected == 0` → 直接通过。
- `code == 94` 且 `ai.V() && !ai.W()` 时**强制不通过**（`bp.java:579-581`）。

服务端实现：`protocol.missionRow()` 按上面的字节序写三组；
`handlers.questWireRow()` 只从内容里**确实存在**的字段生成条件，避免凭空造限制：

| 内容字段 | 生成条件 |
|---|---|
| `minLevel`（>1，或 `level`） | `{code:10, op:0, expected:lv}` 等级 ≥ lv |
| `requiresItems[0]` | `{code:83, op:0, param:defId, expected:count}` 持有道具 |
| `requiresQuest`（或 `chainPrevId`） | `{code:87, op:1, param:id, expected:1}` 前置任务已接 |

没有这三类字段时三组全写 0（= 不设限制），因此不会把老内容意外锁死。

**结论**：`options.p` 不需要放任务 id——任务走 bit14 定义 + type12 命令，`options` 只服务进战。

## 十五、r20 背包窗（12-13 收尾）

`bi.b case 20`（bi.java:7229）：`ai.bg == 100` → 邮件（be 列表，`ai.x`）；
否则 → `ai.w(byte[],Vector)` @ ai.java:4568 → `[u8 head][i16 status][cf 行]` → `bi.d(vector)` 开窗。

cf 行（ai.java:2631-2662）：
```
i32 a, i32 b, utf c, utf e, utf f,
i32 l, m, n, o, p, q, i32 h, i16 k, u8 s,
i64（读掉）, i64 r,
u8 有物品? → 非 0 再跟一个 bu（ai.b(dis)）
```
服务端数据源已从「地图静态 `cfItems`」改为**玩家真实背包**：
`a`=背包行 uid、`b`=defId、`c`=名字、`e`=描述、`h`=数量，其余 0。
渲染层（`bi.d` @9929 / `bi.z()`）对 `l..q/k/s` 的用法未逐一核实，所以不给猜测值。


### 15.1 背包窗字段渲染（bi.z() @9832 + cf.java）

| 字段 | 渲染/判定 |
|---|---|
| `c` | 名字（等于 `av.d(26)`="System" 或 "GM" 时红色高亮） |
| `r` | **获得时间（ms）** → `月/日 时:分`（左列） |
| `s` | 状态位：**0=Unread**、2=已接收、3=已删除、4=已拒收（字符串 572-574）→ 普通物品必须 **1** |
| `a()` | `k>0 || l..q 任一>0` → 追加标记 |
| `b()` | `h>0 && k>0` → 追加 `(Items)`（字符串 11） |
| `c()` | `o/p/q 任一>0` → 追加 `(收费)`（字符串 262）；`l/m/n>0` → `(金钱)`（字符串 380） |

★ 旧实现 `s` 恒为 0 → 背包里**每件物品都显示 "(Unread)"**；`r` 恒为 0 → 时间列显示 1970。
现在 `items.addItem` 记录 `at`，`cfListResponse` 用 `big64(r)` 写时间，`s` 固定 1。

### 15.2 背包新增的增量通道：`ce type14 / e=1`

`ce.java:1484-1560` `case 14` 的子命令：

| e | 行为 |
|---|---|
| 1 / 12 | `f>0` → `am.a(itemDef, count)` **加物品**；`f<0` → `am.a(defId, -f)` 扣 |
| 2 | 移除槽 `g`（带装备校验） |
| 3 | 清槽 `g` |
| 9 | 改数量（槽 `g`，`f` 增减，上限 99，并推任务进度） |
| 15 | 用模板补全装备行显示字段 |

12 字节（`ce.b(byte[]) case 14` @ ce.java:2219-2224）：
`[0]=14 [1..4]=l(i32) [5..8]=m(i32 defId) [9]=e(u8) [10]=f(i8 数量) [11]=g(u8 槽位)`

★ `f` 是 **i8**（±127），所以 `handlers` 按 127 拆条；加物品不需要槽位（`g` 被忽略）。
服务端 `items.addItem()` 自动 `push.bagAdd()`，与只接受负增量的 `xalter_bag_change`（§16.5）互补。


### 15.3 邮件列表行（be）与 id 宽度 ★ 踩过

`bi.b case 20` + `ai.bg == 100` → `ai.x(byte[], Vector)` @ ai.java:4613-4632：

```
[u8 head=20][i16 status][u8 条数] + 每行 [u8 a][utf c][i32 b]
```
- `a` 是**有符号字节**（`readByte()`）：**255 → -1**，客户端把 -1 当特殊分隔项；
- `c` = 标题；`b > 0` → 列表显示 `"(N Unread)"`（bi.java:7246-7250）；
- 回读 id 走 `xread_mail <id>` / `xalteropenmail <id>`，都是**整数**解析。

所以邮件 id 必须**同时**是整数且落在 **1..254**。早先改用 epoch 级整数（~1.7e9）会被 `u8` 截断成垃圾，
历史 `mail_xxx` 字符串则被剥数字后撞号。现在 `mail.nextId(player)` 取「本角色内 1..254 的最小未占用序号」
（客户端只带自己的 pid 回读，不需要全局唯一），`toProtocolRow.b` 改为未读标记（已读 0 / 未读 1）。


### 15.4 `bu` 物品行的两个 16 位陷阱

`ai.b(DataInputStream)` @ ai.java:2667-2700 的公共头：
```
i16 l  → 客户端用 av.c(short) 读（av.java:1192-1197：负数 +65536 = **u16**）
i16 i, utf m(名), utf q(描述), i8 s, i8 r(=类型), i8 p, i32 B, i8 j, i8 A,
i16 k  → 过期时间：**-1 = 永久**；否则 r==27 用「天」，其余用「分钟」换算成时间戳
随后按 bu.w()（由 r 推导：27→3、28→5、12..25|36→1、29..31|35→4、其余→2）分支读取
```
- **物品 id 是 u16**：`i16()` 必须按 `& 0xffff` 截断再转有符号，否则 32768..65535 的 id
  在 Node 里直接 `RangeError`（或写出错误值）。
- **`k` 默认必须 -1**：写 0 会被客户端算成 `now + 0` = **立即过期**。


## 十六、三币种：账本 / 兑换 / 增量回推（已实现）

### 16.1 客户端模型

- 三币种就是 `bv` 的 attr **15/16/17**（`bv.J/K/L`），attr **109 → `bv.M`**
  （`bv.a(byte attr, int delta)` @ bv.java:1168-1200）。**增量语义**，且值按
  `(byte)` 截断后用回绕保护（`n>0 && by<0 → MAX_VALUE`），所以单次增量别超过 127。
- HUD/钱包显示读 `bv.c(15/16/17)`（bv.java:305-320）。
- 客户端会先在本地扣（type15 分支，ce.java:1280-1299），所以服务端每次变动都必须回推增量，
  否则显示与账本分叉。

### 16.2 服务端 → 客户端：`xalter_money1/2/3`（走 r13 bit1024 控制段）

字符串表 349/350/351 → `xalter_money1` / `xalter_money2` / `xalter_money3`
（`analysis/i18n-zh.json`）。执行点 bi.java:19506-19525：

```java
if (av.d(349).equals(object[0])) { n = av.a(object[1], 0); ai.g.a((byte)15, n); }
if (av.d(350).equals(object[0])) { n = av.a(object[1], 0); ai.g.a((byte)16, n); }
if (av.d(351).equals(object[0])) { n = av.a(object[1], 0); ai.g.a((byte)17, n); }
```

即**一条命令一个币种、载荷是增量**。服务端实现 `push.moneyDelta()/drainMoney()`
（同周期合并成一条），`economy.recordGold()` 里直接挂了金币增量回推。

### 16.3 兑换：`xexchangemoney1to2 / 1to3 / 2to3 <金额>`

bi.java:18908-18912（窗口 id 66/67/68）：

```java
if (av.d(54).equals(button)) {
  if (s2.j == 66) bi.e(av.d(360) + " " + bI);   // xexchangemoney1to2 <amount>
  if (s2.j == 67) bi.e(av.d(361) + " " + bI);   // xexchangemoney1to3
  if (s2.j == 68) bi.e(av.d(362) + " " + bI);   // xexchangemoney2to3
  bI = 0;
}
```

**客户端只发金额、不参与汇率计算**——它等待 `xalter_money*` 把结果画出来。
所以汇率是纯服务端策略：`economy.EXCHANGE_RATES = { '1to2':100, '1to3':10000, '2to3':100 }`
（1 金 = 100 银 = 10000 铜）。

### 16.4 登录同步

客户端 `bv.J/K/L` 初始为 0，登录（r=65）时服务端把权威余额当**增量**推一遍；
之后只推变动量。注意 r65 会 `baSyncedMap.delete(pid)`，下一次 r13 走 BASE（不含 bit1024），
所以货币命令会在再下一次带 b=1024 的请求里下发（不丢，只是晚一拍）。

### 16.5 `xalter_bag_change <defId> <delta>`（已接）

bi.java:19526-19530：`if (delta < 0) ai.g.bN.a(defId, -delta)` → `am.a(int defId,int count)`
@ am.java:262-287：按 **defId** 从槽 20 起逐槽扣减，扣完再回退该 defId 的收集任务进度。

- **只接受负增量**（客户端条件写死 `delta < 0`），所以只能镜像「回收/消耗」；
  新增物品仍走 bit4 整段（`ai.c(dis)` 会整体替换背包模型）。
- 服务端：`items.removeItem()` 自动 `push.bagDelta(pid, defId, -count)`，
  同一 defId 按心跳周期合并成一条。


## 十七、谁是权威：客户端本地事务 vs 服务端回推

### 17.1 客户端会先做完本地事务再上报

`ce type15 e=6`（商店购买）在 `ce.java:1418-1471` 是**完整本地事务**：

```java
if (c((byte)15) < 金) 失败;  if (c((byte)16) < 银) 失败;  if (c((byte)17) < 铜) 失败;
if (金 > 0) player.a((byte)15, -金);
if (银 > 0) player.a((byte)16, -银);
if (铜 > 0) player.a((byte)17, -铜);
... 材料模板 aj/am/ap 也按 al/ao/ar 扣 ...
bN.a(bu, (short)1);          // 本地加物品
```
type14 同理（本地改背包 → 事后上报）。

### 17.2 因此这两类命令必须「静默」

服务端处理 type14/15 时只落账本、**不回推** `xalter_money*` / `ce type14`，
否则客户端会**双扣三币 + 双加一件物品**（服务端回推会被再次应用）。

实现：`push.inSilence(pid, fn)`（可嵌套、异常安全），`moneyDelta/bagAdd/bagDelta/questProgress`
在静默期直接丢弃；`activities.dispatchCommands` 里 type14/15 整体包在里面。
服务端/HTTP 发起的变更（`shop.buy`、GM 补发、拍卖结算…）照常回推——客户端那时没有本地扣。

### 17.3 商店计价：三段价就是 `cb.as/at/au`（已对齐）

商店条目 `cb`（ai.java:4027-4062）尾部就是**三个独立价格**：

```
bu + (i16 aj, utf ak, i8 al) ×3（三种材料） + i32 as, i32 at, i32 au（金 / 银 / 铜）
```
购买时客户端直接 `player.a((byte)15, -as)`、`(byte)16, -at`、`(byte)17, -au`
（ce.java:1419-1445），**不自己拆价**。

旧实现 r76/108 发的是 `m.merchants`（`as/at/au` 全 0）→ 客户端认为商品 0 价，
而服务端 `shop.buy` 扣 `v1` → 显示价与实扣价分裂。
现在 `handleMerchant` 统一从 `shopItems` 生成：`as = 单价`、`at = au = 0`，
与 `shop.buy` 逐字一致（`test/shop-merchant.test.js` 钉住）。
若内容要混用银/铜，把单价拆进 `shopItems` 的 `v1/v2/v3` 并在 `handleMerchant` 里映射即可。


## 十七·农场（12-15）

- **进入**：`ce type4 e=10 f=10 m=0x20000000|owner`（bi.java:19201
  `co.d(pid)`）；服务端把 pendingMaps 记成该 id，r13 头 n3 原样返回。
  `world.getMap` 对高 bit id 会回落 1 号图，**不能**用 dest.id 覆盖。
- **r13 bit25（0x2000000）农场段**（ai.g(dis) @ ai.java:3046）：
  ```
  u8 4            // >0 才解析
  i32 owner
  UTF name
  i16 points
  u8 aY / u8 aZ / u8 ba
  u8 n
  每栋: u8 kind, u8 level, u8 slot, u8 objId, u8 layer, u8 flag
  ```
  客户端用 `co.a(objId, layer)` 找场景 r 对象并把 `ap` 挂上去。
  农场图实测对象：(13,1)、(14,2)、(9,8)、(7,9) → slot 0..3。
  非农场图收到 bit25 必须回 `u8(0)`（空段），否则后续段错位退回登录。
- **农场场景（bit11/2048）**：id 必须是 `0x20000000|owner`
  （`co.c(id)==2` 才走 `bi.java:18918` 农场建筑分支）。地形复用
  1 号图，props 追加 4 个 `id=9700+kind` 的 ap 对象，位置与
  bit25 建筑一一对应；建筑格写入碰撞位图（不可走，可隔格点）。
- **建筑点击（bit13/8192）**：4 个 `bz=0`（无精灵，`ba.d()` 不改
  状态 → `co.c()` 返回真实 ba）的 ba，`bk=slot+1`，`bj=0`，
  `b=-1`（不自动触发）。`co.e(bk)` 用 `bk-1 == ap.i` 反查建筑。
- **静态段只发首包**：场景 2048 / 贴图 524288 / ba 8192 只在进图
  第一个 r13 下发；重复下发会让客户端反复重建地图。
- **农场建筑贴图**：bit25 每栋第 2 字节（ap.c/level）写 0，客户端
  `ar.a(ap.b, 0, null)` 才会去 JAR 找 `/building/<id>.spr`
  （写 1 会打包成 `/building/75237.spr`）。JAR 侧由
  `tools/inject-art.mjs` 注入 `.spr/.fr/.png` 三件套；`.spr` 必须带
  动作段与状态段（`r.a()` 依赖 `ar.e` 计算绘制边界）。
- **r105**：
  - type=1 生产总览：`[105][i16 1][u8 n] + n×[u8 a,c,g + i32 剩余秒]
    + UTF label + u8 b + i32 总秒`；
  - type=2 建设管理：`[105][i16 2][u8 n] + n×cs(a,c,b,p,s,...)`；
  - type=3 建筑详情：`[105][i16 3]` + ai.p case 3 布局
    （c,b,a,g,h,i/UTF k,j/UTF l,o,秒,f,d,bi.e,bi.h）。
  - type3 的请求 `tid` = 农场主人（`ai.aW`），`pos` = 建筑 slot。
- **命令**：`xfarmcreate <1..5>`、`xfarmdelete`、
  `xfarmproduce <slot> <workers> <item1> <item2>`、`xfarmharvest <slot>`、
  `xfarmupgrade <slot> <1|2>`、`xfarmguarder <1..4>`、`xfarmsteal <slot>`。
- **升级**（窗口 155，`bi.java:11928/11934`）：
  mode 1 = 农场点（`等级×100`），mode 2 = 矿洞水晶 ×等级（`t5 305/306`）。
  r105 type=2 的 cs 行带 `s>=0` 与 `u/v/w`（积分/道具需求/道具名），
  客户端 `cs.b()/c()` 才会显示真实升级费用；最高 10 级。
- **守卫**（窗口 158，`bi.java:15904`）：`t.a(1..4)` 1000/3000/5000/10000 农场点，
  `t.b` 初级/中级/高级/超级守卫；雇佣后 24 小时保护（t5 295），
  守卫 HP=40/80/140/220，偷菜伤害 = 小偷等级×10。
- **偷菜**（窗口 157，`bi.java:11880`）：只能偷当前参观的他人农场
  （`enterFarm` 记录 `player.farmVisitOwner`）；建筑已成熟才可偷，
  无守卫或击败守卫后产物进小偷背包、目标建筑置 idle；自家人不可偷。
- 测试：`farm-minigame.test.js` 4 条（升级两模式、守卫、偷菜/守卫战、命令通道）。

## 十七·家园（12-15）

- 客户端 `Home → Into the home` 固定 `ce type4 e=10 f=10 m=121`
  （bi.java:13667 `ce.b(10,10,pid,121)`）。服务端按普通地图处理：
  pendingMaps=121 → r13 头 n3=121 → 客户端 `ai.aJ=121`。
- 121 号图是室内图：12×12、边界 walk=false、落点 (10,10)；
  (10,9) 放传送门回 1 号图（移动后 `world.portalAt` 写入 pendingMaps）。
- PG 权威模式启动时 `applyDbMaps(...,{mergeContentOnly:true})`：
  只合并 PG 缺失的 content-only 地图（121），不覆盖库里已有的图。

## 十七·家园/温泉（r=51/52）

- `r=51&type=1|2&pid`：仓库/温泉信息，响应是 `bt` 布局
  （`ai.m @ ai.java:2976`）：`[51][i16 0][i16 k][u8 a][u8 b]`
  `[i32 c][i32 d][UTF j][i32 e][i32 f][i32 g][i32 h][i32 i]`。
  `b` 是「当前等级+1」（`bt.a()` 显示 `b-1`），`i>0` 表示升级中。
- `r=52&pid`：温泉可领物品，`[52][i16 0][i32 n] + n×[i32 id][UTF 名称]`。
- 命令：`xhome_upgrade1`（仓库）、`xhome_upgrade2`（温泉）、
  `xhome_get_item <id>`（每日一次，进背包）。
- 注意：`r=51/52` 在客户端**只**用于家园/温泉；此前的
  「竞技场详情/排行」标注是误标。

## 十八、r=33 结算声明的校验（12-13 反作弊）

### 18.1 客户端上报的字段（ai.a(cr,int) @ ai.java:2037-2097）

```
r=33 &pid= &mgid=<组id> &bs=<1 我方全灭 | 2 敌方全灭> &p=<TEA 日志>
     &hp=<cr.j> &mp=<cr.k> &ehp=<ai.g.U> &emp=<ai.g.V> &seed=<cr.a>
```
- `p` = `ce.b(Vector)`（整场动作序列，每条 4 字节 `[type][e][f][g]`）
  → `an` 混淆（TEA，key = `"0"+seed+bZ`）→ hex。服务端 `tea.unsealBytes` 可解。
- `ehp` 是客户端自报的结束血量；`seed` 必须等于 permit 里记录的种子。

### 18.2 动作类命令（cr.java:500-535 的 kind 映射）

| type | kind | 含义 |
|---|---|---|
| 51 | 1 | 普通攻击（20 帧） |
| 53 | 2 | 动作 |
| 54 | 5 / 6 | 动作 |
| 56 | 4 | 动作（4 帧） |
| 55 | 3 | 技能（`i`=技能 id、`j/k` 参数） |
| 58 | 7 | 动作（`i/j`） |

**胜利的日志里必然出现其中之一**。

### 18.3 校验规则（`clientReplay.verifyBattleClaim`）

默认开启、只拒「可证明不可能」，因此不会误伤正常玩家：

| 规则 | 说明 |
|---|---|
| `hp_negative` / `hp_out_of_range` | `ehp` < 0 或 > 32767（16 位属性上界） |
| `victory_without_action` | 报胜、日志可解且非空、但**没有任何动作类命令** |
| `victory_without_log` | **仅 `EMPIRE_VERIFY_BATTLE=1`**：报胜却完全不带日志（自动战斗路径未验证，默认不判） |

拒绝时回 `-113 结算声明无效(...)`，且**在发奖/掉落之前**返回——不会产生任何副作用。
permit 层面的图/组/种子不符仍是 `-112`（§10.2，默认就是 strict）。

### 18.4 公式一致性（为什么可以继续收紧）

把客户端引擎（`cr.java`）与 `FORMULAS.md`（助手 APK 的 GameBattle）逐条对比：

| 公式 | 客户端 | 助手/FORMULAS | 一致 |
|---|---|---|---|
| 近战抵抗 | `((c41+c52−c62)*150/100)/(c10+12)`，夹 0..75（case 66） | 同 | ✅ |
| 远程抵抗 | 同上用 `c53`（case 67） | 同 | ✅ |
| 命中率 | `max(30, c56+技能−c55)`（case 70） | 同 | ✅ |
| 元素命中 | `max(10, c72+技能−c58)`（case 72） | 同 | ✅ |
| 近战伤害 | `(100−抵抗)*AP*rand(95..105)/10000`，死亡半伤、下限 1（case 63） | 同 | ✅ |
| 魔法伤害 | `(c51+技能+rnd)*元素命中*rand(95..105)/10000`，下限 1（case 65） | 同 | ✅ |

★ 唯一的口径差：抵抗公式里减的「破甲」在客户端是 **`c(62)`**（cr.java:1297/1312，
由装备武器 power 39/40 推导，bv.java `case 62`），而 helper 侧写的是 `124`（另一套 id 空间）。
`powers.ID` 现补 `ARMOR_PEN_CLIENT = 62`，`clientReplay.resistOf()` 用 62 并保留 124 兜底；
我们的 `fighterOf` 目前不填 62（等于 0 破甲），所以预测伤害**偏保守**——重放仍只记录、不硬判。

所以**公式本体不需要重写**，`clientReplay` 已按 cr.java 的掷骰顺序复刻。
继续收紧（用重放结果硬判）的前提是「属性输入」（等级/装备→c41/c52/c10…）与客户端完全一致——
这一项仍未验证，所以重放目前只记录，不作为拒绝依据。


### 18.5 真实样本验证与客户端属性口径（12-13）

**真实样本**：`/tmp/empire-capture/requests.jsonl`（12-10 真机抓包）里共 53 条 r=33，
其中 49 条带 `p`；用 `bZ="0"` 解出 **48 条**，用 `verifyBattleClaim` 全量跑一遍 →
**48/48 通过，零误判**。样本已内嵌成回归夹具 `test/real-battle-samples.test.js`
（反作弊规则只要误伤一条真实日志就是事故，这组断言是上线硬门槛）。

另外 53 条样本里 **`ehp > hp` 一次都没出现**——但治疗技能理论上可以突破，
所以只作为观察记录，**不当作硬规则**。

**客户端属性口径**（`clientReplay.clientFighter`，仅重放用）：

| 属性 | 客户端公式（bv.java） |
|---|---|
| `c(52)` 近战防御 | `(2*c(5) + c(9)) * 5 + k(58)` → `×(k(28)+100)/100` → `+ 字段 p` |
| `c(53)` 远程防御 | `(2*c(9) + c(7)) * 5 + k(59)` → `×(k(29)+100)/100` → `+ 字段 q` |
| `c(41)` 护甲 | `bN.b(41) + c(40)`（`am.b(41)` = 装备槽 0..19 的 attr41 之和） |
| `c(10)` 等级 | 直取 `bw` |
| 非出战（`!D()`） | 直接用缓存字段 `p` / `q`，不重算 |

其中 `c(5)=体质`、`c(7)=意志`、`c(9)=敏捷`；`k(id)` 是装备 power 合计。

★ 这套口径**只给重放/校验用**，服务端 PvP 平衡仍走 `stats.fighterOf`——
一次「对齐」如果同时改掉 PvP 伤害曲线，需要真机样本回归，目前没有。

**为什么重放还没升级为硬判**：重放要做等价判定，除了公式与属性，还依赖
① 装备词条 power→attr 的完整聚合（`am.b/am.c` 的槽位与百分比语义）、
② 技能数值表（原作在服务端，客户端只有界面文案）、
③ 一份**带属性快照**的真实样本（抓包里只有 `p`/`hp`/`ehp`，没有当时的攻防数值，
    无法反推预测 HP 是否全等）。这三项齐了才把 `EMPIRE_VERIFY_BATTLE` 从「记录」
换成「拒绝」，否则会造成误伤。


### 18.6 响应抓包（为等价证明补数据源）

`server/src/capture.js` 以前只落 `requests.jsonl`。重放要做「预测 HP == `ehp`」的等价证明，
**光有请求不够**：r=33 的 `p/hp/ehp` 里没有当时攻防数值，必须把同一场战斗前后的
`r13 bit1`（玩家实体）/ `r87`（属性表）响应一起留下来，才能反推客户端用的属性输入。

现在 `makeCapture()` 额外提供 `capture.response(url, status, buf)`，与请求同一个开关
（`EMPIRE_CAPTURE_DIR` 存在即开），写入 **`responses.jsonl`**：

```json
{"seq":1,"ts":"...","url":"/m/h?r=65&pid=1","status":200,"bodyHex":"41ff8f00...","bodyLength":1234}
```

⚠ 响应里含会话 key（r=60）等敏感字段，捕获目录只应放在本机开发环境。

**拿到样本后就能做等价验证**：挑一场带 `p` 的 r=33，找它前后同 pid 的 `r13&b=2`（玩家实体）
与 `r87`（属性），用 `clientFighter()` 还原输入 → 跑 `replayBattle` → 对比 `ehp`。
全等再谈把 `EMPIRE_VERIFY_BATTLE` 从「记录」升级为「拒绝」。


## 十九、Top 菜单：r=56 分类表 + r=55 排行榜（12-13 语义修正）

### 19.1 触发链（bi.java）

"Top" 菜单项是 `av.d(780)`（字符串 780 = `"Top"`）：

```
点击 Top（bi.java:13220）
  → 本地有 ai.br/ai.bs 就直接用，否则发 r=56（ai.z() @ ai.java:2135）
  → 响应做成窗口 29 的分类菜单（bi.b(String[],int[]) @ bi.java:19677）
  → 点分类（bi.D(s,int) @ bi.java:12590）→ r=55&type=<code>&page=0&psize=20
  → 列表点某行（bi.f(ae,int) @ bi.java:14620）→ 窗口 31 再换分类（ai.g(name) → code）
```

### 19.2 两个载荷（客户端解析器）

**r=56 分类表** —— `ai.e(byte[]) @ ai.java:4129`：

```
[u8 56][i16 count][(u8 code, UTF name) × count]
```
- 填入 `ai.bs`（code[]）/ `ai.br`（name[]）——这是它们**唯一**的数据源。
- `ai.b(byte)` 用 code 查分类名，r=55 列表的标题就是它（后接 ` (起-止)`）。
- `ai.g(String)` 做 name→code 反查（窗口 31 换分类用）。
- code 是 **u8**；落成 i8 时必须 >0，否则 `ai.g` 返回 ≤0 被当作无效。

**r=55 排行榜一页** —— `ai.C(byte[],Vector) @ ai.java:5561`：

```
[u8 55][i16 status][i16 count][(i32 id, UTF name, i32 value) × count]
```
- 渲染（`bi.b(byte,Vector) @ bi.java:9798`）：两列 `name | value`，
  标题 = `ai.b(type) + " (" + (page*20+1) + "-" + (page*20+count) + ")"`。
- 分页固定 20/页；`sort`/`f` 客户端恒发 0。

### 19.3 更正：以前这两个命令都接错了

| 命令 | 以前的实现 | 实际语义 | 后果 |
|---|---|---|---|
| r=56 | 256 条 UI 文案（`game-strings.json`） | Top 分类表 (code,name) | 点 Top 弹出 256 条乱分类 |
| r=55 | 玩家**已学技能**（id/name/level） | 排行榜一行 (角色/分数) | 点分类看到自己的技能 |

★ UI 文案不来自 r=56：它们在 JAR 资源 `/t4`、`/t5` 里
（`bi.java:6177` → `bs.a/bs.b`，`av.d(n)` 查这两个数组）。
★ 技能列表/详情走 **r=91**（`ai.d(int,byte)` @ ai.java:1696，op=0/1/2/3），
不是 r=55。另：客户端**从不发送 r=79**（全量字节码无 `"r=79"` 字面量），
服务端的 `r79` 注册只是一条永远走不到的路由。

### 19.4 服务端实现

- `server/src/rankings.js`：`CATEGORIES` + `rowsOf(code, players, {page,size})`。
  客户端不内置分类，code 表完全由服务端定义，所以四个分类（等级/战力/金币/竞技场）
  是**内容选择**，不是字节码事实；口径写在模块注释里。
- `handlers.handleStringTable()` → `stringTableResponse(rankings.categoryEntries(), 56)`
  （与 `ai.e` 的字段序完全同构）。
- `handlers.handleRankList()` → `rankRowsResponse(...)`，固定 20/页，未知 code 回退等级榜。
- 测试：`test/rankings.test.js`（7 项，逐字节对拍 `consumed === total`）。


## 二十、游戏内寄售/拍卖闭环：r=93 搜索 → r=92 确认（12-13 语义修正）

### 20.1 触发链（bi.java）

```
寄存菜单 av.d(816)="Consignment items" → cg(14) 对话框（选物品+数量+三币种价格）
  → 确认（bi.java:2771）→ r=92&sl=<19B hex>&type=1      （上架）
"My consignment items" av.d(820) → r=93&type=1            （我的挂单）
搜索框确定（bi.java:2823）        → r=93&type=2&name=..   （按名搜索）
结果框翻页（bi.java:15778）       → r=93&type=2/3&page=..
点结果行 → cg(46) 购买对话框 → 确认（bi.java:2870）→ r=92&type=2（购买）
撤单：bi.java:1198 → r=94&op=4&mid=<au.a>
```

### 20.2 r=92 的 `sl` 是 19 字节命令的 hex

`ai.a(byte,short,int,int,int,int) @ ai.java:1264`（`av.d(byte[]) @ av.java:819` 转大写 hex）：

```
[0]      byte  物品 i（客户端内部字段；byte 截断，服务端不用）
[1..2]   u16   数量        （bu.aa）
[3..6]   i32   金          （bu.ab）
[7..10]  i32   银          （bu.ac）
[11..14] i32   铜          （bu.ad）
[15..18] i32   物品定义 id （bu.l = 行首 u16，av.c(short)）
```

价格由 `bu.a(g,s,c,count) @ bu.java:611` 写入（ab/ac/ad=三币种、aa=数量），
确认前客户端用 `av.b(g,s,c)` 归一化并校验 `ai.g.J/K/L`（金/银/铜，attr 15/16/17）。
服务端按 `1 金 = 100 银 = 10000 铜`（`economy.EXCHANGE_RATES`）折成金币价。

### 20.3 r=92 响应（ai.k @ ai.java:6333）

```
[u8 92][i16 status][UTF msg][u8 result][i16 n][12B × n]
```
- **UTF msg 在 status 判断之前读取**：即使 `status<0` 也必须有 UTF（客户端据此弹框并关窗）。
- `result`：客户端在 `<0 或 ==2` 时关窗；成功给 0。
- `n` 是附带命令（类型 14 的背包变更等），可给 0。

### 20.4 r=93 搜索（ai.a(Vector,byte[]) @ ai.java:6377）

```
[u8 93][i16 status][u8 标记][u8 n]
  n × ( bu, i32 ae, UTF, u8 aa, i32 ab, i32 ac, i32 ad )
```
- **status 必须为 1**：客户端只有 `status==1` 才打开结果框（bi.java:8188）；
  空结果由客户端自己提示（av.d(1238)）。
- `ae` 只展示、不回传（r=92 的 19 字节里没有挂单 id），服务端给稳定序号即可；
  真正成交按 **(物品, 数量, 总价)** 精确匹配挂单——客户端也没有更多信息可用。
- `type`：1=我的寄售、2=按名搜索、3=翻页/过滤（客户端 psize 恒 30）。

### 20.5 更正：r=92 以前被当成「技能学习」

| 命令 | 以前的实现 | 实际语义 |
|---|---|---|
| r=92 | 解析 `sl` 当技能 id 列表，type=1 学会 / type=2 升级 | **寄售上架 / 购买确认** |
| r=93 | 回商店商品列表（itemDetails） | **寄售/拍卖搜索**（我的挂单/按名搜索） |

★ 技能学习根本不走 r=92：它是 `ce.b(f,g,pid,e)` 排进心跳命令块（bi.java:16714）。
这条错误的另一个副作用是**给了外部一个无鉴权的写技能通道**（`sl=1,2,3` + type=0），
现在已删除；`middleware.GUARDS` 也补上了 55/91/92/93/94 ——
改名时曾有 3 个键算成 `undefined` 合并，等于静默丢鉴权，测试已锁死。


### 20.6 再校正：type=2 是「求购」，买挂单走 r=94

菜单与对话框把三条路径分得很清楚（`bi.java:13840-13890`）：

| 菜单项 | 动作 | 请求 |
|---|---|---|
| `av.d(816)` Consignment items | 上架寄售 | `r=92&type=1`（`cg(14)` 确认） |
| `av.d(818)` Acquisition Agent | **发布求购** | `r=92&type=2`（`cg(47)` 确认） |
| `av.d(820)` My consignment items | 我的寄售 | `r=93&type=1` |
| `av.d(821)` My purchase order | 我的求购 | `r=95&type=1` |
| `av.d(822)` Newly acquired information | 最新成交 | `r=95&type=3` |

- 买「已有挂单」不是 r=92，而是 **r=94 op=1/3**：
  · `op=1`：`Z(s,int)` @bi.java:15854（窗口 203 的确认）→ **买 r=93 搜索到的挂单**（`bu.ae` 只在 r=93 行赋值，ai.java:6393）；
  · `op=3`：`ao(88)` 详情对话框确认（bi.java:2806）→ **买拍卖挂单**，`mid=au.a`、`&pos=序号`。
- `r=94 op=2` 的客户端唯一来源是 `av.d(839)="Consignment withdrawn"`（bi.java:15735/15743）
  → **撤回自己的寄售**，不是「卖给商店」（旧实现接错了）。
- `r=94 op=4` 来自 `av.d(827)="Revoke the acquisition of"`（bi.java:1198）
  → 撤销求购/收购（本实现与 op=2 共用 cancel 路径）。
- **挂单 id 必须是 i32 数字**：客户端 `au.a` 是 i32，`r=94` 会把它当 `mid` 回传。
  旧的 `auc_<base36>_<n>` 字符串无法还原，购买/撤单只能靠列表序号猜；
  现在 `auction.nextId()` 用 `liveops.state.auctionSeq` 生成数字串（旧数据回退到序号）。

`r=95` 的 kind（`ai.G @ ai.java:6458`，回包原样回传）：

| kind | 窗口/标题 | 行里读的列 |
|---|---|---|
| 1 我的求购 | `ao(87)` / `av.d(821)` | 只有 `UTF c`（物品名） |
| 2 供货列表 | `ao(88)` / `av.d(831)` | 只有 `UTF b`（供货方/卖家名） |
| 3 需求单 | `ao(89)` / `av.d(832)`「Demand order」 | `UTF c` + `UTF b` |
| 其它/0 | 兜底 | `UTF c` + `UTF b` |

**行字段（`ao.f()` @ao.java:136-183 的三列定义）**：

| 字段 | 含义 | 依据 |
|---|---|---|
| `a` (i32) | 挂单/求购 id（`au.a`，r=94 的 `mid`） | 列点击 → `ai.d(op, au.a, …)` |
| `h` (i16) | **剩余数量** | 列标签 `av.d(256)+av.d(388)` |
| `d` (i16) | **需求数量** | 详情面板标签 `av.d(471)+av.d(388)` |
| `e/f/g` (i32) | **单价**（金/银/铜，`av.a(e,f,g)`） | 列标签 `av.d(834)`「单价」 |
| `c` / `b` | 物品名 / 供货方名 | kind 87/89 用 c，88 用 b（`ao.java:165-171`） |

★ kind=3 的菜单文案（t4 822）英文是 "Newly acquired information"，但窗口标题
`av.d(832)` =「Demand order」，列定义也用 `au.c`（物品名）——它是**别人的求购单列表**，
不是成交记录。服务端实现按后者（窗口/列定义优先于菜单文案）。

**自动撮合（已实现，12-13）**：`auction.placeOrder` 发布求购时会找同物品/同数量的
fixed 挂单立即成交；`auction.sell` 上架 fixed 时也会找同物品/同数量的未成交求购单。
只做整单匹配（不做部分成交），成交价按挂单价、差额退回买家；买家离线也成交。
测试见 `auction-order-match.test.js`。


### 20.7 r=93 type=3：四字节过滤器

搜索框旁的「筛选」菜单（`bi.a(s) @ bi.java:1265-1310`）维护 `av.aO`（byte[4]），
确定后 `bi.q()` 发：

```
r=93&type=3&value=<av.e(av.aO)>&page=&psize=30
```

`av.e(byte[]) @ av.java:1144` 把 4 字节大端拼成 i32，四个字节依次是
`av.x`（部位，38 项）/ `av.u`（品质：全部/普通/精制/稀有/史诗）/
`av.v`（等级段：全部/&lt;10/10-20/…/60+）/ `av.w`（货币：全部/黄金/银币/铜币）的下标。

服务端（`handlers.matchesAuctionFilter`）：

| 字节 | 处理 |
|---|---|
| 0 部位 | 下标 0=全部；1..36 按 `av.x` 分类标签用物品名关键字匹配（剑/斧/刀/弓/杖/坐骑/时装/材料…）；37=返回 |
| 1 品质 | 下标 1..4 → 普通/精制/稀有/史诗，比对 `def.qualityName ?? def.quality` |
| 2 等级段 | `&lt;10,10-19,20-29,30-39,40-49,50-59,60+`，比对 `def.level` |
| 3 货币 | 我们只有金币价：0/黄金 通过，银币/铜币 必然为空 |

★ 空结果必须回 `count=0`（`status=1`）：客户端自己提示「没有寄售请求」。
不要退回静态样例数据，否则搜索/过滤结果会失真（这条已从实现里删掉）。


### 14.7 心跳命令队列的真实 type 分布与 type 4 绝对坐标

用 12-10 的真机抓包（`/tmp/empire-capture/requests.jsonl`）统计所有带 `d` 的请求：

```
by r   : r=12 → 2297 条命令，r=13 → 28，r=15 → 18
by type: 1(移动)·1389  2(转向)·391  4(绝对坐标)·3  12·2  50(进场握手)·558
```

**type 5 不存在**：`ce.i()`（序列化 @ce.java:2474）与 `ce.b(byte[])`（反序列化 @ce.java:2184）
的 switch 都没有 case 5。以前看到的「type 5」其实是
`ce.b(byte e, byte f, byte g, int l, int m)`（@ce.java:570，`o=14`）的**第一个参数 e=5**，
即「使用复活道具」（`av.d(113)`、bi.java:6520/13302）。所以解码器不能给 type 5 编布局。

**type 4 = 绝对格坐标同步**：
```
ce.b(byte e, byte f, int pid, int m)        @ ce.java:570     → o=4
序列化 [0]=4 [1..4]=l [5..8]=m [9]=e [10]=f [11]=g           @ ce.java:2762 同构
客户端执行 ce.java:1137-1147 → bx.b(e,f) @ bx.java:583：bp=e, bq=f, br=bs=*24
```
真机样本：`0400000013 00002329 03 04 00` → l=19、m=9001、e=3、f=4。
服务端处理：把权威位置设为 `(e*24, f*24)` 像素（不判碰撞——这是客户端已完成的落点），
且只在队列 pid 与请求 pid 一致时应用。以前 `moveCommandsOf` 只认 type 1/2，
这条命令被整包丢弃 → 服务端位置落后，下一帧 r=13 会把角色拉回旧格。

**type 12 布局补齐**（真机样本 `0c00450945200000`）：
```
[0]=12 [1..4]=l [5..8]=m [9]=e [10..11]=i       @ ce.java:2391
样本 → l=19, m=4524357, e=32, i=0
```
此前 `LAYOUTS` 没有 12，字段全丢（`mapped=false`）。

服务端实现：`commands.LAYOUTS[12]`、`handlers.isMoveCommand` 接受 type 4、
`applyMovesFor` 在移动批次里应用绝对坐标（心跳与 r=15 共用）。


### 14.8 type 15 的子码（ce.java:1251-1478）

`ce type15` 是「客户端本地已经做完交易，再上报服务端补账」的通用镜像通道：

| e | 客户端本地行为（证据） | 服务端镜像 |
|---|---|---|
| 1 | 按 `ai.c(id)` 物品的 `V/W/X/Y` 成本扣三币+109，加物品（1250-1279） | `shop.buy`，但**仅当当前地图商店确实卖这个 id** |
| 2 | `j` 是**背包槽位**，卖出 `f` 个，按 `B×数量` 加钱（1280-1294） | `shop.sell`（先按槽位取 defId） |
| 3 | 按技能 `bz` 的 `V/W/X/Y` 成本学/升级（1296-1360） | `skills.learnSkill` |
| 4 | **技能点加点/升级**：`bv.e(j)` 取已学技能 → `bz.c(实体)` 按等级三角算花费（1366-1404），调 attr 78（技能点）+ 三币 | `skills.upgradeSkill`（静默） |
| 5 | 使用复活道具：客户端 `am.a((byte)92)` 找 `bu.D/F==92` 的物品（am.java:71-79），本地**什么都不做**（`case 5: GOTO lbl652`，1413-1421） | 服务端复活：`attr.revive(pct)` + 消耗 1 个 |
| 6 | 按商店定义 `ai.d(id)` 的 `as/at/au` 三段价买（1422-1477） | `shop.buy`（与 §17.3 同源） |

★ 全部包在 `push.inSilence` 里：客户端已本地改过，服务端只落账本，
否则会双扣/双加（§17.1）。


### 14.9 type14 e=5：复活道具由服务端生效

- 客户端唯一构造：「使用复活道具」`av.d(113)` → `am.a((byte)92)` 在背包里找
  `bu.D == 92 || bu.F == 92` 的物品（**attr 92 = 复活百分比**，powers.js:93），
  再发 `ce.b(5, 0, 槽位, pid, bu.l)`——`5` 是 e 字段，命令类型固定 14（ce.java:570）。
- 客户端执行分支 `case 5` 直接 `GOTO lbl652`，即**本地不产生任何效果**；
  所以这条必须由服务端补：`attr.revive(player, pct)`（hp<=0 时
  `hp = min(pct×maxHp/100, maxHp)` 且 `status=0`，attr.js:41-52 / m.java:1536-1549），
  成功后扣 1 个道具。
- 活着时使用返回 `not_dead` 且不消耗；没有 attr 92 的物品返回 null（不猜效果）。


### 20.8 再校正：op=1 也是「买挂单」，商店购买根本不走 r=94

- `op=1` 的 `mid` 是 `bu.ae`；`bu.ae` 只在 r=93 搜索行里被赋值（`ai.java:6393`），
  商店 r=80 的行没有 `ae`（`ai.b(DataInputStream) @2667` 不读它）。
  所以 `op=1` = **按挂单 id 购买**（与 op=3 同一类动作），不是 `shop.buy`。
- 真正的商店购买走 `ce type15 e=1/e=6`：客户端先按 `V/W/X` 或 `as/at/au`
  本地扣三币 + 加物品（`ce.java:1250-1477`），再上报服务端补账（§14.8）。
- 服务端 `handleCommandResult` 的 op=1 现与 op=3 共用挂单解析（id → `au.a` → `pos` 序号），
  `op=2` 撤单、`op=4` 撤销收购不变。


### 20.9 r=94 op=4 = 撤销求购单（退还托管）

- 触发：`av.d(827)="Revoke the acquisition of"`（`bi.java:1198`，对象是 r=95 的 `au` 行）。
- r=95 `kind=1` 的行就是「我的求购」：行首 `a` = 求购单 id。
  所以 op=4 先用 `mid` 找 `auction.listOrders({buyerPid})`：
  · 命中 → `auction.cancelOrder`，把 `escrow` 金币退回买家，`action=4`；
  · 未命中才回落到「撤挂单」（旧行为，兼容 `au.a` 是挂单 id 的界面）。


### 20.10 r=95 行字段最终口径：h=剩余数量、d=需求、e/f/g=单价

之前把 `h` 当总价、`e` 当物品 id、`g` 当 pid，全部来自“按猜测复用”；
按 `ao.f() @ao.java:136-183` 的列定义纠正为：

- `h` = 剩余数量（列标签 `av.d(256)+av.d(388)`）；
- `d` = 需求数量（详情面板标签 `av.d(471)+av.d(388)`）；
- `e/f/g` = 单价三币种（列标签 `av.d(834)`，金额由 `av.a(e,f,g)` 格式化）；
- `a` = 挂单/求购 id；`c` = 物品名；`b` = 供货方名。

服务端存的是**总价**（挂单/求购的 `price`），显示时按 `ceil(total/count)` 折成单价。
kind=3 也从「最新成交」纠正为「别人的求购单列表」（标题 `av.d(832)` Demand order）。


### 14.10 type15 e=4/e=5 与「进入活动地图」的落点

`ce type15` 剩余两个子码（`ce.java:1366-1418`）：

| e | 客户端行为 | 结论 |
|---|---|---|
| 4 | `bv.e(j)` 取**已学**技能 `bz`；`f==1` 时目标换成坐骑/宠物（`bL`）；`bz.c(实体)` 按 `(o/b)*(b+1)*b/2` 算花费，调 attr 78（技能点）+ 三币 | **技能点加点/升级**；服务端用 `skills.upgradeSkill` 镜像（倍率待真机样本对齐） |
| 5 | `av.d(1010)`「Close shop」：`entity.bn=0` + `bag.bN.a()` 清理 | **关闭商店的本地清理**；服务端无对应状态，返回 null |

★ 注意区分：`case 4/5` 在 `ce.java:859` 的**顶层** switch 里是 type 4/type 5 的执行；
`case 15` 内部再嵌套一层 e 的 switch（1248-1478）。「关闭商店」命令由
`ce.b(5,0,0,0,0,pid)`（o=15，`bi.java:13270`）构造，`5` 是 e 而不是 type。

**「Enter event map」的落点**（cq.java:151 / bi.java:16714）：

```
ce.b(ah.f, ah.g, pid, ah.e)   // 4 参重载 o=4 → e=ah.f, f=ah.g, m=ah.e
```
- `ah.e` = **目标地图 id**（`ah.e > 0` 才会显示「Enter event map」，cq.java:100-106）；
- `ah.f/ah.g` = **进入格坐标**（type4 执行 `bx.b(e,f)`，br=*24）；
- 服务端 `activities.r91Rows` 从内容读 `enterMap/mapId/targetMap` 与
  `enterX/enterY`，没配就发 0（客户端自动隐藏入口）；
- `dispatchCommands` 先用 `isMap`（真实地图 id 集合，**不能用 world.getMap**——
  它对未知 id 回落到 maps[0]，会把活动 id 当地图）判定，命中则
  `pendingMaps = {map, x=e*24, y=f*24}`，下一次 r=13 生效。


### 14.11 r=91 op=2/3：活动选项（投票/报名）

- **op=2**（`ai.n(aid)` 为真、即 id≥10000）返回 `(i,j)` 选项对：
  `i` = 选项 id，`j` = 标签；客户端把它做成窗口 164 的菜单
  （`bi.java:6774` `a(ah)`：第一项是 `av.d(961)` 取消、id=-1）。
- **op=3**：选中后发 `r=91&aid=&op=3&arg=<选项 id>`
  （`bi.java:1335-1345`）；`arg<=0` = 取消项。
- 响应 mode 3 只读 `a(i16) + d(UTF) + k(UTF)`，`k` 用标题
  `av.d(962)="Vote"` 弹框（`bi.java:8163-8172`）。
- 服务端：`activities.detailOf` 的 `entries` 来自内容 `options:[{id,label}]`；
  `activities.submitOption` 记录 `player.activities[id].vote`（`arg<=0` 清空），
  非法选项/未知活动回 `k="操作失败"` 且不写状态。


### 14.12 type15 e=4：技能点加点（服务端镜像）

- 客户端唯一入口：技能窗 `av.d(57)`（t4 译文 "Skills give"）按钮（`bi.java:16657`），
  构造 `ce.b(4, j==39?1:0, 0, -1, <skillId>, pid)`（`o=15`，`bi.java:357` 六参重载）。
- 执行分支（`ce.java:1366-1404`）：
  1. `bv.e(j)` 从**已学技能表**取 `bz`；`f==1` 时换成坐骑/宠物实体（`bL`）；
  2. `bx.i(j)` / `bx.a(j,false)` 校验可用性；
  3. `bz.c(实体)` 返回花费：`n = o / max(1,b); n = n*(b+1)*b/2`（与当前等级 b 的三角关系）
     ——这是**升级成本**，不是施法消耗；
  4. `entity.a((byte)78, cost)`（attr 78 = 技能点）并走 `bv.a(av.o,true)` 扣三币。
- 服务端镜像：`skills.upgradeSkill(player, skillId)`（校验已学/等级/技能点后升一级），
  在 `push.inSilence` 内执行（客户端已本地扣）。
  ★ 我方技能点模型（`def.upgradeCost`）与原版三角公式的具体倍率**待真机 e=4 样本对齐**；
  抓包目录里没有 type15 记录（r=12/15 只有 1/2/4/12/50），所以暂按「扣技能点升一级」实现。


## 二十一、r=30/36 回合包的相位与回显（12-13 修正）

### 21.1 客户端读取顺序（ai.m(byte[]) @ ai.java:4835-4877）

```
u8  head
u8  round      → bi.z.f（回合号，用于技能冷却/30 回合上限）
i32 bid        → bi.z.l
i16 seconds    → av.c(s) 秒；bi.z.g = now + seconds*1000
u8  phase      → bi.z.c = phase；ai.aA = phase；phase==12 时提前 return 0（不更新 UI）
ai.o：i16 n + n×12B（ce 动作脚本）+ n×UTF（文案）
u8  固定丢弃
ai.u：u8 count + count×(u8 频道,i32 pid,UTF 名字,u8 长度,bytes)
```

### 21.2 合法相位来自客户端引擎（cr.a() @ cr.java:160-181，javap 已核对）

```
b(1) && b(2) → 3      一方无可用单位 → 2 / 1
双方都能动：round>=30 → 4，否则 → 5（继续）
```

`b(side)` = 该方所有单位都不可行动（死亡/AI/已结算）。所以相位只可能是 **1..5**；
**12 不是相位**——它是原版用来表示「本次轮询无更新」的哨兵（ai.m 里
`if (phase == 12) return 0`，不更新 `bi.z.c/aA`）。

### 21.3 修正：兜底包不能把回合/计时清零

旧实现 `battleActionResponse()` 发的是 `round=0, bid=0, seconds=0, phase=12`：

- `round=0` → `bi.z.f=0`，回合数被反复清零（技能冷却、30 回合上限全部错位）；
- `seconds=0` → `bi.z.g = now`，`cr.a(int)` 立刻判定超时；
- `phase=12` 只表示「无更新」，客户端不会进入下一回合 UI。

现在：
- 有会话时 `battles.round()` 照常返回真实回合（相位 1..5、`seconds` 30/1）；
- 无会话兜底 **回显请求的 `rnd`/`bid`**，`seconds=30`，相位 `5`（本轮继续）；
- `r=36` 轮询的响应头回 **36**（`bi.b` 的 `case 30/36` 共用同一个 `ai.m` 解析器），
  便于网关/日志区分。

★ 抓包里 r=36 约 2000 次不是死循环：`bi.p()` 里 `ac = now + 5000`，战斗中每 5 秒
轮询一次；一场 60s 战斗 ~12 次，与 r=35（357 次进场）数量级一致。真正的问题是
上面那三个字段被清零。


### 21.4 收口：type15 e=5 与 r=95 kind=3 为什么不需要服务端动作

**type15 e=5（Close shop）**：
- 客户端 `av.d(1010)` 菜单里 `ai.g.bn != 3` 直接 return；满足时构造
  `ce.b(5,0,0,0,0,pid)`（o=15，`bi.java:13270`），本地 `ce.e()` 先执行，再发
  r=18 状态广播（`ai.a(18, ce.a(true), false)`）。
- 执行分支只做 `entity.bn=0` + `bag.bN.a()`（清理临时行，`ce.java:1406-1418`）。
  服务端**没有商店会话状态**（r=97/98 只是回 `shopEnterResponse/LeaveResponse`），
  所以 e=5 在服务端应为 no-op——`activities.dispatchCommands` 对它返回 null 是正确的，
  不需要再补状态机。

**r=95 kind=3（Demand order）**：
- `ao(89)` 的菜单只有 `av.d(42)` 查看 + `av.d(43)` 返回（`ao.java:63-80`），
  **没有成交/出售按钮**；`av.d(829)`「Sell items」只出现在 `j==88`（供货列表）。
- 所以「卖给出价者」在客户端 UI 上不存在入口；服务端按 kind=3 列出 open 求购单
  （§20.10）即为完整闭环，无需额外卖单接口。


## 二十二、r=28 二级（安全）密码（12-13 补实现）

### 22.1 报文

请求 `ai.a(byte type, String pwd) @ ai.java:1600`：

```
r=28&pid=<角色id>&type=<1 设置/修改 | 2 校验>[&pwd=<明文>]
```

响应 `ai.b(byte[]) @ ai.java:3901`：

```
[u8 28][i16 status][UTF msg][u8 code]
```
- `msg` 在 `status` 判断**之前**读取，所以错误包也必须带 UTF；
- `status<0` → 客户端弹错并中止；否则按 `code` 分支。

### 22.2 客户端对 code 的处理（bi.java:6863-6900）

| code | 行为 |
|---|---|
| 1 | 设置成功：`av.bs=true`、`bo |= 8|16`，弹「保存到手机 / 不保存 / 保护锁说明」菜单 |
| 2 | 校验通过：`av.bs=true`（本次会话解锁） |
| 3 / 4 | 纯本地保护开关位（`bo |= 16` / `bo &= ~16`），服务端不参与 |

### 22.3 服务端实现

- `accounts.setSecondaryPwd(uid, pwd)`：长度 ≥6，存 `secondaryHash = sha256(salt:pwd)`，**不存明文**。
- `accounts.verifySecondaryPwd(uid, pwd)`：未设置 / 不匹配都返回错误；
- `handleQuery28`：type=1 → code 1；type=2 通过 → code 2；错误走 `[28][i16 -1][UTF]`；
  未知 type / 无 pid 保持旧 no-op（code 0），避免旧脚本行为变化。

★ 未核实项：原版是否把二级密码与「保存到手机」短信流程联动（`av.d(337)` 提到短信改码）。
本实现只做服务端校验，不发送短信。


## 二十三、r=27 是国家战争窗口，不是战斗掉落（12-13 修正）

### 23.1 报文（ai.r(byte[],StringBuffer) @ ai.java:3961-4015）

```
[u8 27][i16 status][u8 mode][i16 n]
  mode 1: n × (i32 a, UTF b, i16 c, i16 i)
  mode 2/3: n × 3×UTF
```

客户端的三个窗口（bi.java:6934-6985）：

| mode | 标题 | 列（av.d） | 行字段 |
|---|---|---|---|
| 1 | `av.d(407)+av.d(918)`「War state」 | 382 国家名 / 383 国力 / 920 Military strength | `a`(未参与交互) `b`=国家名 `c`=国力 `i`=兵力 |
| 2 | `av.d(916)`「See fighting」 | 382 国家名 / 921 Share / 920 Military strength | 3×UTF |
| 3 | `av.d(917)`「Information base」 | 923 Stronghold / 382 国家名 / 922 Coordinate | 3×UTF |

请求构造 `ai.a(byte type,int wmap,String warDate) @ ai.java:1620`：
`type=1` 带 `wmap`/`warDate`，`type=2/3` 只带 `pid`。

### 23.2 修正：以前把 r=33 的战利品塞进 mode 1

旧实现把「上一场掉的物品」拼成 `{a:时间,b:"物品名 ×N",c:1,i:defId}` 塞进 mode 1 ——
客户端会在「国家名」列显示物品名。这是读错窗口语义的典型假接通。

现在：

- `mode 1` → `social.warRows()`：遍历未结算战争，攻守双方各一行，
  `b`=国家名、`c`=国库（国力）、`i`=战争储备（兵力）；
- `mode 2/3` → 没有战况/据点内容时回空列表（客户端 `size<=0` 不弹窗，bi.java:6962）；
- 掉落只通过 r=33 的 `inventory` 段与背包下发，不再进入 r=27。


## 二十四、r=45 雇佣兵/角色列表的完整 bv 行（12-13 逐字节复核）

### 24.1 报文（ai.e(byte[],Vector) @ ai.java:2262-2340）

```
[u8 head][i16 status][u8 丢弃][u8 count]
count × bv：
  bk(i32) ba(i32) bj(u8) bl(UTF)        ← id / ba / 类型 / 名字
  bv(u8) bu(u8) bt(u8) bw(u8)           ← 种族/职业/性别/等级（逐字节读，不是位域）
  bz(i32) by(i32) U(i32) V(i16) aC(i32) aD(i16)   ← 外观/坐标/HP/MP/上限
  i(i32) j(u8) k..r(i32×11) v,w(i16×2)
  x..B(i32×5) aa(i32) aj ag ah ai(i32×4) al(u8) ak(UTF)
  丢弃(i32)
  bz[]：u8 n + n × bzRecord（技能，ai.q @ ai.java:3541）
  aq[]：u8 n + n × i32
```

`bzRecord`：`a(i16) b(u8) c(u8) d(UTF) e(UTF) o(i16) f..l(u8×7) n(u8)
p(i16) m(u8) q(u8) r(i16) s(u8) t(u8) u(i16) v(u8)`。

### 24.2 服务端

- `protocol.bvEntity` 的字段顺序与上表逐项一致（含 `aa`、`al/ak`、丢弃 i32）。
- 技能数组、aq 数组固定发 0（服务端尚未给雇佣兵挂技能）；客户端 `u8 n=0` 时
  不进入循环，不会 EOF。
- `protocol.bvListResponse(r, rows)` = `[r][i16 0][u8 0][u8 count]` + bv × count，
  与 `ai.e` 的包装一致；`handleMercenary` 把好友列表渲染成这些行。

### 24.3 测试

`test/r45-mercenary.test.js` 复刻 `ai.e` + `ai.q` 的完整读取（含 bz[]/aq[] 尾部），
用构造行验证 30+ 个字段逐一落位，并要求 `consumed === total`。


## 二十五、r=43 宠物/角色详情的完整字段（12-13 逐字节复核）

### 25.1 报文（ai.a(dis,true,false) @ ai.java:3632-3712）

```
[u8 43][i16 status]
i32 id(<=0 → 客户端返回 null)
UTF name, u8 bzLow, u8 bzHigh, u8 aI, u8 bw(等级), UTF aJ
i32 W X, i16 as aK, u8 j, i32 b k l
i16 N O S R Q P
u8 aL aM aN aO aP aQ
i16 aT aU aV aZ aY aX aW
i32 c e g d f h
UTF al am an          ← 读到 ai 的静态字段（顺序仍要消费）
u8 aR aS, i32 U, i16 V, i16 aq[4]
技能：u8 n + n×(u8 w + bzRecord（ai.q @3541）)
```

注意 `bz = (bzHigh<<8)|bzLow`（先读低字节再读高字节）。

### 25.2 服务端

`protocol.bvDetailEntity` 与上表逐字段一致；`petDetailResponse` = `[43][i16 0]` + 该实体。
服务端从 `player.pets[].skills` 生成技能列表：`u8 n + n×(u8 槽位 + bz 记录)`，
宠物技能窗/战斗自动技能都能读到（`handlePetDetail` → `petSkillRows`）。

`test/r43-pet-detail.test.js` 用构造实体验证全部字段落位与 `consumed===total`，
并覆盖 id<=0 的 null 分支与 `handlePetDetail` 真实链路。


## 二十六、战斗会话与结算幂等表的持久化（重连恢复）

### 26.1 为什么需要

`battles`（PvE/PvP 会话）、`claimSettlement` 幂等键原本都是进程内 Map：

- 服务进程重启 → 正在进行的 PvP 回合状态全丢，客户端重连后 `handleBattleAction`
  只能「补开一场」，血量/回合数从头开始；
- 更危险的是结算幂等表丢失 → 同一 `bid` 的 r=33 在重启后可以**再发一次奖励**。

### 26.2 实现

- `BattleStore` 新增可注入持久化后端：`new BattleStore({ persist, state, save })`；
  默认后端是 `liveops.state` + `liveops.save()`，测试可注入独立对象避免串味。
- 快照字段（均为纯 JSON）：
  - `state.battleSessions = { pid: session }`（30 分钟 TTL）；
  - `state.battleSettled = { "pid:bid": at }`（5 分钟 TTL，与 `settleTtlMs` 一致）。
- 写点：`start` / `startPvp` / `round` / `end` / `claimSettlement` / `resetSettlement`。
- 恢复：构造函数里按 `lastActivityAt ?? createdAt` 过滤过期会话；幂等键同样按 TTL 过滤。
- 生产单例 `battles = new BattleStore({ persist: true })`；测试直接 `new BattleStore()`
  默认不持久化（保持隔离）。

★ 后续（12-13 已补）：`battlePermit` 与 `pvpPending` 也做了同样的快照持久化，见 §27。
多实例仍需要 Redis 级别的共享存储（本实现是单实例重启恢复）。


## 二十七、战斗凭证与竞技场配对结果的持久化（单实例重连）

### 27.1 battlePermit（src/battlePermit.js）

- `BattlePermitStore({ persist, state, save })`：`persist=true` 时把
  `pid → permit` 快照到 `state.battlePermits`。
- 写点：`issue`（新签/刷新）、`consume`、`clear`、`verify` 中判过期删除时。
- 恢复：构造时按 `issuedAt + ttlMs` 过滤；过期项顺手从快照里清掉（避免无限累积）。
- `consumed` 标记一并持久化：重启后已消费的 permit 不会复活（重放 r=33 仍被拒）。
- `verify` 对过期但仍存在的条目返回 `expired`（不是 `missing`），保持排障语义。
- 生产单例 `battlePermits = new BattlePermitStore({persist:true})`；测试默认不持久化。

### 27.2 pvpPending（src/pvpPending.js）

- `PvpPendingStore`：`pid → { opponentPid, at, notified }`，快照到
  `state.pvpPending`，TTL 与心跳/开局判定一致（120s）。
- 心跳推过泡泡后立刻 `set()` 落盘，重启不会重复提示；`delete/clear` 同步快照。
- `handleBattleStart` 重启后仍能用配对结果覆盖客户端 `tid`。


## 二十八、会话绑定（pid ↔ 登录 IP/key）持久化

### 28.1 为什么需要

`middleware.requirePidOwner` 在 strict 模式下查 `sessionBindings`。它原本是进程内
Map：进程重启后所有 `pid → {uid,key,ip}` 与 IP 登录记录消失，正在游戏的客户端
下一次 r=12/r=13/r=33 就会被判 `unbound`（只能等客户端重登）。

### 28.2 实现（src/sessionBinding.js）

- `SessionBindingStore({persist,state,save,saveIntervalMs})`：
  `state.sessionBindings = { byPid, byIp }`。
- 强制落盘：`noteLogin` / `bind` / `clear` / 恢复时清理过期项。
- 滑动续期（`check` 命中后刷新 `at/expiresAt`）在**每个带 pid 的请求**上都会触发；
  JSON 文件后端若每次都写盘会放大 IO，因此按 `saveIntervalMs`（默认 30s）节流。
- 恢复时按 `expiresAt` 过滤 byPid 与 byIp 列表（每 IP 仍限制 `maxLoginsPerIp` 条）。
- 生产单例 `new SessionBindingStore({persist:true})`；测试默认可 `new` 不持久化。

★ 安全说明：快照里含 `key`（账号会话 key），与 `accounts` 数据文件同一信任边界；
多实例部署仍需 Redis 级共享存储，本实现只解决单实例重启恢复。


## 二十九、会话 token 持久化（WS/HTTP 重连）

### 29.1 为什么需要

`sessionTokens` 是进程内 Map：重启后所有 Bearer token 失效，已建连/待重连的
Web 客户端必须重新登录，WS 网关也没法用 token 短路鉴权。

### 29.2 实现（src/sessionTokens.js）

- `SessionTokenStore({persist,state,save,saveIntervalMs})`：
  `state.sessionTokens = { token: record }`；`byUid` 索引在恢复时由 record 重建。
- 强制落盘：`issue` / `bindPid` / `revoke` / `revokeUid` / 过期删除 / 恢复清理。
- `verify()` 的滑动续期（`lastSeenAt/expiresAt`）按 `saveIntervalMs`（默认 30s）节流。
- 恢复时按 `expiresAt` 过滤。
- 生产单例 `new SessionTokenStore({persist:true})`；`new` 默认不持久化。

★ 安全说明：快照含明文 token（鉴权所需），与 accounts 数据文件同一信任边界；
撤销仍然即时生效（revoke/revokeUid 强制落盘）。多实例需 Redis + 撤销广播。


## 三十、持久化子模块的 PG 启动加载顺序（12-13 真机重启自检）

### 30.1 问题（真机自检抓到）

`battlePermits` / `pvpPending` / `sessionBindings` / `sessionTokens` / `battles`
都在 import 时 `state = liveops.state` 并立即 restore。JSON 模式没问题（liveops
构造时就 load 了文件）；**PG 模式**要到 `main()` 里 `liveops.attachRepo(repo)` 才有数据，
而旧实现是 `this.state = { ...emptyState(), ...data }` **直接换对象**：

- 子模块仍指向旧对象 → 没重新 restore，重启后 permit/绑定全丢；
- 子模块的写也进旧对象 → `liveops.save()` 序列化的是新对象，快照静默丢失；
- 现象：重启后 r=33 被判 `-113`（会话未绑定）。

### 30.2 修复

- `LiveOpsStore.#replaceState(next)`：**原地**清空并赋值，保持 `state` 对象引用稳定；
  `attachRepo` 与 `reset()` 都走它。
- 新增 `liveops.onStateLoaded(fn)`；`#replaceState` 后依次通知。
- 5 个持久化 store 增加 `reload()`（清 map → 重新 restore），生产单例注册
  `liveops.onStateLoaded(() => store.reload())`。
- 回归测试 `test/liveops-state-hydration.test.js`：伪造 repo 返回 5 类快照，
  断言引用不变、5 个 store 全部重新 hydrate、`reset()` 后再次清空。

### 30.3 真机式重启自检 `tools/verify-reconnect.mjs`

真正 spawn → SIGTERM → 同数据目录重启，验证：

1. 重启后不登录/不进场，r=33 凭持久化 permit 仍结算并发奖；
2. 重启后 r=13 不再被 `unbound` 拒绝；
3. 同一 permit 二次结算回空包（`status=1`、`exp/gold=0`），不重复发奖。

`EMPIRE_RECONNECT_JSON=1` 强制走 JSON 后端（指向不可达 PG），PG 与 JSON 两种
后端都验过。`cd server && npm run verify:reconnect`。


## 三十一、求购单（Acquisition Agent）自动撮合

### 31.1 协议侧事实

- 发布求购仍是 `r=92&type=2&sl=<19B hex>`：`sl` 的三币种字段是**总价**
  （`bi.java:2870` → `ai.a(byte,short,int,int,int,int) @ ai.java:1264`）。
- 求购列表走 r=95 kind=1；行 `a` 是求购单 id，撤销走 r=94 op=4。
- 原版客户端没有「部分成交」的 UI；服务端也不应擅自拆单。

### 31.2 服务端撮合规则（auction.placeOrder / sell）

```
matchOrderWithListing(buyer, seller, listing, order):
  条件：fixed 挂单、status=open、defId/count 相同、escrow >= listing.price、
        不是卖家自己的求购单
  成交：settleProceeds(seller, listing.price)（5% 税）
        addItem(buyer, defId, count)
        refund = escrow - price → grantGold(buyer, refund)
        listing.status=sold / order.status=filled
        双方 persist（买家可能离线）
```

- 上架时：`sell(...)` 查最早的匹配求购单；
- 发布求购时：`placeOrder(...)` 查最早的匹配 fixed 挂单；
- 两个方向都只在**同物品、同数量**时成立，避免没有客户端依据的拆单。

### 31.3 测试

`test/auction-order-match.test.js`（4 项）：先求购→上架成交并退差价、
先挂单→求购成交、价格/数量不匹配不成交、不能撮合自己的挂单；并断言
买卖双方都被 persister 标记落库。


## 三十二、结婚 / 婚礼 / 祝福（r=50 + xwedding_*）

### 32.1 客户端证据

- **配偶推送**：`xalter_coupleid <pid>` / `xalter_couplename <name>`
  = `av.d(49)` / `av.d(50)`（game-strings.json），客户端写入 `bv.aG/aH`
  （bi.java:19520-19560）。没有这两条推送，婚礼誓言界面拿不到配偶。
- **r=50 四模式**（bi.java:7908-7960）：
  | type | 解析器 | 布局 | 窗口 |
  |---|---|---|---|
  | 0 | ai.h @2407 | `[50][i16 n][u8]` + n×(i32 a, UTF b, UTF c, i16 d) | `bk`：新人对 + 祝福数 |
  | 1 | ai.f @2354 | `[50][i16 0][u8][i16 已收祝福][i16 距开始秒]` | 弹窗文案 |
  | 2 | ai.g @2376 | `[50][i16 n][u8][i32]` + n×(i32 b, i32, UTF e, i32, UTF f, u8 d, u8 c, UTF a) | `aa` mode 0 婚礼列表 |
  | 3 | ai.g | 同上 | `aa` mode 1 申请列表 |
- **婚礼按钮**（bi.java:5740-5775 / 9150-9280）：
  `xwedding_invite <pid>` / `xwedding_ready` / `xwedding_start` /
  `xwedding_vows` / `xwedding_candy` / `xwedding_restart` /
  `xwedding_apply <style> <slot>`；祝福 `xhome_bless <cn.a>`（bi.java:9273）。
- `aa.a(bq)` 文案写明主持婚礼扣 **399 金**（aa.java:60-62）；列表中
  `bq.d` 是时段 slot，`bq.c==0` 显示 Idle，否则显示 `e & f`（新人名）。
- 服务端 → 客户端：`xalter_wedding_state <n>`（0 开始、1 宣誓）与
  `xalter_wedding_ready <n>`（准备人数），客户端在 bi.java:19360-19430 处理。

### 32.2 服务端实现（src/wedding.js）

- `marriages[pid] = { spousePid, spouseName, style, at }`（双向）。
  婚姻由管理员/Web 创建（客户端没有「求婚」请求，只有婚礼/祝福入口）。
- `weddings[]`：`{ id, style(1099|2099), slot(0..19), hostPid/spousePid,
  startAt, status(scheduled|active|done), guests, ready, blessings, stage }`。
- `xwedding_apply`：
  - 时段已有婚礼 → 作为宾客加入；
  - 空闲时段 → 已婚玩家扣 399 金主持，10 分钟后开始；
  - 未结婚 → `not_married`。
- `xhome_bless`：同一玩家同一场只计一次；本人不能祝福自己的婚礼。
- `invite/ready/start/vows/candy/restart` 推送对应的
  `xalter_wedding_*` 命令；`handleMainLogin` 每次登录重推配偶。
- r=50：type 0 祝福列表、type 1 本人婚礼摘要、type 2/3 时段列表
  （type 3 固定 20 个时段，type 2 只显示已占用时段）。

### 32.3 边界

- **玩家入口必须在客户端**：婚礼/祝福走客户端 `xwedding_*` / `xhome_bless`
  （bi.java:5751-5769、9169-9224）。
- 求婚/接受/拒绝走**客户端聊天命令**（不新增客户端 UI）：
  `#marry <角色名>` / `#propose <角色名>`、`#accept <角色名>` / `#reject <角色名>`；
  服务端在 `handleChatSend` 记录/广播前拦截，回复用 `push.notify`。
  离婚仍由后台/管理员处理。
- `/companion` 玩家页已移除；`/api/marriages/*` 只保留给创作台/运营后台，
  不再作为玩家功能交付。
- 祝福的「时限增益」效果客户端文案有承诺，但服务端尚无对应的持久 buff
  模型，当前只记录祝福数与推送提示（不虚构属性）。
- 婚礼开始时间固定 10 分钟后，没有做「按时自动开始」的 tick；`start`
  仍由主持人触发（客户端按钮）。

### 32.4 客户端窗口命令与国家身份（12-13 实机）

- **客户端窗口里的命令走 `&msg=`，不是 `&cmd=`**：`bi.e(String)` 把文本塞进
  `ai.aP`，`ai.h()` 编码成 **UTF-8 字节的 hex**，由 r=12/r=15 的 `&msg=` 发出
  （ai.java:1998-2019）。实机抓包：`msg=00780063...` = `xcountrybuild 0 59`。
  服务端现在先 `decodeClientText()` 解码，再按 `x` 命令执行；未命中才当聊天。
  建房/升级/拆除、国家创建/加入等客户端按钮都靠这条链路。
- **国家身份必须两个地方同时给**：
  - `xalter_countryid <numId>` / `xalter_countryname <名>` /
    `xalter_countryrank <4|3|1>`（bi.java:19475-19505）；
  - r13 bit1 玩家实体的 `bI` 官阶字节（ai.java:3390 每次同步都会覆盖
    `bv.bI`；bx.java:89 `l()` 要求 `bG>0 && bI>1`）。
  服务端国家 id 是 `n_xxx` 字符串，客户端 `bv.bG` 是 int，必须用
  `social.nationNumId()` 的稳定数字映射；否则推送会被 `av.a()` 解析成 0。
- **建筑窗实测**：客户端「国家 → 国家管理 → 建筑」发
  `r=83&type=2&cid=<numId>&pid=<pid>`；窗口按 L[] 显示已建建筑
  （如 `9: 2级魔法研究`），按 M[] 显示 15 个槽位的建造目录。
  建造命令 `xcountrybuild <slot> <type> true` 经 `&msg=` 执行并扣国库。
  列表可滚动，13/14/15 槽已逐槽确认。
- **`&cmd=` 同样是 2 字节/字符打包流 hex**：`ai.f(String)` → `ai.a(false,8,...)` →
  `ai.java:6105 &cmd=` + `ai.h()`。宠物融合 `xcombinepet`、拆解
  `xdeletecombinepet`、婚礼 `xwedding_*` / `xhome_bless` 都走这条链；
  服务端与 `&msg=` 一样先 `decodeClientText()` 再执行。
- **宠物窗**：`宠物 → 宠物属性` 打开 `cp(38)`，四个页签
  基本/进阶/数据/融合（`k` 页签用 num1/num3 切换，cp.java:49/51）。
  「融合」页读的是宠物实体的 `c/d`、`e/f`、`g/h`（融合位）和
  `al/am/an`（被融合宠物名，cp.java:1013-1047）。`petBattleEntity` 现在把
  `fusion.slots` 的前 3 位写进 `c/e/g`（取绝对值最大的一项：
  hp→2 最大生命、mp→3 最大法力、atk→4 力量、def→5 体质、speed→8 敏捷），
  `d/f/h` 固定 0（服务端无天赋）。实机融合位 hp20 显示为
  `融合1 最大生命+20`；确认放弃会发 `xdeletecombinepet 9001 1` 并清空。
- **NPC ba 的坐标单位**：`baSegment` 的 `bp/bq` 是 **格坐标**（u8，客户端
  `bx.b(byte,byte)` 里 `br=bp*24`）。内容包 `placements.npcs/objects` 用像素，
  必须 `/24` 再下发；否则 NPC 被放到 (144,24) 这种地图外格，靠近交互永远
  「没有人」。`world.js` 已统一 `tileOf()`。
- **登录后补一次 ce type4 坐标**：客户端自己的 `bp/bq` 只在移动命令里更新，
  登录时是 (0,0)，NPC 交互目标格跟着错。r=12 心跳补一条
  `ce type4`（`ce.java:2401`：e=byte9、f=byte10、l=bytes1..4），
  首次心跳把玩家格坐标写回客户端；实机 tooltip 从 `(0,0)` 变为 `(2,2)`。
- **NPC 菜单真机已打开（12-13）**：先前的「没有人」不是 ba 表问题，而是
  ① 内容包像素坐标当成格坐标（`tileOf` 修好）② 登录后客户端 `ai.g.bp/bq`
  仍是 (0,0)（r=12 首次心跳补 `ce type4`）。两者修好后，站在 (2,2)
  面向右按 OK，`ai.D.c(3,2)` 命中训练师，弹出「对话 / 宠物融合 / 离开」；
  运行时读取 `map.m` 也确认 5 个 ba 的 `bp/bq/J/F` 全部正确。
- **宠物栏 = bit4 背包 20..49 槽的 bu(type=27)**（12-13）：
  `ai.n case16` → `ai.c` → `am` → `ai.g.bN`；bd 融合窗只扫 20..49 且要求
  `bu.c()`（r==27）。服务端 bit4 现在把玩家 `pets` 转成 bu：
  `i=槽位、r=27、m=名字、t=等级、e=defId`，使 `bu.v()`（d<<24|c<<16|e）
  等于 defId，xcombinepet/r=44 都按 defId 命中；槽位会避开地图模板背包
  已占用的槽（`am.a` 遇占用直接丢弃，不会覆盖）。
- **bu case3（type=27）字节序**：`ai.b` @ ai.java:2724-2755 在 `e` 之后
  直接读 L/M/N/O，**没有** f/g/h 与 ag/ah/ai（那是 case1）；多写这 9 字节
  会让背包段错位、后续 bit 段解析异常并退回登录（已用真机复现并修）。
- **r=44 只选主宠**：选完主宠时客户端会立即用 `pet2=-1` 拉预览
  （bi.java:11446）；服务端不能拿 pet1 顶替 pet2，否则误判 same_pet，
  客户端弹出「不能选择同一只宠物」模态框，后续按键全被弹窗吃掉。
- **婚礼客户端入口（12-13 已加 NPC）**：内容包新增 NPC 8201「婚礼司仪」，
  `windows:[{name:'婚礼列表',code:44},{name:'举办婚礼',code:45}]` →
  ba.extra t=44/45 → `bi.a(short)`；44 打开
  「婚礼列表 / 申请举办 / 我的祝福」，45 打开「举办婚礼」。
  r=50 已按 type 0/1/2/3 返回祝福/本场/时段列表（`handleMarriage`）。
  聊天命令 `#marry/#propose/#accept/#reject` 仍保留为备用入口。


- **婚礼窗 44 的请求**：选「Wedding list players」→
  `r=50&type=0&mapid=-1&pid=&page=0`；「I have been blessed」→ type=1。
  服务端 `handleMarriage` 已按 type 0/1/2/3 返回，空数据时客户端显示
  「There are currently no marriage information」。
- **商店入口**：NPC `shopId>0` 必须在 ba.extra 里下发一项
  `{name:商店名,id:shopId}`（`bp.java:920` 的 t 数组）。客户端选中后
  `bp(40)` → `bi.a(short)` 尾部 → `r=80&pid=&shop=<shopId>&type=1`；
  `handleShop` 用 shopId 反查地图的 shopItems（客户端请求不带 map）。
- **邮件入口**：社交 → 邮箱 → `r=20&pid=&page=0&psize=10&id=-1&type=100`
  （`ai.a(int,byte,int) @1935`）。`ai.x @4613` 读 `[u8 20][i16 status]
  [u8 count]` + `[u8 a][utf c][i32 b]`；0 行会被客户端当成
  「E-mail list failed to obtain system」。

- **bit14（16384）任务定义段**：必须放进 r13 首次 BASE，否则客户端
  `ba.a(dis,mask=2)` 永远收不到任务定义，`ba.c` 为空 → NPC 菜单没有任务。
  首次请求（map=-1 / b=0）即下发。
- **az 尾部 af/ag 保持 0**：`ba.a(az,ba)`（ba.java:453）= `!az.d &&
  af==map && ag==npc`，为 true 时 `bp.a(ba)` 会 `continue` 跳过该任务
  （bp.java:861）。把真实 map/npc 写进去反而让可接任务从 NPC 菜单消失。
- **商店**：商人 `shopId` → `ba.extra {id:shopId}` → `bp(40)` →
  `bi.a(short)` → `r=80&shop=<id>&type=1`；`handleShop` 按 shopId 反查地图。
  真机已打开商店窗（商店/背包两格），商品与价格来自 r=80。

- **bit14 的自动弹窗副作用**：客户端 `ai.a(baArray,D)` 合并完会无条件
  `bp.a = ai.a(ba2, ai.g.bo)`（ai.java:5790）打开最后一个任务 NPC 的对话。
  bit14 段末尾必须追加一个空 NPC（当前 8999：无对话/任务/窗口），让
  `bp.a(ba2)` 返回 null，否则进图就被对话挡住。
- **客户端接任务 = ce type12/e=82**：`d` 队列里是
  `[type12][l=pid][m=mask][e=82][i=questId]`；mask bit1=接、bit3=交。
  服务端 `activities.dispatchCommands` 必须处理 type12（以前只处理 4/14/15，
  任务只在客户端本地“已接受”，服务端 quests 是空的）。

- **邮件列表（r=20 type=100）必须带联系人行**：客户端 `o` 用
  `be.a == -1` 的行建 `b[]`，渲染/按键却无条件访问 `b[0..2]`
  （o.java:115-121 / 214-232），没有联系人行会越界把游戏顶掉。
  固定补 8 条联系人行，真邮件放最前；同时保证 `d.length >= 8`，
  避免 `o.a(n)` 的 `n2 > d.length`（> 而非 >=）越界。
- **邮件详情（r=20 type=<mailId>）**：返回单行 cf（ai.w @4568）：
  c=发件人、b=发件人 id、e=标题、f=正文、l/m/n=金/银/铜、
  k=附件数量、t=附件 bu。客户端先开 110 页，再“查看”打开 ak 信件窗。

- **拍卖市场入口**：客户端窗口码 **23**（`bi.java:5873`）打开 `av.aq`
  市场菜单（我的寄售物品/寄售物品/求购/…）。NPC 需要下发
  `ba.extra {id:23}`（当前内容：拍卖师 8202）。「我的寄售物品」发
  `r=93&type=1`；「撤销寄售」发 `r=94&op=2&mid=<listingId>`。

- **竞技/比武入口**：客户端窗口码 **43** → `ai.A()` = `r=47&pid=`
  （bi.java:5790）；r=47 响应 `ai.j` 解析为 `b` 窗（比武场列表）。
  - **原生操作链**（b 窗 = 窗口 198，逐键实测）：
    `53` 打开 4 项菜单（查看详情 / 观战 / 参战 / 返回）→
    `56×2` 选「参战」→ `53` 打开确认框（窗口 200，按钮 取消/确定）→
    `56` 选「确定」→ `53` 发出 `xapplymatch <opponentPid>`。
  - 「参战」确认（窗口 200）→ **`xapplymatch <赛事 id>`**（bi.java:11681，
    取 `aq2.a`，不是玩家 pid）→ 报名并扣报名费，见 §132。
    *（12-15 之前误当成 `xapplymatch <opponentPid>` 的排队匹配，已修正。）
  - 「观战」确认（窗口 202）→ **`r=35&tid=<比赛 id>`**（bi.java:8970-8976，
    `bh.c()` 取 r=48 行里的比赛 id）。赛事比赛 id ≥ 1e9，
    与旧「列表序号」快照（`resolveArenaTid`）不再冲突。
  - 服务端 r=47 = 比武大会列表（aq 行）：`a`=赛事 id、`c`=开赛时间、
    `d`=报名截止、`e`=等级上限、`f`=人数上限、`g/h/i`=报名费（金/银/铜）、
    `j..o`=冠/亚/参与奖、`p/q`=报名人数。见 §132。

- **r13 响应头 n4/n5/n6 = 三币种**（`ai.g.J/K/L`，ai.java:5109）：
  客户端购买校验 `ai.g.J >= bu.ab`（bi.java:15891）、主界面金币
  `String.valueOf(ai.g.J)`（bi.java:13317）。发像素坐标会让客户端
  把 48px 当 48 金币而拒绝购买。玩家坐标只走 bit8/bit9 的 bx 实体。
  playerEntity 的 J/K/L 同样是金币/银币/铜币。
- **r=93 结果窗由 status 决定**：type=1（我的寄售）→ status=1 →
  `cg(46)`（只有撤销寄售）；type=2/3（搜索/过滤）→ status=2 →
  `cg(45)`（含 `av.d(1)` 购买）。一律回 1 会让别人的挂单也显示撤销寄售。
- **商店购买 ce type15 e=1**：`i`=商店 id、`j`=货架下标（`ai.c(j)`
  @ai.java:889 取 `ai.t` 向量）、`f`=数量；**不是 defId**。
  e=6 才是按 defId 买。真机样本 `0F01010103E90002`（shop 1001 第 3 件）。
- **寄售资格**：客户端 `ai.e(ai.g)` 检查背包 46581-46584（交易卡）。
  交易卡要放进商店/掉落，否则「寄售物品」只弹「寄售物品需持有交易卡」。
- **任务击杀/交付**：接取 mask=1、交付 mask=8（ce type12/e=82）。
  击杀由客户端本地战斗结算 r=33（bs=2）触发服务端 `quests.onKill`；
  交付在任务 NPC 菜单首项「完成 <任务名>」。

- **寄售上架 r=92 type=1**：`sl` 是 19 字节 hex（无小写）：
  `[0]` 物品 i、`[1..2]` u16 数量、`[3..6]` i32 金、`[7..10]` 银、
  `[11..14]` 铜、`[15..18]` i32 defId。客户端在 cg(14) 的「确定」预览后发送。
- **交易卡必须进 bit4 的 20..49 槽**：`ai.e(ai.g)` 用 `am.d(46581..46584)`
  判定寄售资格，而 am.d 只扫 20..h。只放 <20 槽（普通背包）永远判定失败。
- **上架要落库**：`auction.sell` 只改内存 bag；必须
  `items.syncPlayerRows + persistItems + accounts.updatePlayer`，
  否则重登物品回来 = 复制。
- **J2ME Form 文本输入**：Web 端映射成 `input.lc-input`（按字段顺序），
  改 value + dispatch `input`，再按软键「确定」即可提交。

- **邮件领取**：打开信件后客户端自动发 `xread_mail <mailId>`
  （心跳 `msg=` 的 UTF-16BE 文本）；服务端 `mailbox.claim` 发金币/物品并
  清空附件。真机：+500 金、+1 交易卡、`claimedAt` 置位。
- **队伍协议（12-14 已实现）**：
  - 邀请：ce **type37** `l=自己, m=目标 pid`（`bi.java:16057` → `ce.c(int,int)`）。
  - 下发请求：r=12 命令块里的 ce **type37** `l=邀请者, m=被邀请者`
    （`ai.java:4463` → `ce.b(ce)` 塞进 `ce.d`，客户端请求列表显示）。
  - 接受：ce **type4** `e=0, l=m=邀请者, f=m 的低 8 位`
    （`bi.java:5384` → `ce.b(byte,byte,int,int)`，o=4）。
  - 离队：ce **type36** `l=自己, m=队长`（`bi.java:13736`）。
  - 归属：`player.teamLeader`（队长=自己，队员=队长，未组队 null）；
    bit8 的 `bx.bF` 下发：-1/队长 pid，客户端 `ai.g()` 据此组队。
  - 聊天可见通道：`xteam invite <pid|name>` / `xteam accept [pid]` /
    `xteam leave` / `xteam list`；客户端聊天文本会带 1 个频道前缀字母
    （实机 `txteam accept`），x 命令判定前必须剥掉。

- **宠物技能段**：bvDetailEntity 末尾 = `u8 条数` + 每条
  `u8 槽位 + bzRecord`（ai.a(dis,false) @ ai.java:3511 先读槽位）。
  固定写 0 会让宠物技能窗永远为空；漏槽位字节会让 r13 整段错位。
  模板默认技能由 `pets.skillsOf` 提供。
- **宠物技能字段（客户端自动 AI 实际读的）**：
  - `bz.c`：1 被动 / 2 自动释放 / 3 主动。`cr.b(bv)` 的宠物分支
    （cr.java:904）只收 `c == 3`，其它值直接退回普攻。
  - `bz.n`：释放目标。`cr.e`（cr.java:2170）十位 1 = 敌方、
    2 = 己方；个位 1 = 单体、2/3/4 = 列/组、5 = 全体、6/7 = 相邻。
    敌方单体 = **11**（21 会把技能打到自己/队友）。
  - `bz.q`/`bz.r`：效果类型/数值；`q=60` = 技能攻击力，
    `cr` 的伤害公式用 `bv.c(49) + bz.a()` 叠加。
  - `bz.l`：攻击类型（1 近战 / 2 远程 / 3 魔法），
    由 `bz.c()` 归一化后决定物理/魔法减伤。
  - `bz.p`：MP 消耗；`cr.b(ce)` 在 `bv.V < bz.p` 时拒绝释放。

## 三十三、宠物融合与出战加成（r=44 / xcombinepet / xdeletecombinepet）

### 33.0 r=43 是「查看指定宠物」，不是固定回自己的出战宠

- 请求 `ai.e(int n2,int n3) @ ai.java:2140`：`r=43&pid=&petid=&tid=`。
- 响应 `ai.j(byte[],StringBuffer) @5757`：`[43][i16 status]` + bv 实体。
- `petid` 是宠物 id/模板，`tid` 是所属角色；缺省才用自己的出战宠物。
- 服务端 `handlePetDetail` 现在按 petid/tid 解析（跨角色也可查看），
  找不到才回退到当前出战宠/内容默认。

### 33.1 修正：r=44 不是「宠物属性详情」

- 请求构造 `ai.b(int,int,int) @ ai.java:2510`：
  `r=44&pid=&pet1=&pet2=&type=`。
- 响应解析 `ai.k(byte[],Vector) @ ai.java:2515`：
  `[44][i16 status]` + `1B + 6×i16 + 3×i32 + 2B`，客户端 `bd.a(int[])`
  用它刷新宠物融合结果（bi.java:7838-7840）。
- 以前把 r=44 当「宠物属性详情」返回，字段结构虽同构，但语义错位。

### 33.2 客户端融合流程

- `bd` 窗口按「融合」→ 发 r=44 预览（pet1/pet2 是 `bu.v()` 融合值）。
- 确认弹窗（bi.java:11435-11441）→
  `xcombinepet <主宠槽> <主宠v()> <副宠槽> <副宠v()>`。
- 拆解（bi.java:16901-16927）→ `xdeletecombinepet <petId> <1|2|3>`。
- UI 文案：主宠增强、副宠永久消失；最多 3 个融合位。

### 33.3 服务端实现（src/pets.js）

- `previewCombine(player, pet1, pet2, type)`：只算不改，返回 int[12]。
- `combine(...)`：主宠保留、副宠移除；按副宠 25% HP / 20% MP/攻/防 /
  10% 速度加算，记录 `pet.fusion.slots`（含每点加成，便于拆解扣回）。
- `removeFusion(petId, slot)`：扣回该位加成，slot 1..3。
- **出战宠物是独立战斗单位**：r13 bit2 的玩家实体 `ai.n` 末尾有嵌套
  `bL = ai.a(dis,true,true)`；客户端 `bi.a(bv[]) @9966` 把存活宠物放到战斗槽
  14（有怪物时 10），玩家在下一槽，怪物再 +2。宠物实体必须是完整 bv
  （`petBattleEntity`），`aR`（饱食度）> 0 时 `bv.f()` 才让它进场。
  以前这里发 `i32(0)`，客户端 `ai.g.bL=null`，所以宠物永远不参战。
- 服务端 PvP 仍额外用 `combatBonus` 给 `fighterOf` 加属性（服务端权威战斗的
  pet 助战近似）；客户端本地 PvE 由上面的独立 bL 单位实际出手。
- `xcombinepet` 参数里的 id 可能不是数字（`pet_xxx`），不能先 parseInt。
- 融合结果写回角色时，心跳持久化补上 `pets/activePetId`（以前会丢）。

### 33.4 边界

- 客户端 `bd` 的槽位编号与本服务 `player.pets[].id` 不是同一命名空间；
  `findPetBySlotOrId` 依次按 id / defId / 槽位值匹配，兼容两种来源。
- 融合数值公式是服务端定义（客户端只负责展示预览/提交），不是原服逆向值。
- 融合页展示采用「每槽单属性」：五项加成仍是权威数据，客户端只显示其中
  绝对值最大的一项；属性编号取 `av.c(code)=av.d(576+code)` 的名字表。
- 客户端 `&msg=`/`&cmd=` 的 hex 是 `av.c()` 的 **2 字节/字符打包流**，
  不是 UTF-8 hex；`decodeClientText` 必须按 UTF-16BE 解（ASCII 为 `00 xx`），
  否则真实客户端的命令会被控制字符判断拒绝。

## 三十四、国家邀请 / 踢人 + 心跳尾部聊天通道（12-14 真机闭环）

### 34.1 客户端证据

- **邀请发起**：国家窗口「受邀加入国家」→ `ce.f(inviterPid, targetPid)` 放进 `ce.a`
  （`bi.java:16009-16013`，o=41）。服务端按 ce **type41** 解析：
  `l` = 邀请者（请求方），`m` = 被邀请者（`ce.java:544-550`）。
- **客户端收邀请**：`ai.k` 解析到 o=41 时走 `ce.b(ce)`（`ai.java:4463`），
  要求 `ai.g(l) != null`（邀请者必须是本图实体）且 `m == 自己`；
  随后 `bi.q()` 才把请求列表窗口（j=69/70）打开。
- **★ `bi.q()` 在本包里没有调用点**（`grep -nE "[^a-zA-Z_]q\(\)" bi.java` 只有
  定义），请求列表窗口 69/70 与其中的 `xcountryacceptinvite <l>`
  （`bi.java:5401`）都是**死代码**。真机实测：ce41 已进入 `ce.d`，
  但玩家看不到任何 UI，也不会自动发命令。
- **踢人**：国家成员窗口 → `av.d(356)` → `xcountrykick <targetPid>`
  （`bi.java:17909-17915`）。

### 34.2 服务端实现（social.js / xcommands.js / handlers.js）

- `social.inviteNation/invite`：仅 leader/officer；存 `nationInvites`（TTL 120s，
  每次邀请只下发一次 ce41）。
- `social.acceptNationInvite(target, inviterPid)`：校验邀请者后入国、
  写 `memberRanks`、审计、落库；`nationRankCode` 决定客户端官阶字节。
- `social.kickNationMember`：leader/officer；不能踢国王/自己；同步清被踢者的
  `nationId`。客户端还有下拉菜单 `xcountrykick`（长名）与短别名 `xk <pid>`。
- 因为请求列表 UI 是死代码，接受入口改成**聊天命令**：
  邀请时同时下发 `国家「X」邀请你加入，聊天输入 xi <邀请者pid> 接受`；
  `xi` 是 `xcountryacceptinvite` 的短别名（手机键盘输入长命令不现实）。
- 踢人后除目标 `nationId=null`，还要 `pushNationInfo(target)` → 客户端
  `xreset_country`，否则成员窗仍显示旧国家（真机验证过）。

### 34.3 ★ 心跳尾部也可以带聊天/命令段（本轮最大发现）

- `ai.k(byte[]) @ ai.java:4432` 解析 r=12 响应：`u8 12 + i32 tick +
  bx 列表 + i16 命令长度 + ce 命令流`，**最后还调用 `ai.u(dis)`
  （`ai.java:4463`）解析聊天段**；`ai.u` 在 `available()<=0` 时直接返回。
- 聊天段格式与 r13 bit1024 完全一致：
  `u8 条数` + 每条 `u8 频道 + i32 pid + UTF 名字 + u8 长度 + 打包文本`
  （`ai.java:4812-4833`）；`bi.a(String)` 命中 `xalter/xreset/xfullupdate/
  xenter/xnewtopic` 前缀时直接执行命令，否则进聊天窗。
- 因此 `push.notify/control` 不必再等换图：`handleHeartbeat` 现在把
  `chatSegmentFor(player)` 追加在心跳响应尾部。真机：接受国家邀请后，
  客户端 `bv.bG=1 / bI=1 / bH=测试国` 在下一次心跳（≤10s）就生效，
  不用重登或换图。邀请提示也在同一通道到达（客户端 `bi.w` 里可读到原文）。
- 仍保留 r13 bit1024 路径（登录/换图时批量补发）。

### 34.4 单 token 服务端命令会被客户端丢弃

- `bi.b(String) @ bi.java:19233` 第一行 `av.b(str," ")` 后立刻
  `if (arr.length < 2) return;`（`bi.java:19239`）。
- 所以 `xreset_country`、`xfullupdate` 这类不带参数的命令**必须补一个占位参数**，
  例如 `xreset_country 0`。真机踩坑：踢人后服务端确实下发了
  `xreset_country`，客户端却毫无反应；改成带参数后立刻清零。

### 34.5 验证

- 单测：`server/test/nationInvite.test.js`（ce41 解码、邀请→心跳 ce41 +
  短命令提示、xi 入国、xk 权限/国王保护、pushNationInfo 走心跳尾部）。
- 真机（两个客户端 pid 24 leader / pid 1000）：
  邀请 → 客户端收到 ce41 + 聊天提示 → `xi 24` → 服务端 `nationId` 置位、
  客户端 `bG=1 bI=1 bH=测试国`；leader `xk 1000` → 服务端清空、
  客户端 `bG=0 bI=0 bH=""`。

## 三十五、温泉/家园客户端入口（NPC 内置窗口 50）

### 35.1 入口链路（真机已验证）

- 客户端自带家园系统窗口：`bi.a(short) @ bi.java:5610`
  - `case 49` → 家园仓库菜单（j=221）
  - `case 50` → **温泉菜单（j=223）**：`Upgrade Home Spa` / `Get spa items` / 返回
- 这个 `bi.a(short)` 有两个调用点：
  1. 顶部菜单表 `av.a(false)`（只有商城/时装）→ 1..6，够不到 50；
  2. **NPC 菜单 type-40 动作**：`bp.java:298-324` `MainMidlet.c.a(this.i)`，
     `i` 就是内容里 NPC 的 `windows[].code`。所以 **code=50 可直达温泉窗口**。
- 窗口 223 的两个按钮（`bi.java:9065-9090`）：
  - `Upgrade Home Spa` → `ai.a((byte)2)` = `r=51&type=2`（取升级信息）
    → 客户端弹窗口 222；选「确定」→ `ai.f("xhome_upgrade2")`（走 `&cmd=`）。
  - `Get spa items` → `ai.I()` = `r=52`（温泉物品列表）→ 窗口 225；
    选中某项 → `xhome_get_item <defId>`。
- 窗口 222 确认按钮 `bi.java:9095-9119`：选中的文本等于 `av.d(54)` 才发命令，
  另一个按钮是 `av.d(55)`（取消）。命令按 `bt.k` 区分温泉/仓库：
  `k==2 ? xhome_upgrade2 : xhome_upgrade1`。

### 35.2 内容与服务端

- `content/world.v2.json` 新增 NPC **8204 温泉管理员**：
  `dialogue` + `windows:[{name:"温泉", code:50}]`，
  放在 1 号图出生点正下方 (2,3) 与家园图 121 的 (9,10)。
- `npcMenuRows()` 会把 `windows` 写进 `ba.extra`，客户端菜单因此多出「温泉」项
  （另一项是 `dialogue.e` 的对话）。
- `r=51 type=2` 的 `f` 字段 = 下一级花费（窗口 222 的 "Development costs: Gold N"），
  现在按 `1000 × 当前等级` 下发；`xhome_upgrade1/2` 用
  `economy.spendGold` 扣同样的钱，金币不足返回 `insufficient_gold` 且不升级。
- `r=52` 行 = `[i32 defId][UTF 名称]`（`ai.l @ ai.java:2951`，注意先读 i16 status
  再读 **i32 条数**）；`xhome_get_item` 每日一次，成功后物品进背包。

### 35.3 真机闭环（pid 1000）

1. 出生点下方按「下」面向 → 5 → 温泉管理员对话 → 5 → 菜单
   `对话 / 温泉 / 离开` → 选「温泉」→ 窗口 223。
2. 选 `Get spa items` → 窗口 225 列出 `金创药 / 凝神丹` → 选第一项 →
   服务端 `home.lastSpaDay=2026-12-14`，背包 `20001` 数量 5→6。
3. 选 `Upgrade Home Spa` → 窗口 222 显示 `(2level) Development costs: Gold 1000`
   → 选「确定」→ `spaLevel 1→2`，金币 3100→2100。
   再升一级：`2→3`，金币 2100→100（花费 2000）。

## 三十六、图鉴（怪物图鉴 / 任务图鉴，r=23/r=24）

### 36.1 客户端入口与请求

- 主菜单 `-6` → 「角色」(`av.d(2)`) → `av.ae` 菜单第 8 项「图鉴」(`av.d(864)`)
  → 子菜单 `av.T = {怪物图鉴 av.d(866), 任务图鉴 av.d(865)}`（bi.java:13228-13245）。
- 子菜单选中后发 `r=23&pid=&page=<0起>&psize=10&type=<1 任务 | 0 怪物>&stype=&value=`
  （bi.java:13551-13570；`ai.a(byte,int,int,byte,byte) @ ai.java:1630`）。
- 列表窗口 `br`（bi.java:7016-7053）：
  - `by3` 来自响应；`by3=0` → 窗口 25「怪物图鉴」（列：图鉴ID/名字/等级），
    `by3=1` → 窗口 26「任务图鉴」（列：图鉴ID/名字/区域）。
  - ★ **两种图鉴都用固定 10 槽渲染**：`bi.java:7027` 把 parse 结果置 `false`
    再传给 `br`，所以一律走 `br.java:46` 的 `ai.y(起始下标+槽位)` 分支。
    服务端必须让每行的 `b` **等于全表绝对下标**（0,1,2…），否则整页显示 `???`。
  - 底部显示 `图鉴已完成 N%` + `页数: 当前/总`，分别来自响应头的
    `u8 完成百分比` 和 `i16 总页数`；`i16 本页起始下标` 用于槽位对齐。
- 选中一行 → 菜单「查看详细」→ `r=24&pid=&type=<by3>&bookid=<行 b>`。
  详情字段按 `by3` 分支（`l.a(dis,by3,true) @ l.java:31-58`）：
  - `by3=0`（怪物）：`b d k c e f g l [i16 图片长度+图片]`
    客户端标签：等级/类型/信息/技能/相关地图（br.java:296-345）。
  - `by3=1`（任务）：`b d k c e h i j`，标签：类型/位置/信息/完成条件/奖励
    （br.java:296-330）。

### 36.2 服务端实现（src/bestiary.js）

- `list()`：怪物按 id 排序，`b = 绝对下标`，第三列等级；任务同样按下标，
  完成度 = 已发现怪物（`player.bestiary`）或已完成任务（`quests.state`
  = `done/claimed`）占总数的百分比。
- `detail()`：`bookid` 按**下标**解析（回退按 id）；怪物详情 f=掉落、
  g=出现地图（去重），`l` 取 `bt+1` 映射到 av.C 的攻击类型（0 会命中
  `av.C[0] = -1`，客户端画出乱码 `1A4_1`）。
- 击杀记录：`handleBattleEnd` 胜利后用 `bestiary.recordKill(acc, map, groupId)`
  给组内每只怪 `player.bestiary[id]++`，图鉴完成度随之上升。
- 图鉴过滤（stype=1 已完成 / 2 未完成）按条目过滤，`b` 仍保留原始绝对下标；
  空槽由客户端显示 ???，不影响详情按 bookid=b 查询。
  菜单项仍可用但不改变列表。

### 36.3 ★ `u16` 只写低字节（全协议 UTF 长度 bug）

- `protocol.u16(v)` 旧实现 `writeUInt16BE(v & 0xff)`，而 `utf()` 用它写
  **长度前缀**：任何超过 255 字节的文本（图鉴出现地图列表、任务描述）都会被
  声明成 `长度 & 0xff`，客户端 `readUTF` 截断后把后续字段整段读错位。
- 真机表现：怪物详情的「相关地图」只显示半截、标题出现乱码。
- 修复：`v & 0xffff`。回归用例 `protocol.test.js`「utf 长度前缀保留 16 位」。

### 36.4 真机验证（pid 1000）

- 怪物图鉴：主菜单 → 角色 → 图鉴 → 怪物图鉴 →
  列表 10 行（荒野狼 Lv2 … 石甲虫 Lv11）、`图鉴已完成 0%`、`页数 1/3`；
  → OK →「查看详细」→ 详情 `等级 2 近战 / 类型 普通 / 信息 等级2 HP30 区域1 /
  技能 掉落：20001×1-1 / 相关地图 荒村、荒村外城…`。
- 任务图鉴：列表（初次狩猎、山贼清剿、备药…）、`页数 1/2`；
  详情 `类型 日常 / 位置 讨伐 / 信息 击败3只荒野狼/山贼 /
  完成条件 数量3 目标5001,5002,5101 / 奖励 经验100 金币50 物品20001×2`。

## 三十七、成就 / 称号（r=107 type=1 / type=2）

### 37.1 客户端证据

- 主菜单 `-6` → 「角色」(`av.d(2)`) → `av.ae` 菜单：
  第 9 项「成就」`av.d(951)` → `ai.a((byte)1, page, 10)` = **r=107 type=1**
  （`bi.java:13483-13490`）；第 10 项「称号」`av.d(952)` → **r=107 type=2**
  （`bi.java:13473-13480`）。
- 响应解析 `ai.o(byte[],Vector) @ ai.java:3750`：
  `[u8 107][i16 count][u8 mode]`，`mode=1` 富行 / `mode=0` 短行。
  - 富行：`a(i16) b(u8) c/d/e(UTF) f(u8) g(i32) h(UTF) i(u8) m/j/k/l(i32) n(UTF)`
  - 短行：`a(i16) b(u8) n(UTF)`
- 分发（`bi.java:7455-7478`）：`mode=1` → 成就窗 `bl`；否则 `c(Vector)` → 称号窗（j=161）。
- 成就窗（`bl.java:20-45`）：列 `{成就, 已完成}`；行标题 `c + "(" + b + "级)"`；
  第二列 `f>=100 ? "完成(可领取)" : "f%"`；
  详情标签：需求 `d`、目前 `e`、奖励 `m=经验 j=金 k=银 l=铜 g=物品`（`bl.java:96-170`）。
- 领取：行菜单 `领取奖励 av.d(953)` → `xachievereward <id> <b>`（`bi.java:11829`），
  客户端随后靠重新打开窗口刷新（不会自动再拉 r=107）。
- 称号窗（`bi.java:8912-8936`）：行文本 `bm.n`，与 `ai.g.bm` 相同则高亮；
  菜单「使用 / 取消称号」→ `xsettitle <id> <b>` / `xsettitle 0 0`
  （`bi.java:11745-11760`）。

### 37.2 服务端实现（src/achievements.js）

- 六个成就，进度全部由现有数据实时计算，不额外记计数器：
  等级 / `bestiary` 击杀总数 / 金币 / 已完成任务数 / `bestiary` 种类数 / 是否入国。
- `r=107 type=1` 返回未领取的成就（已领取的不再下发，避免出现点不动的「领取奖励」）；
  `type=2` 返回已解锁称号（领取对应成就后解锁）。
- `xachievereward <id> <level>`：校验等级、进度、重复领取；
  经验走 `level.applyExp`、金币走 `economy.grantGold`（ref=`ach:id:level` 幂等）、
  物品走 `items.addItem`；领取记录写 `player.achievements`（`id:level`）。
- `xsettitle <id> <level>`：只允许已解锁称号；`id=0` 清空。
- 心跳持久化补 `achievements` / `bestiary` 字段（以前 `bestiary` 击杀记录不落库）。

### 37.3 真机验证（pid 1000，Lv12）

- 成就列表：`初出茅庐(1级) 完成(领取)`、`百战老兵 0%`、`富甲一方 2%`
  （100/5000）、`任务达人 0%`、`图鉴学者 0%`、`国家栋梁 0%`。
- 领取「初出茅庐」→ 服务端金币 100→200、经验 0→200、`achievements={"1:1":…}`；
  重开窗口后该行消失，`富甲一方` 变成 4%。
- 称号：领取后称号窗出现「初出茅庐」→ 菜单「使用」→
  `xsettitle 1 0` → 服务端 `player.title = 初出茅庐`（管理端 API 确认）。

### 37.4 已知问题（客户端 JAR 本地化）

- 成就窗标题显示 `成就 Article%Upage`：`av.d(830)` 的汉化文本丢了页码占位符，
  属于 `analysis/i18n-zh.json` 的文案问题，不影响协议与功能。

## 三十八、佣兵 / 士兵（r=45 / r=46 + xrentplayer / xremovesoldier）

### 38.1 客户端入口与协议

- 主菜单 `-6` 第 10 项 `Mercenary`（`av.O`，`av.java:1623`）
  → `ai.C()` = `r=45&pid=&type=1` → 窗口 `e`（我的佣兵，`bi.java:13124`）。
- NPC 内置窗口码（`bi.a(short)`）：
  - `case 40` → `ai.D()` = `r=46&pid=&type=1` → 窗口 `g`（可租用角色列表，`bi.java:5772`）；
  - `case 41` → `ai.B()` = `r=45&pid=&type=4` → 窗口 `bg`（回收列表，`bi.java:5779`）。
- 详情：在 `g` 里选中角色 → `ai.t(sid)` = `r=46&sid=&type=2`（`bi.java:11515`）。
- 行结构（`ai.java`）：
  - r=45 `ai.e @2262`：`[45][i16 status][u8 ?][u8 n]` + n × 完整 **bv**（与 r=41 同一套
    `bvEntity`；尾部 `bz[]`/`aq[]` 两个计数）。
  - r=46 type=1 `ai.d @2235`：`[46][i16][u8 ?][u8 n]` + 每条 `bk(i32) bl(UTF) bu(u8) bw(u8)`。
  - r=46 type=2 `ai.c @2194`：`[46][i16][u8 ?][u8 al][u8 am][u8 nSkills]` + n×bz
    + `i32 金租 i32 银租 i32 铜租 u8 税率 i16 租期(分) i32 广告时长`
    （客户端 `g.a(Vector)`：f[0..2]=租金、w=税率、z=租期、A=广告时长）。
- 操作命令：
  - 租用：`xrentplayer <sid> <sk1> <lv1> <sk2> <lv2> <金> <银> <铜> <介绍>`
    （确认框 195，`bi.java:11572`）。
  - 我的佣兵窗口（e）菜单：`查看资料`（cp 191）、`已加入队伍` → `xsoldierjoin <sid>`、
    `离开队伍` → `xsoldierkick <sid>`、`取消雇佣` → 确认框 196 → `xremovesoldier <sid>`
    （`bi.java:11354-11375`）。

### 38.2 服务端实现（src/mercenary.js）

- `player.mercenaries = [{ sid, name, level, klass, race, gender, hp/maxHp, mp/maxMp,
  skills, rent, intro, at, expiresAt, active }]`，最多 3 个，租期 3 小时，过期自动清理。
- `r=45` 返回已租用佣兵（bv 行，`aa` = 剩余分钟，客户端显示「剩余时间」）；
  `r=46 type=1` 返回候选角色（排除自己，按等级降序取 20）；
  `r=46 type=2` 返回技能（`bz`）+ 三币种租金 / 税率 10% / 租期 180 分 / 广告时长 60。
- `xrentplayer`：租金 = `max(500, 目标等级×50)`，用 `economy.spendGold` 扣金币
  （ref=`merc:sid:时间戳`），校验不能租自己 / 重复租 / 超过 3 个。
- `xsoldierjoin/kick` 切换 `active`；出战中的佣兵会以 **r13 bit8 实体**下发（见 38.4）。
- 心跳持久化补 `mercenaries` 字段；老存档没有 `eid` 时按 `1000000 + owner×10 + n` 补发。

### 38.3 真机验证（pid 1000）

- 与出生点上方「佣兵队长」（NPC 8205，`windows:[{雇佣兵,40},{回收佣兵,41}]`）对话
  → 菜单「雇佣兵」→ 窗口 g 列出候选（国建618y 士兵 12 级 …）。
- 选中 国建618y → 详情显示 `Minimum rental 600 金 / 租期 180 分 / 税率 10%`
  → 「确定租用」→ 确认框 → 服务端 `mercenaries` 增加该角色、金币 15200→14600。
- 主菜单 Mercenary → 窗口 e：`国建618y 士兵 12 级 / Not played / 剩余时间 166 分钟`；
  菜单「已加入队伍」→ `active=true`，「离开队伍」→ `active=false`，
  「取消雇佣」→ 确认 → 服务端 `mercenaries=[]`。
- 已知：佣兵作为战斗随从（r13 bit8 的 `bx.bJ` 实体）尚未下发，窗口里固定显示 `Not played`
  的原因在客户端本地列表；本轮完成的是列表 → 租用/解雇 → 状态落库。

## 三十九、商城分类 / 时装外观 / 背包同步（r=80 shop=1..6 + ce14 e=2/3）

### 39.1 客户端入口

- 主菜单「商城」（`av.O[1]`，`av.java:1623`）→ `av.a(false)`（`av.java:510-524`）给出 6 个分类：
  `热门货品(127) / 精品推荐(128) / 抽奖娱乐(129) / 辅助道具(130) / 奇珍异宝(131) / 时装商店(848)`。
- 选中分类 → `bi.java:13232 av.a(false, string)` 得到下标 1..6 → `bi.a((short)n)`
  → 未命中专用窗口码时走默认分支 `ai.p(n)`（`bi.java:5915`）= `r=80&pid=&shop=n&type=1`。
- 购买：商店网格 `cg(j=12)` 选物品 → 菜单「购买」→ `ce.b((byte)1, count, 0, shopId, shelf, pid)`
  （`bi.java:15599`）→ 服务端 `ce type15 e=1`（`ai.c(j)` 是**货架下标**）。
- 外观：角色 → 装备（`new w(3,...)`，`bi.java:13407`）→ 槽位由 `w.e[]`（`w.java:13`）
  映射到 `am.g(slot)`；`am.d[]`（`am.java:7`）里 `type 8 = 项链`、`12 = 武器` 等。
  穿/脱：`ce.b((byte)2/3, 0, amSlot, pid, defId)`（`w.java:17049/17084`）→
  `ce.b(byte,byte,byte,int,int)`（`ce.java:570`）= **type14**，字段 `e=2/3、g=槽、m=defId`。

### 39.2 服务端

- `world.shopItemsFor` 改为**一张图聚合所有商店**（家园图 121 有 1..6 六个分类）；
  `handleShop`/`type15 e=1` 按 `shopId` 过滤货架，玩家不在该图时按 shopId 反查地图。
- `items.bagRowsOf`：背包槽从 **20** 起（`am.b[]` 下标 20..h）；装备类补默认耐久
  （否则客户端显示「已损坏」并拒绝穿戴）；不再采用物品定义里的 `slot`
  （商店会塞 `slot=20+i`，多件商品会挤在同一槽）。
- `r13 bit4 inventory` 改为下发**角色自己的背包** `items.bagRowsOf(p)`（新角色首次登录
  由 `playerFor` 迁移模板），不再下发地图模板；交易卡仍由 `cardBagRows` 单独排槽。
- `ce type14`：`e=2 且 m>0` = 装备（`items.equip`），`e=3 且 m>0` = 卸下
  （`items.unequip`）；`m=0` 的旧语义保留为按槽丢弃。
- 外观时装/坐骑用 `type 8`（客户端「项链」槽），`partCode` 写进 r13 `bz` 的 bit8-15
  （`bx.k()` → `ar.a(partCode)`），与造型 face（bit30-31）互不影响。

### 39.3 真机验证（pid 1000，duiwu2）

- 主菜单 → 商城 → 时装商店 → `r=80&shop=6` 返回 `50 00000000 01 03 2af9 …`（3 件，首件 11001）；
  选「时装·赤焰」→ 购买 → 金币 **14600 → 13800**，背包新增 `11001`。
- 重登后背包仍显示 7 件（r13 bit4 = 角色背包）；此前只发地图模板，重登后买到的物品会消失。
- 角色 → 装备 → 项链格 → 列表显示「时装·赤焰」→ 装备 → 服务端
  `worn.necklace = it_…`，且物品仍在背包；重登后 `ai.g.bz = 0x100`（bit8-15 = 1），
  客户端按 `partCode=1` 换外观部件。


### 38.4 佣兵出战（r13 bit8 的 `bx.bJ` / 窗口 e 的 Play）

- 客户端 `ai.g()` @ `ai.java:686`：遍历 bit8 实体，`bF == bk` 的是队长；
  其它实体的 `bF` 指向队长时进入队长的 `bJ` Vector。`ai.java:692` 会**跳过 `bk < 1000`**。
- 窗口 e 的 `e.b(bv)` @ `e.java:88`：`ai.g.bJ` 里存在 `bx.bk == bv.bk` 才显示 **Play**，
  否则 `Not played`。
- 服务端：`mercenary.entityRows(owner, pos, resolve)` 把 `active` 的佣兵展开成 bit8 实体：
  - `id = eid`（≥1000，`1000000 + owner×10 + n`），与 r=45 行的 `id` **完全一致**；
  - `bF = owner.id`，`x/y` = 主人所在格右侧一格（每次 r13 重发，天然跟随）；
  - 外观用租用时的快照 `face/bz/bA/by`，bit9 同时补名字/等级。
- 命令回传的 `bv.bk` 现在是 `eid`，`xsoldierjoin / xsoldierkick / xremovesoldier`
  同时接受 `sid` 与 `eid`（兼容旧数据）。
- 真机：佣兵窗口 e 从 `Not played` 变为 **`Play`**，客户端内存
  `ai.g.bJ = [{id: 1010000, bF: 1000}]`；解雇后 `mercenaries=[]`。

## 四十、世界大战（r=26 国家列表 / xjoinworldwar 宣战 / r=27 战况）

### 40.1 客户端入口与协议

- 主菜单 `av.O` 第 6 项「国家」（`av.d(5)`）→ 国家子菜单 `av.d(892)`「世界大战」
  → `ai.u()` = `r=26&pid=`（`bi.java:13160`）。
- `bi.java:7010` `case 26` → `new ad()`（窗口 127）：
  - 行来自 `ai.c(byte[])`（`ai.java:3919`）解析的 `p`：
    `a(i32 国家数字id) b(UTF 状态) c(i64 争夺时间) d(UTF 国家名) e(UTF 报名截止)
     f(u8 最低等级) g(u8 最高等级) h(UTF 在线战斗) i(UTF 当前占领)
     j k l m n o(i32×6；j/k/l=备战费用) p q(i16×2)`，
     **循环后还有 i32 bc = 我的国家数字 id**（漏了会错位）。
  - 列表第二列渲染成 `p.b + av.d(895)`（895=`战斗`），所以状态用「正在」拼成「正在战斗」。
- 行菜单（`ad.a`）：返回 / 战斗详情(896) / 参战(897) / 已参战国家列表(898)。
  - 参战：说明框 → 确认框 → `xjoinworldwar <p.a> <p.a()>`
    （`bi.java:1086`；第二参是 `p.a()` 的日期字符串，**不是金币**）。
  - 已参战国家列表：`ai.a((byte)1, p.a, p.a())` = `r=27&type=1&wmap=&warDate=`
    → 窗口 129（`ae`）三列：国家名 / 国力 / 军力（`ai.r @ ai.java:3961`）。
  - 战斗详情：`r=27&type=2`（观战，3×UTF）或 type=3（信息库）。

### 40.2 服务端

- `r=26` 改为 `handleWorldWarList`（原「玩家详情列表」占位实现，客户端从未用它）：
  - `social.warNationRows(player)`：列出**除自己国家外**的所有国家；
    `a=numId`、`d=名称`、`c=交战开始时间/now`、`b='正在'|''`、`j/k/l=0`（客户端不带费用）；
  - 尾部 `bc = 我的国家 numId`（没有国家 = -1）。
- `xjoinworldwar <numId> [date]`：`social.nationByNumId` 解析目标国 → `declareWar`。
  `declareWar` 允许 `reserveGold=0`（客户端不传金额），>0 时仍校验国库。
- `r=27 type=2` 返回每场战争双方的 `[国家名, 备战中/交战中, 军力]`；type=3 仍为空。
- 真机：pid 1000 创建「测试王国」（国王，bG=4/bI=4）→ 世界大战列表 3 个国家
  → 选「实测建筑国」→ 参战 → 确认 → 列表变「正在战斗」；
  已参战国家列表窗口 129 显示双方：测试王国 / 实测建筑国（国力/军力）。

## 四十一、锻造（r=108 配方 + ce type15 e=7）

### 41.1 客户端链路

- NPC 窗口码 `4800..4899`：`bi.a(short)` 里 `ai.k(s2)==10` → `ai.x(s2)` = `r=108&shop=<code>`
  （`bi.java:5816`）。
- 响应 `ai.d(byte[])`（`ai.java:4027`）解析出 `cb` 列表 → `new cc(169,...)`
  （`bi.java:7232`），窗口标题 `av.d(977)`「锻造物品」。
- cb 行 = `bu`（成品）+ 3 组材料（`aj/ak/al`、`am/an/ao`、`ap/aq/ar` = id/名字/数量）
  + 三币价格 `as/at/au`。`cb.c(true)` 渲染「锻造需求物品」，材料不够时标红
  （`cc.java:164`、`cb.java:45-95`）。
- 选中配方 → 菜单「锻造」(`av.d(977)`) → `ce.b((byte)7, 0, ai.u, ai.M, 配方下标, pid)`
  （`bi.java:17682`）= **ce type15 e=7、j=配方下标**。

### 41.2 服务端

- 内容包新增 `catalogs.forge`：
  `[{ id: 成品, materials: [{id,count}…], gold/silver/copper }]`（最多 3 组材料）。
- `r=108` 从 `handleMerchant` 改注册到 `handleForgeList`：
  `forge.recipeRows()` 把配方编成 cb 行（成品 bu + 3 组材料 + 三币价格），
  `merchantListResponse(108, rows)`；状态必须 >0，客户端才开锻造窗。
- `ce type15 e=7`（`forge.craft(player, 配方下标)`）：
  1. 按 `materials` 检查背包数量（不足 `missing_material`）；
  2. `economy.recordMoney` 扣三币（不足 `insufficient_gold`，整体失败）；
  3. `items.removeItem` 扣材料、`items.addItem` 产成品。
  该分支**不走静默作用域**：客户端只做本地“够不够”判断，实际扣减/产出由服务端推送
  （`xalter_bag_change` / `ce type14 e=1` / `xalter_money*`）。
- 内容包新增 NPC「锻造师」（id 8206，`windows:[{锻造,4801}]`），出生点下方一格。

### 41.3 真机验证（pid 1000 / duiwu2）

- 面向下方 NPC → 「锻造」→ 提示 → 锻造列表：`精铁剑`，需求
  `红宝石×1 / 绿宝石×1 / 金币 500`（符合条件）。
- 选配方 → 菜单「锻造」→ 服务端结算：金币 **18200→17700**，
  `红宝石 1→0`、`绿宝石 3→2`，背包新增 `精铁剑(10093)×1`；
  列表详情立刻变成材料不足（红宝石已消耗）。

## 四十二、摆摊 / 玩家交易（r=77 发布 + r=80 摊位 + ce type15 e=1/e=2）

### 42.1 客户端链路

- 摆摊：商店/背包窗（cg j=12）选自己的物品 →「摆摊」(`av.d(45)`, `bi.java:15914`)
  → 填 数量/金/银/铜 → `ai.d(String)` = `r=77&sl=<hex>`。
  - `sl` 每件 **12 字节**（`ai.java:1246`）：
    `slot(u8) count(u8) gold(i16) silver(i16) copper(i16) defId(i32)`。
  - 成功响应（`ai.l @ ai.java:4586`）：`[77][i16 0][u8 n] + n×(slot,count,i32×3)`，
    客户端标记背包物品 `Z` 并设 `ai.g.bn=3`。
- 交易：点击带 `bn==3` 的玩家 →「交易」(`av.d(107)`, `bi.java:16148`)
  → `ai.p(pid)` = `r=80&shop=<pid>`；r=80 响应走 `ai.g` → `bi.o(ai.M)`
  - `ai.M == 自己` → cg(13) 管理自己的摊位；
  - 别人 → cg(10) 摊位列表（`bu` + 三币价 `V/W/X`）。
- 买入：`ce.b((byte)1, count, ai.u, ai.M, 货架下标, pid)`（`bi.java:15599`）
  = type15 `e=1, i=摊主pid, j=下标, f=数量`；
- 卖出：`ce.b((byte)2, count, 0, ai.M, defId, pid)` = type15 `e=2, i=摊主pid, j=defId`。

### 42.2 服务端

- `server/src/stall.js`
  - `parseSl` / `open(player, sl)`：校验背包数量（同 defId 合并、不超过持有数），
    写 `player.stall = { items:[{defId,count,gold,silver,copper,slot}], at }`，
    `player.bn = items.length ? 3 : 0`；空 sl 收摊。
  - `openResponse`：r=77 行（slot/count/i32×3）。
  - `shopRows`：r=80 的 bu 行（成品名/type/count + 三币价 `v1/v2/v3`）。
  - `buy(buyer, seller, index, count)`：买家按三币价扣款、卖家收款，
    物品从卖家背包扣、进买家背包，摊位数量递减；卖空自动收摊（bn=0）。
  - `sellToStall(visitor, owner, defId, count)`：访客把物品按基础价卖给摊主。
- `r=77` 注册改为 `handleStall`（原来误注册到 `handleMapUpdate`，客户端从未发过“地图更新”）。
- `r=80` `handleShop`：`shop` 命中玩家 pid 且有摊位 → 返回摊位货架行。
- r13 `bit8` 自身/其他玩家实体带 `bn`（`bxListResponse` 已有字段），客户端才出现「交易」。
- `ce type15 e=1/e=2` 命中玩家摊位时**不走静默作用域**：客户端 cg(10) 不做本地加减，
  买卖双方的物品/三币增量都要推回客户端（`xalter_bag_change` / `ce type14 e=1` / `xalter_money*`）。

### 42.3 验证

- 单测 `server/test/stall.test.js` 4 条：r=77 行字节/落库、r=80 摊位行与三币价、
  买入扣款转物品/卖空收摊、访客卖给摊主。
- HTTP 真机数据：`r=77&pid=24&sl=...` → `4d000001180500000032...`
  （slot 24 / count 5 / 50 金），`r=80&shop=24` 返回该摊位行；
  管理端 `bn=3`、`stall.items=[{20001,5,50}]`。

## 四十三、附魔 / 消除附魔 + 合成

### 43.1 附魔 / 消除附魔（ce type20 e=5/e=6）

- 客户端：装备窗 w 的物品菜单加入「附魔」(`av.d(887)`) /「消除附魔」(`av.d(886)`)
  （`w.java:618-621`）。
- 附魔列表：`bi.java:9672` 只列背包 20..49 槽里 `defId 44000..44999` 的卷轴；
  选中 → `ce.a((byte)5, 装备槽, 卷轴槽, 装备id, 卷轴id, pid)`（`bi.java:14515`，type20）。
- 消除附魔：要求背包有 `46587`，`ce.a((byte)6, 卷轴槽, 装备槽, 卷轴id, 装备id, pid)`
  （`bi.java:17200`）。
- 服务端 `server/src/enchant.js`：
  - `apply`：卷轴必须是 44000..44999 或带 `enchantId`；把 `enchantId/enchantValue`
    写进装备行（bu `ag/ah/ai`），消耗 1 张卷轴。
  - `remove`：必须持有 46587；清空附魔字段并消耗卷轴。
  - `items.bagRowsOf` 下发 `enchantId/enchantValue/enchantExtra`（客户端 w 详情直接显示）。
- 内容包新增：44001 附魔卷轴·锋锐（攻击+5）、44002 附魔卷轴·坚壁（防御+5）、
  46587 消除附魔卷轴，并上架荒村商店 1001。

### 43.2 合成（r=76 + ce type15 e=6）

- 客户端：NPC 窗口码 `4000..4499`（`ai.k(s2)==5`）→ `ai.w(s2)` = `r=76&shop=<code>`
  （`bi.java:5809`）→ `ai.d` → cc(135)「合成需求」；菜单「合成」(`av.d(885)`) →
  `ce.b((byte)6, 0, ai.u, ai.M, 配方下标, pid)`（`bi.java:17700`）。
- 服务端：`handleMerchant` 在 `r=76 && shop in 4000..4499` 时返回 `forge.synthRows()`
  （内容 `catalogs.synth`）；`ce type15 e=6 && i in 4000..4499 && f==0` 走
  `forge.craftSynth`（扣材料/三币 → 产出，不走静默作用域）。
- 内容包新增：大还丹(20003) = 金创药×2 + 200 金；锻造师 8206 增加「炼金」窗口 (4001)。

## 四十四、世界大战自动结算与收益

- 时间线（`social.js`）：`pending → prep（24h）→ battle（1h）→ settled`。
  `advanceWars(now)` 在 `battle` 且 `now > battleEndsAt` 时**自动结算**；
  `handleHeartbeat` 每次心跳推进一次（没人看战报也会结算）。
- 胜负：国力 = 国库 + 成员数×100；高者胜，平局防守方胜。
- 收益（以客户端文案 game-strings 1187/1200 为准，12-15 修正）：
  - 攻方胜：返还自己储备 R + 守方已付的同额 R（合计 2R）；
    守方**未付**储备时改为抢败方国库 5% + 随机拆 1 座建筑；
  - 守方胜：拿走攻方全部储备作为赔款（自己付过的储备退回）；
  - `war.report` 记录 `reserveGold/reserveSilver/defenderPaid/payoutGold/
    payoutSilver/spoilsGold/spoilsSilver/buildingRemoved`（并保留旧的
    `payout/spoils` 金币口径），写入 `liveops.state.warReports`（最近 200 条）。
- 客户端可见：
  - 双方成员收到 `xalter` 系统通知（`push.notify`，r13/heartbeat 尾部）；
  - `r=27 type=2`（战斗详情→观战）在活跃战况后追加已结算行：
    `[胜方名, "胜方 胜 败方", "+奖励金币"]`。
- 真机/HTTP（pid 24 / 测试国 vs 联调国，储备 5000，宣战时间回拨 25h）：
  - 宣战后 `treasury 46400 → 41400`（冻结储备）；
  - 到点后 `/api/nations/wars` 返回 `state=settled`、`payout=5000`，
    国库回到 `46400`；
  - `r=27 type=2` 返回 `['测试国', '测试国 胜 联调国', '+5000']`。

## 四十五、佣兵参与战斗结算

- `mercenary.battleAllies(player)`：只取出战中（`active`）的佣兵，转成战斗单位
  （atk = 8+等级×2、def = 等级、hp/mp 取租用快照、skills 取租用记录，slot=15）。
- `battle.start({ mercenaries })` 写入 `session.allies`；`#roundPve` 在玩家出手后，
  每个存活佣兵对第一个存活敌人追加一次普攻（`ceActionHeader/ceHit` 用槽位 15 播放）。
- `handleBattleAction` 的补开战斗路径传入 `mercenary.battleAllies(player)`。
- 单测：`merc-battle.test.js` 3 条（active 佣兵进 allies 且回合内额外命中；
  未出战佣兵不进战斗；r=30 首回合两个 actor=15 攻击头）。
- HTTP（pid 24 租 pid 1000 为佣兵、`xsoldierjoin 1000`，r=30 首回合）：
  ```
  header70 actor 15 target 0 g 1 hits 1   ← 玩家出手（miss，delta 0）
  header70 actor 15 target 0 g 1 hits 1   ← 佣兵出手（delta -31）
  ```
- 客户端能力边界（穷举 `bi.a(bv[])` @ bi.java:9966-10011）：
  - 友方单位只有两个来源：宠物 `ai.g.bL` 与玩家 `ai.g`。宠物槽位
    `n2 = 有队友 ? 10 : 14`（bi.java:9982），玩家紧随其后
    （`n2+1` = 11 或 **15**，bi.java:9990-9994）。
  - 队友来自 `ai.i`；全仓 `ai.i` 只有清空（bi.java:4375/4533）和
    **从自身重新排序赋值**（bi.java:10023），`ai.i.addElement` 命中 0 次，
    即该构建里没有队友入队通道，更不可能把佣兵注入为独立友方单位。
  - 因此佣兵伤害只能以玩家槽位 15 播放；服务端结算与客户端血条仍保持一致。

## 四十六、国战信息库（r=27 type=3）

- `handleBattleReport type=3` 返回 `[据点名, 国家名, "x,y"]`：
  每个国家按 `numId` 顺序对应一张地图，据点名 = 地图名+「据点」，
  坐标 = 地图 `entry` 的格坐标（像素/24）。
- 验证：`r=27&pid=24&type=3` 返回 4 行
  `['荒村据点','实测建筑国','2,2'] …`。

## 四十七、宠物技能学习（聊天命令）

- 客户端窗口 58 的菜单数据来自 NPC 的 `ba.j/k/l` 数组（内容包未建模），
  因此提供客户端内可执行入口：聊天框 `xpetlearn <skillId>` / `xpetforget <skillId>`。
- `pets.learnSkill`：要求出战宠物、技能定义存在、最多 4 个、每个 300 金；
  写入 `pet.skills`（下次 r=43 详情/宠物技能窗可见）。
- 真机命令（pid 24，荒野幼狼）：`xpetlearn 5` → `pet.skills=[{3},{5}]`、
  金币 2618→2318；重复学习不叠加；`xpetforget 5` → 只剩 `{3}`。

## 四十八、宠物训练师原生技能菜单（窗口 58 真入口）

- 内容包 `npcs[].actions` → ba 的 `j/k/l/i` 数组（`baSegment`：`i16 id + utf name + i16 x + i16 y + i16 m + u8 n`）。
- 客户端在 NPC 对话里把非空条目渲染成「学习 XXX」；选中后走 `bp` case 9：
  `ce.b(ba.k, ba.l, pid, ba.j)` → **ce type4 e=99 f=1 m=技能id**。
- `activities.dispatchCommands` 在 type4 开头识别 `e===99 && f===1`：调 `pets.learnSkill`
  （出战宠物、最多 4 技能、每个 300 金），成功后 `push.notify` 并持久化。
- 内容：宠物训练师 8200 增加三条 `actions`（冰霜箭 5 / 治疗术 4 / 守护 6）；
  位置从 `(72,48)` 移到出生点下方 `(48,72)`，锻造师 8206 让位到 `(96,72)`。
- 真机（duiwu2/pid1000，荒野幼狼）：
  - 截图菜单：`对话 / 学习 冰霜箭（300金） / 学习 治疗术（300金） / 学习 守护（300金） / 宠物融合 / 离开`；
  - 选「学习 治疗术」后金币 **17700 → 17400**，`pet.skills` **[{3}] → [{3},{4}]**。
- 聊天命令 `xpetlearn/xpetforget/xpetadopt` 保留为调试入口。

## 四十九、国战据点占领

- 归属表：`liveops.state.strongholdOwners[seatNationId] = ownerNationId`；
  每个国家有一个「王城据点」（seat），默认归属自己。
- `settleWarNow` 结算时调用 `captureStronghold(winner, loser)`：胜方夺取败方王城，
  写入 `war.report.captured = { seatNationName, fromNationName, toNationName, … }`，
  双方成员收到「夺取/被占领」系统通知；同一据点已属胜方时不重复记。
- 客户端信息库（`r=27 type=3`，表头 据点/国家名/坐标）按 `strongholdOwnerOf`
  输出归属国名；被占领后该行国家名变为占领国。
- HTTP（pid 24 / 测试国 攻 联调国，时间回拨 25h，储备 0）：
  - 结算：`winner=测试国`，`captured={seatNationName:'联调国', toNationName:'测试国'}`；
  - 信息库：`['枯木沼泽据点','联调国','2,2']` → `['枯木沼泽据点','测试国','2,2']`。
- 单测 `war-settle.test.js` 新增 1 条：自动结算后 `strongholdOwnerOf(loser)=winner`，
  信息库对应行显示胜方国名。
- 客户端能力边界：世界大战只有「参战（xjoinworldwar）/战况（r=27 type=2）/
  信息库（type=3）」三个窗口，没有独立战场地图入口；据点归属变化通过信息库体现。

## 五十、世界大战客户端可见面穷举（结论：无独立战场地图/占领入口）

证据链（decompiled）：

- 主菜单 `bi.java:13154-13164`：
  - `av.d(900)`「国战列表」→ `ai.t()` = **r=25**
  - `av.d(892)`「世界大战」→ `ai.u()` = **r=26**
- r=26 响应打开窗口 **ad(127)**：`bi.java:7000-7015`（`case 26 → new ad()`）。
- ad 只有 4 个选项（`ad.java:204-206`）：
  `返回 av.d(43)` / `战斗详情 896` / `参战 897` / `已参战国家列表 898`。
  - 详情文本：`ad.java:96-135`（争夺时间 `p.d`、报名截止 `p.e`、在线战斗 `p.h`、
    国家等级限制 `p.f`-`p.g`、备战费用 `p.a(false)`、当前占领 `p.i`、可宣战国家数 `p.q/p.p`）。
  - 参战确认：`ad.java:142-186` → 客户端命令 `xjoinworldwar`（`bi.java:1082-1089`）。
  - 已参战国家列表：`bi.java:1093-1104` → **r=27 type=1**。
- 观战/信息库二级菜单：窗口码 32（`bi.java:5819-5838`）→ `av.ar`（`av.java:1654`）
  → `bi.java:1058-1067` 分别发 **r=27 type=2 / type=3**。
- r=27 三种模式都只是 **ae 表格**（`bi.java:6938-6993`）：
  - mode1 → 窗口 129：列 `国家名 / 国力 / 军力`
  - mode2 → 窗口 130：列 `国家名 / 分享 / 军力`
  - mode3 → 窗口 131：列 `据点 / 国家名 / 坐标`
- 129/130/131 的事件处理只有「返回」：`bi.java:12031-12043`（129 仅 `n2==1` 关闭；
  130/131 转 `private c(ae,int)` @ `bi.java:1041-1046`，同样只处理关闭）。
- `ad.java` 全文没有任何 `ce` / `ai.e` 地图进入或占领命令（仅读 `ai.bb` / `ai.g`），
  参战命令由 `bi.java:1086` 单点发出。
- 字符串层面也没有「进入战场 / 战场地图 / 占领」动作项：
  t4 的国战相关项只有 `766 国家战场`（详情标签，`bi.java:1015`）、
  `910 当前占领`（详情标签，`ad.java:123`）、`923 据点` + `922 坐标`
  （信息库列头，`bi.java:6982`）；t5 `276` 是宣战确认文案（胜利后占领该地区）。

结论：**客户端没有战场地图或据点占领交互入口**；「占领」只是国战结算的文案结果。
服务端对应实现 = 自动结算 + `strongholdOwners` 归属（§44 / §49），
信息库 `r=27 type=3` 是唯一可见的据点归属面。

## 五十一、世界大战字段映射修正（r=26 / r=27 type=1）

- r=26（ad 列表 + 详情，`ad.java:20-29` / `bi.java:1015-1031`）：
  `a`=数字国家 id、`b`=状态前缀（+`av.d(895)`「战斗」）、`c`=争夺时间毫秒(big64)、
  `d`=国战时间文本、`e`=防守方、`h`=国家战场、`i`=进攻方、
  `j/k/l`=备战费用（金/银/铜）、`m/n/o`=木材/铁矿/石材。
  旧实现把 `d` 填国家名、`h` 填固定时间、`i` 填「无」，详情窗显示错位。
- r=27 type=1（窗口 129 三列 国家名/国力/军力，`bi.java:6947-6954`）：
  `row[1]=bf.i` 是**国力（国库）**，`row[2]=bf.c` 是**军力（战争储备）**；
  旧实现两列写反，已修正。
- HTTP 实测（pid 24）：
  ```
  r=26 → {'a':3,'b':'正在','d':'12-15 15:38','e':'联调国',
          'h':'枯木沼泽据点','i':'测试国','j':0}
  r=27 type=1 → 测试国 国力(i)=32767（国库 46400 截到 i16）、军力(c)=0
  ```

## 五十二、r=25「国战列表」修复（原为玩家搜索）

- 客户端证据：`ai.t()` @ `ai.java:1609` 发 **r=25**；`bi.java:13154`「国战列表」→ 该请求；
  `bi.java:6904` case 25 → `b(Vector)`（`bi.java:6727-6771`）渲染 **窗口 25/132**：
  列 = [893 时间, 776 进攻方, 775 防守方]，
  `d`=争夺时间、`i`=进攻方名、`e`=防守方名；
  胜负标记：`o == m` → 进攻方「胜利」、`o == n` → 防守方「胜利」，
  否则 `r(bl) == 1` → 「应战」。
- 旧 `handlePList` 返回 `playerSearch`，窗口 25 显示的是玩家列表（真正接错）。
- 现在 `social.warListRows` 输出 p 行：`a`=目标国数字 id、`m/n`=攻/守方数字 id、
  `o`=胜方数字 id（未结算 -1）、`d`=时间文本、`i/e`=攻/守方名、`h`=国家战场、
  `j`=备战费用、`bl`=未结算 1 / 已结算 0；`protocol.warListResponse` 按 p 类顺序编码。
- HTTP（pid 24）：
  ```
  测试国 vs 联调国（未结算）: o=-1 bl=1 time=12-15 15:38 h=枯木沼泽据点
  测试国 vs 联调国（已结算）: o=1  bl=0 time=12-14 14:27
  ```

## 五十三、外围账号功能（注册 / 快速注册 / 验证码 / 找回密码）

- **r=69 验证码**（`ai.java:6308/6314`，`bi.java:2012`）：
  `[69][i16 0][i32 len][PNG]`。服务端 `captcha.js` 生成 4 位数字点阵 PNG（zlib 手写 PNG，
  无外部依赖），按 pid 保存 5 分钟、一次性消费；`verifyCaptcha` 防重放，
  未签发时兼容放行。
- **r=68 注册账号**（`ai.java:1685/4299`，`bi.java:1995/4340`）：
  请求 `op=1` 账号+验证码 → `op=2` 角色名 → `op=4` 密码；
  响应必须是 `[68][u8 op][i16 status][UTF value]`，客户端用 value 更新
  `ac`（账号）/角色名/`ad`（密码）。旧实现把 op=1 当改密、回包是 26 字节结构，
  客户端会解析错位。
  - 服务端新增 `accounts.registerAccountName(uid, un)`：游客账号键改为新用户名，
    保留 uid 与角色；`accounts.setPasswordByUid` 供 op=4 设密。
  - HTTP/单测：op=1 返回账号名、op=2 返回新角色名、op=4 返回新密码；
    新密码可登录、旧游客密码失效；重复账号/验证码错误返回负 status。
- **r=66 快速注册**（`ai.a(un,pwd,mob)` @ `ai.java:1666`）：
  服务端首次登录即注册；HTTP 实测 `r=66&un=<新号>&pwd=fastpw1` → head 66/status 1，
  同账号错误密码 → status -104。
- **忘记密码**：客户端登录页「忘记密码」（`av.d(1204)`）走的是短信/邮箱绑定
  （`n.java` 菜单 + `bi.java` case 6 的「手机快捷/临时绑定」+ `bw` 短信通道），
  J2ME 无页面输入重置码；服务端提供等价的 Web 找回：
  `POST /api/auth/forgot` → `POST /api/auth/reset`（`liveopsApi.js:248-275`，
  已有测试 `liveopsApi.test.js:208`）。短信/邮箱发送需要运营商/邮件服务，属于外部依赖。

## 五十四、客服 / 举报 / 角色恢复工单（r=21）

- 客户端证据：`ai.a(cf)` @ `ai.java:1891` 构造
  `r=21&pid=<pid>&att=<hex 30B>&msg=<hex>`；
  表单入口在 `bi.java:14211`（窗口 207，`f` 类），菜单「联系客服」`av.d(751)`
  → `av.au`（充值问题/BUG/账号/密码/缺少物品/角色恢复/举报/网络/建议，`av.java:1657`）。
- `att` 30 字节：6×i32（金/银/铜 + 3 组物品数量）+ u8 g + i32 h + u8 k；
  `msg` 是 `av.c(String)` 的 UTF-16BE hex（`decodeClientText` 还原）。
- 服务端 `handleAttack`（r=21）现在写入 `gm.createTicket`：
  标题「客服/举报」，正文 = 消息 + `附件/数量: gold:.., item1:..`，
  可在 `/api/admin/tickets` 查看/回复/关闭。
- 回包：成功 `[21][i16 0][i16 0]`（客户端显示「发送成功」av.d(500)）；
  空内容/角色不存在 → `[21][i16 -1][UTF]`。
- HTTP 实测（pid 24，att=gold100/item1×1）：
  ```
  r21 → head 21 status 0 n 0
  /api/admin/tickets → {title:'客服/举报',
    body:'HTTP ticket test\n附件/数量：gold:100, item1:1', status:'open'}
  ```

## 五十五、忘记密码的处置闭环

- 客户端登录页「忘记密码」只能走短信/邮箱绑定（见 §53），J2ME 内无重置码输入页；
  私服没有短信/邮件网关时，实际处置路径是：
  1. 玩家在游戏内「联系客服」提交「账号/密码问题」工单（r=21，→ GM 工单，见 §54）；
  2. 客服核对身份后调用 **`POST /api/admin/account/reset`**（管理员 token）重置密码；
  3. 审计记录 `admin_account_reset`。
- 自助路径仍保留：`POST /api/auth/forgot` → `POST /api/auth/reset`
  （`EMPIRE_SHOW_RESET_CODE=1` 时回验证码，生产应接短信/邮件网关）。
- 测试：`liveopsApi.test.js` 新增「管理员重置账号密码」——旧密码失效、新密码可登录。

## 五十六、main 合并回归修复与剩余细节（12-15）

- **r=26 / r=77 / r=108 路由被合并覆盖**：
  `index.js` 曾把 r26 指回 `handlePList`、r77 指回 `handleMapUpdate`、
  r108 指回 `handleMerchant`，并删掉 `handleWorldWarList/handleForgeList/handleStall` 导入。
  表现：世界大战列表字节头错误、摆摊发布落到地图更新、锻造窗口变成普通商店。
  已恢复 r26→`handleWorldWarList`、r77→`handleStall`、r108→`handleForgeList`。
- **家园图 121 商城多分类**：`world.shopItemsFor` 被退回「一张图只取第一个 shop」，
  时装商店 1..6 分类全部消失（`mall-shop.test.js` 6 条失败）。
  恢复 `shops.filter(mapId).flatMap(...)`，6 个分类与时装 11001–11003 重新可见。
- **r=87 属性面板空白**：内容/PG 没有 `attributes` 时，旧代码把
  `attributeRowsOf` 的 `{a,b}` 直接交给 `attributeListResponse`（读 `value/name`），
  `utf(number)` 抛异常被校验层吞掉 → 返回空包。现在映射为
  `{value, name}`（攻击/防御/生命上限/…），面板按角色/装备实时属性显示。
- **r=93 部位过滤**：见 §20.7，0 部位不再忽略。
- **图鉴 stype 过滤**：见 §33，已完成/未完成过滤保留绝对下标。
- 验证：`server` 全量 **735 条（734 通过 + 1 PG 跳过，0 失败）**；
  `mall-shop` 6/6、`protocol` 113/113。

## 五十七、外围 x 命令补全（整理/佣兵恢复/兑换码）

- **xpackup `<0|1|2>`**（窗口「Finishing backpack / Organize the warehouse」，
  bi.java:17486-17500）：0=背包、1=仓库、2=仓库2（无则仓库）。
  服务端按 `type` + `defId` 排序；直接改 player.bag/warehouse，
  由 x 命令统一 `accounts.updatePlayer(pid,{})` 标记持久化。
- **xrecoversoldier `<sid|eid>`**（窗口「Recover HP / MP」，bi.java:11378）：
  `mercenary.recover` 按 `等级×50` 金币收费，HP/MP 拉满；未租用返回 `not_hired`。
- **xcoupon `<code>`**（输入框菜单 9，bi.java:4066）：
  `liveops.state.coupons[CODE] = {gold, items[], maxUses, uses, expiresAt}`；
  一次性/每人一次/总量/过期校验，奖励直接入包；管理端：
  `POST /api/admin/coupon`（创建）、`GET /api/admin/coupons`（列表），审计 `coupon_create`。
- x 命令统一持久化：`handlers` 在 x 命令执行后调用 `accounts.updatePlayer(pid,{})`，
  避免只改内存字段的玩法（农场/背包排序/兑换码）在重启后丢失。
- 测试：`xcommands-misc.test.js` 3 条；全量 761 条（760 通过 + 1 PG 跳过）。

## 五十八、剩余 x 命令闭环（雇佣兵/家园仓库/回收/王位）

- **r=49 修正为家园仓库**：客户端唯一请求点是 bi.java:9018「Browse home warehouse」
  → `ai.H()` = `r=49&pid`，解析器 `ai.n`（ai.java:3006）把 **status 位置当条数**读，
  每条 = `i32 uid(bu.af)` + `bu`；旧实现返回竞技场信息，导致仓库窗口永远空、
  `xhomestore_get` 没有 uid 可回传。现在返回 `home.warehouse` 行 + 容量。
- **xhomestore_put `<slot> <defId>`**（窗口 219，bi.java:15467）：背包整叠入家园仓库；
  容量 = 20 + (warehouseLevel-1)×10。
- **xhomestore_get `<uid>`**（bi.java:15485）：按 r=49 的 `bu.af`（uidNum）取回背包。
- **r=45 type=2/3/4**：
  - type=2「Market Mercenary」→ 其他玩家挂牌（`ba`=pid，价格=等级×50，最低 500）；
  - type=3「System mercenaries」→ 3 个系统 NPC（`ba`=900001..900003，600/900/1500 金）；
  - type=4 回收列表 → 已租佣兵（`ba`=sid 或 eid，回购价=租金 50%）。
- **xbuysoldier `<ba>`**（bg 窗口「Hire」，bi.java:11634）：
  `ba>=900000` 买系统佣兵；否则按玩家 pid 走 `rent`（等价 xrentplayer）。
- **xrecyclesoldier `<ba>`**（bi.java:9527）：「Rent」菜单回收佣兵，退 50% 租金。
- **xrecycle `<defId> <count>`**（ai.M==53 回收商店，bi.java:15594）：
  按 50% 回收价卖店（不依赖当前地图）。
- **xhome_register `<pid>`**（婚礼菜单「Application happy nest」，bi.java:9394）：
  登记幸福窝（home.registered/registeredAt），重复登记返回 already_registered。
- **xthrone `<pid>`**（窗口 97，密码 123 后，bi.java:2583）：
  国王把王位转让给同国成员（leaderPid/memberRanks 更新，审计 nation_throne_transfer）。
- 测试：`xcommands-remaining.test.js` 7 条；全量 **768 条（767 通过 + 1 PG 跳过，0 失败）**。

## 五十九、心跳命令队列补齐（背包同步/属性点/六维顺序）

继续挖 `r=15` 的 `d=` ce 命令队列，发现并修复三类“客户端有按钮、服务端没接”：

- **ce type14（o=14）背包同步**：
  - e=4 移动背包格（av.d(980)「移动」，bi.java:17048/17564）：按 `f=源槽、g=目标槽` 移动 `player.bag`；
  - e=5 使用物品（bi.java:6331/6454）：药品走 `items.useItem` 扣 1 并回 HP/MP；
    复活道具（attr 92）仍走 `attr.revive`；
  - e=6 丢弃（av.d(52)/152/153，bi.java:17234）：按数量从背包移除；
  - e=7 修理装备（av.d(1011)/1012，bi.java:17131/14470）：
    `g=-1/m=-1` 表示全部已穿装备；按 `(maxDur-dur)×(level/10+1)` 扣铜币并拉满耐久；
  - e=8 绑定物品（av.d(114)，bi.java:14490）：`row.bound=true`。
- **ce type12 属性点分配**（cp 窗口「Distribution of attribute points」，bi.java:16956-16999）：
  - `e=4/5/9/8/7/6` 分别是 力量/体质/灵巧/敏捷/意志/智力（`av.c(n)=av.d(n+576)`，
    game-strings 580-585）；`m` 是本次增量；
  - 服务端按 `player.attrPoints` 校验并扣点，负增量退回点数；`e=79` 是剩余点数不单独处理。
- **playerEntity 六维顺序修正**：客户端 `bv.c(4/5/8/9/7/6)` 读 N/O/R/S/Q/P，
  之前按 `str,vit,intel,wis,agi,x` 写，导致智力/敏捷/意志/灵巧错位；
  现按 `str,vit,agi,dex,wis,intel` 下发。
- 测试：`item-sync-commands` 5 条、`attr-allocate` 3 条；全量 **776 条（775 通过 + 1 PG 跳过，0 失败）**。

## 六十、社交心跳命令补齐（加入/踢人/比武）

继续扫 `ce` 构造器，把最后 4 个“客户端有按钮、服务端没接”的社交命令补齐：

- **ce type34 / type38 = 加入队伍**（`av.d(38)`「加入队伍」，bi.java:16157）：
  - type34：收到 type37 邀请后回 `ce.b(自己, 邀请者)`（bi.java:5385），服务端按接受邀请处理；
  - type38：菜单「加入队伍」直接申请，服务端把执行者并入目标的队伍（队长/队员都解析到 leader）；
  - 上限 5 人，`team.join/accept`。
- **ce type35 = 踢出队员**（`av.d(40)`「被踢出队伍」，bi.java:16164）：
  - `l=队长, m=目标`；仅队长可踢，目标 `teamLeader=null`。
- **ce type40 = 比武邀请**（`av.d(48)`「比武」，bi.java:16105）：
  - 服务端记录 `duelInvites[to] = {fromPid, at}`，心跳里下发一次 `ce type40`；
  - 客户端收到后 `bi.a(0, 发起者, -3)` → **ce type50 e=0 i=-3**（bi.java:5396）；
  - 服务端收到 i=-3 时把双方 `arena.enqueue` 并 `tryMatch`，120 秒过期。
- `commands.js` 补 34/35/38/40 的字段布局（l,m）。
- 测试：`team.test.js` 新增 2 条（加入/踢人/接受邀请、比武邀请→接受→入队）；
  全量 **778 条（777 通过 + 1 PG 跳过，0 失败）**。

## 六十一、开通仓库 1/2（ce type39）

- 客户端证据：仓库窗口 121/122「仓库N未开放 / 是否开启新仓库? 开启需要: <价格>」
  （bi.java:17360-17375），确认后发 `ce type39 e=3/4`
  （`ce.a(byte,byte,short,short,int)` @ ce.java:323）。
- 价格：`av.l={15,350}`、`av.m={15,280}`（av.java:1593-1595），
  `av.c(int[])` 格式化为「350黄金 / 280黄金」。
- 服务端：`openWarehouse` 扣 350/280 金，创建 `player.warehouse` / `player.warehouse2`；
  已开通不重复扣费，金币不足返回 `insufficient_gold`。
- `commands.js` 补 type39 字段布局（l,e,f,i,j）。
- 测试：`item-sync-commands` 新增 1 条；全量 **779 条（778 通过 + 1 PG 跳过，0 失败）**。

## 六十二、补齐上一轮确认的未接项（分解/仓库/删任务/鉴定/设置）

- **ce type14 e=14 分解装备**（av.d(884)，bi.java:17675）：
  - 费用 = `items.decomposeCostOf(def)`（等级×10 铜），与客户端 `bu.B` 同源；
  - 删除装备 → `items.decomposeYieldOf`：内容可配 `decomposeTo`，
    默认按攻/防给 44001/44002 附魔卷轴（1~3 张）。
- **ce type14 e=16 鉴定物品**（窗口 170，bi.java:14525）：
  - `bu.A bit 0x10` = 未鉴定（`bu.r()`）；e=16 清 bit，已鉴定返回 `already`。
- **ce type39 e=1/e=2 仓库1/2/3 存取**（bi.java:17434/17624）：
  - e=1 放入：f=仓库下标(0/1/2)、i=背包槽、j=数量；
  - e=2 取出：f=仓库下标、i=仓库槽、j=数量；
  - 未开通返回 `warehouse_not_open`；容器 `warehouse/warehouse2/warehouse3`。
- **ce type13 e=2 删除任务**（av.d(31)，bi.java:17810）：
  - `quests.remove`：只允许删 `state=active`，完成/已领返回 `cannot_delete`。
- **ce type12 e=30/32/113 设置同步**（bi.java:5900/14894/14896）：
  - 按原 e 落 `player.settings[e]=value`（bB/bC/商店参数）。
- `commands.js` 补 type13 字段布局（l,m,e）。
- 测试：`item-gaps.test.js` 6 条；全量 **785 条（784 通过 + 1 PG 跳过，0 失败）**。

## 六十三、继续补：宝石镶嵌 / 商店卖出槽位 / 活动地图进入

- **ce type20 e=0 宝石镶嵌**（窗口 136 选宝石，bi.java:14505）：
  - `ce.a(byte 0, 装备槽, 宝石槽, 宝石D, 宝石F, pid)`；
  - `items.socketGem`：自动放第一个空孔并扣 1 颗宝石。
- **ce type15 e=2 商店卖出**（bi.java:15599 等）：
  - `f.j` 是**背包槽位（20 起）**，旧实现直接用 `player.bag[f.j]` 越界 → 卖不出去；
  - 改为 `f.j>=20 ? f.j-20 : f.j`，农场商店卖出同样修复。
- **ce type12 活动地图进入**（cq 窗口 n2==17，bi.java:16704）：
  - `ce.b(ah.f, ah.g, pid, ah.e)` = o=12，e=gx、i=gy、m=地图 id；
  - 服务端在属性点/设置分支之后，若 `m` 是真实地图则 `deps.enterMap(pid,m,e,i)`。
- 测试：`item-gaps.test.js` 增至 9 条；全量 **788 条（787 通过 + 1 PG 跳过，0 失败）**。

## 六十四、融合天赋金币结算（ce type12 e=15）

- 客户端融合天赋确认时（bi.java:16970-17000）：
  `n14 = 剩余融合点`，`ce.b((byte)15, (byte)0, pid, -(n14 * av.r[1]))`；
  `av.r={15,2}` → `av.c({15,2})` = 「2黄金」，即每剩余点扣 2 金。
- 服务端 `applyGoldDelta`：只接受负增量（扣款），`spendGold` 校验余额；
  余额不足返回 `insufficient_gold`，不部分扣款。
- 测试：`item-gaps.test.js` 增至 10 条；全量 **789 条（788 通过 + 1 PG 跳过，0 失败）**。

## 六十五、仇人关系 / 国家公告·入境费·解散

- **xrelationadd enemy <pid>**（t4 358）：之前返回 `unsupported_relation`；
  现在写 `player.enemies`，`xrelationdel` 先删好友、再删仇人（`removeRelation`）。
- **xcountrymodify msg <文本>**（t4 367）：`nation.message`，国王/官员可改。
- **xcountrymodify enterfee <N>**（t4 366）：`nation.enterFee`，0..1000000。
- **xcountrydismiss**（t4 369）：仅国王可解散；清除所有成员 `nationId` 并删除国家。
- `syncNation` 给老国家补 `enterFee/message` 默认值。
- 测试：`relations.test.js` 2 条、`nation-admin.test.js` 2 条；
  全量 **793 条（792 通过 + 1 PG 跳过，0 失败）**。

## 六十六、任务目标坐标 / 战斗 p 队列移动指令

- **missionRow 目标字段**（az.java:246-255，ch.java:221-224）：
  - V=目标地图、W=目标名、X=NPC 名、Y/Z=格坐标；第二组 aa/ab/ac/ad/ae。
  - 服务端 `questWireRow` 新增 `questTargetOf`：
    显式 `targetMap/X/Y` 优先；否则按 `targetDefIds` 找怪物组出现的地图与 mob 坐标
    （例：1001 目标 5001/5002 → 地图 1、mob(8,2)、目标名「荒野狼」）。
- **r=30/36 p 队列 type1/2/33**：
  - 客户端战斗 AI 会把移动/朝向指令（type1/2/33）夹在 `ce.a` 里一起发；
  - 服务端 `primaryOrderFor` 只认 51/53/54/55/56/58，现在先过滤其它类型，
    避免第一条 type1 把真正的攻击 51 盖掉。
- 测试：`mission-progress` 目标坐标 + questTargetOf、`orders` 过滤用例；
  全量 **796 条（795 通过 + 1 PG 跳过，0 失败）**。

## 六十七、r=42 仓库行补 id/name/slot

- 玩家存入的行是 `{defId,count,slot}`，而 `buItem` 只认 `id/name/count`；
  `handleWarehouse` 直接透传会导致 r=42 仓库窗口 id=0、名字空。
- 修复：`handleWarehouse` 统一补 `id=defId`、`name/desc`（目录）、`slot`（默认 50+i）、`count`。
- 测试：`item-gaps.test.js` 新增 1 条（r=42 行 id=43001、名字来自目录）；
  全量 **797 条（796 通过 + 1 PG 跳过，0 失败）**。

## 六十八、r=83 mode=1 国家总览（不再空白）

- 客户端 `ai.a(byte[],bf) @ ai.java:4924`：读 `bf.a=i32`，**只有 a>0** 才继续读
  皇帝/国力/等级/人口/公告/战争/税率/进入费用/将军/声望/国库/木材/石材/铁矿/
  击打/战败/创建者；旧实现回 `i32(0)` → 整个总览空白。
- 新增 `nationOverviewResponse`，按 `ck.q`（ck.java:555）标签顺序下发：
  - a=numId、b=国名、k[0]=公告、E=皇帝、F..J=将军、K=创建者；
  - e=进入费用、c=国家等级、d=人口、l=税率%、t=声望、u=国库金、
    x/y/z=木/石/铁、A/B=击打/战败、o=战争状态、q=国家战场。
- `handleNationText` mode=1 用真实国家数据；无国家仍回 a=0（8 字节）。
- 测试：`nation-overview.test.js` 2 条；旧 `nation-building` 总览断言改为 a>0；
  全量 **799 条（798 通过 + 1 PG 跳过，0 失败）**。

## 六十九、r=83 mode=3 国家文本补公告/税率/入境费

- 客户端 `ai.a(byte[],bf) @ ai.java:4985` mode=3 固定读 5 个 UTF；
  旧实现只填 3 行（国名/首领/成员），后两行恒为空串。
- 现在第 4/5 行下发：
  - `公告：<nation.message 或 无>`
  - `税率：<taxRate*100>%  入境费：<enterFee>`
- 另核对 `r=83 mode=2`（L/M 11 字段）、`r=84`（bf 行 + B/C/z/A）、
  `r=105`（t/cs 三模式）、`r=107`（bm 长短行）与服务端编码逐字段一致，未发现错位。
- 测试：`nation-overview.test.js` 增至 3 条；全量 **800 条（799 通过 + 1 PG 跳过，0 失败）**。

## 七十、r=84 国库字段 B/C（此前误发成员数）

- 客户端 `ai.a(byte[],Vector,int[]) @ ai.java:5002` 把尾字段写进 `ai.B/C/z/A`；
  `bi.java:18088-18091` 宣战输入框显示：
  `Treasury has gold: B (最低储备 z)` / `With silver: C (最低储备 A)`。
- 旧 `handleNationInfo` 发 `B: rows.length` → 窗口显示「国库金币 = 成员数」。
- 修复：`B = nation.treasury`、`C = nation.silver`，`z/A = 0`（最低储备）。
- `r=107` 成就/称号行已按 `bm` 解析器逐字段核对：
  a/b/c/d/e/f/g/h/i/m/j/k/l/n 与 `achievements.listRows/titleRows` 一致，未发现错位。
- 测试：`nation-overview.test.js` 增至 4 条；全量 **801 条（800 通过 + 1 PG 跳过，0 失败）**。

## 七十一、r=83 mode1 国力/等级/税率字段错位

- 客户端 `bi.java:6646-6694` 的 stringArray 与 `ck.q`（ck.java:555）对应：
  - q[1]=国力 ← `bf2.c`
  - q[2]=国家等级 ← `bf2.D`
  - q[3]=人口 ← `bf2.d`
  - q[10]=税率 ← `bf2.C%`
  - q[17..25]=声望/国库/资源/战绩 ← t..B
- 旧 `nationOverviewResponse` 把 `c` 写国家等级、`D=0`、`C=0`，导致：
  - 国力显示成 1；
  - 国家等级显示 0；
  - 税率显示 0%。
- 修复：
  - `c = social.nationPower(n)`（国库 + 成员×100，social.js:948）；
  - `D = nation.level`；
  - `C = taxRate*100`；
  - `l` 不再承载税率（客户端 mode1 不显示 l）。
- `r=105 status=3`：`k/l` 在 cs.java 中无读取点，保留空串不构成可见缺口；
- `r=107`：分页 `page`/成就领取过滤与 `bm` 行字段核对一致。
- 测试：`nation-overview.test.js` 断言 C=10/D=1/c=国库+100；全量 **801 条（800 通过 + 1 PG 跳过，0 失败）**。

## 七十二、r=83 mode1 战争状态/敌对国名

- 客户端 `bf.e()`（bf.java:176）：
  - `l>0`（d()）才显示战争状态；
  - `m==0`（b()）→ 宣战中；`n==1`（c()）→ 应战中；否则战争中。
- 客户端 `bi.java:6668-6670`：
  - `[7] 敌对 = bf.o`
  - `[8] 国战时间 = bf.a()`（e/f/g 金额）
  - `[9] 国家战场 = bf.q`
- 旧 `nationOverviewResponse`：`l=0`、`o='无战争'` → 永远显示 No war，敌对国名为空。
- 修复：`handleNationText` 从 `nation.war.warId` 查 `social.warInfo`：
  - `l=1`、`o=对手国名`；
  - 攻方 `m=0,n=0`；守方 `m=1,n=1`。
- 测试：`nation-overview.test.js` 新增战争状态用例（宣战后 A 攻/B 守字段）；
  全量 **802 条（801 通过 + 1 PG 跳过，0 失败）**。

## 七十三、r=84 是「国家列表」（12-15 修正，原「申请列表」结论作废）

- `ai.a(int page,int type,int blg,String name)`（ai.java:2112）拼
  `r=84&pid=&cid=&page=&type=&blg=`；窗口 93 标题 `av.d(82)` = **国家列表**。
- 行是 `bf`（ai.java:5002）：`a`=国家数字 id（与 `ai.g.bG` 比较高亮）、
  `b`=国名、`i`=第二列数值（国力/建筑等级/战功）；菜单 `av.aa @ av.java:1636`
  含「进入国家 / 申请加入 / 成员列表 / 宣战」——都是对国家行操作。
- 申请加入列表不在这里：申请人是 **r=85 成员列表里 `bI=7` 的行**
  （客户端「批准申请」bi.java:17896-17905 把 bI 7→1），详见 §136。
- 旧实现把 type=1/2 当成员/申请列表，已修正。

## 七十四、r=105 status=3 建筑详情产物字段

- 客户端 `bn.a(cs,byte)`（bn.java:222-227）：
  - `stringArray[1] = this.a.i > 0 ? this.a.k : "No props"`
  - `stringArray[3] = this.a.j > 0 ? this.a.l : "No props"`
- 解析器 `ai.p case 3`（ai.java:3838-3856）读 `i(int) k(UTF) j(int) l(UTF)`。
- 旧 `farm.detailRow` 固定 `i=0/j=0/k=''/l=''` → 详情窗口两行永远显示 **No props**，
  即使该建筑已经在生产。
- 修复：`i/k` 取当前产物（`b.product`，缺省用建筑类型产物），
  `j/l` 保持 0/''（客户端唯一构造的第二产物为空）。
- 测试：`farm-minigame.test.js` 新增「r=105 status=3 详情 i/k 是当前产物」；
  全量 **804 条（803 通过 + 1 PG 跳过，0 失败）**。

## 七十五、xrelationadd friendID（客户端真实命令）识别

- 客户端唯一构造：`bi.java:2930`
  `bi.e("xrelationadd friendID " + pid)`（「加好友（ID）」窗口）。
- 旧 `xcommands` 只认 `friend` / `enemy`，`friendID` 落到
  `unsupported_relation` → 客户端加好友**必然失败**。
- 修复：kind 去掉末尾 `ID` 再比较（`friendID → friend`、`enemyID → enemy`），
  手工命令 `friend` / `enemy` 仍可用。
- 说明：反编译里没有 `xrelationdel` / 仇人添加的第二处构造，
  这两个入口目前只有手工命令/接口，不存在未接的客户端请求。
- 测试：`relations.test.js` 增至 3 条；全量 **805 条（804 通过 + 1 PG 跳过，0 失败）**。

## 七十六、r=45 行 bz[] 技能数组（cp(191) 技能页）

- 解析器 `ai.a(DataInputStream,Vector)`（ai.java:2281-2343）在 `ak` + 丢弃 i32 后读：
  - `u8 nSkills` + n×`bz`（ai.q @ ai.java:3541）
  - `u8 nAq` + n×`i32`（buff 槽）
- 客户端窗口 190（我的佣兵）与 bg 窗口（r=45 type=2/3/4）的「查看」
  → `new cp(191, bv)`（bi.java:11348 / 9515）；
  `cp.a(boolean) @ cp.java:843-862` 读取 `f.bQ`：
  - `c==2` → 被动/治疗技能：名称 + 等级 + 「级」
  - `c==3` → 主动技能：名称 + 等级 + 「级」
  - 否则显示 `Unskilled`
- 旧 `bvEntity` 固定 `u8(0)` → 窗口 191 两个技能位**永远显示 Unskilled**。
- 修复：
  - `bvEntity` 下发 `e.skills`（bz 行，最多 6 条），`aq` 仍发 0；
  - `mercenary.listHired / listRecycle` 行带 `skills`；
  - `mercRowOf`（市场/系统）用 `skills.learnedOf` 生成技能行；
  - `xrentplayer <sid> <sk1> <lv1> <sk2> <lv2>…` 的 **等级参数不再丢弃**，
    存进 `skillLevels`，战斗单位与 cp 技能页按该等级显示。
- `aq[]` 是战斗 HUD 的 buff 槽，窗口 191 不读取；`i..r` 等属性字段依赖
  装备容器 `bN`/基值 `D`，r=45 行没有该容器，客户端可算出的部分为 0，
  没有证据要求这行承载特定属性值，故保持 0。
- 测试：`r45-mercenary.test.js` 增至 6 条（技能行/等级持久化）；
  全量 **807 条（806 通过 + 1 PG 跳过，0 失败）**。

## 七十七、r=26 战争状态 m/n/o + bit9 实体国家字段

### r=26 战争窗口字段（p 行，ad.java:96-140 修正）
- ★ r=26 窗口是 `ad`（`bi.java:7000 case 26 → new ad()`），字段语义必须以
  `ad.java:96-140` 为准（此前误用了 `bi.b(ae)` 另一个 p 列表窗口）：
  - `d` = 争夺时间；`e` = 报名截止；
  - `h` = 在线战斗（战场名）；`f-g` = 国家等级限制；
  - `a(false)` = 备战费用：`j/k/l` 三币 + `m/n/o` = 木材/铁矿/石材；
  - `i` = 当前占领（`strongholdOwnerOf` 的国名）；
  - `q/p` = 可宣战国家数（`ad.java:129` `p2.q + "/" + p2.p`）。
- 旧实现把 `i/e` 当进攻方/防守方、`m/n/o` 当国家 id，会把国家 id 显示成木材/铁矿/石材。
- 修正：
  - `m/n/o = 0`（备战资源未实现）；
  - `e = 报名截止时间文本`；
  - `i = strongholdOwnerOf(目标国) 的国名`，结算占领后跟着易主；
  - `q = 除自己与已交战对手外的国家数`，`p = 其它国家总数`。
- 说明：`o==m/o==n` 的「进攻方/防守方胜利」显示属于 **r=25** 的 p 列表窗口
  （`bi.java:1032-1034`），r=25 由 `warListRows` 下发，语义保持 `m/n=双方 id、o=胜方 id`。
- 测试：`world-war.test.js` 改为断言报名截止/当前占领/可宣战数/据点易主。

### bit9 实体（bx.a(dis,2) @ bx.java:881-884）
- 读取：`bk, bl(名), bm(称号), bw(等级), bG(国家数字 id), bH(国家名), bI(官阶), bo`。
- 旧实现发 `p.bG/p.bH/p.bI`，但玩家对象上从未写入这三个字段 →
  其他玩家/自己的国家名与官阶恒为 0/空。
- 修复：`nationWireOf(player)`：
  - `bG = social.nationNumId(nation)`；
  - `bH = nation.name`；
  - `bI = social.nationRankCode(player)`（4 国王 / 3 官员 / 1 国民）。
- 称号 `bm` 原本已取 `p.title`（`xsettitle` 写入），无需改。
- 测试：`nation-overview.test.js` 新增 bit9 用例（bG/bH/bI/bm 逐字段）。
- 全量 **809 条（808 通过 + 1 PG 跳过，0 失败）**。

## 七十八、r=41 角色详情 + r=85 成员行

### r=41 `handleProfile`（ai.p @ ai.java:5651）
- 客户端 `bi.a(bv) @ bi.java:16296-16316` 展示：
  - `bm` → 称号（av.d(952)）
  - `a(93)=bH` → 所属国家（av.d(411)）
  - `a(94)=bI` → 官阶（av.d(386)）
  - `a(97)=aH` → 配偶（av.d(413)）
- 旧实现 `title/bG/bH/bI/aH` 全取地图 profile 的 `ov.*`，而玩家对象上没有这些字段
  → 点开玩家资料时称号/国家/官阶/配偶全空。
- 修复：
  - `bm = player.title`（`xsettitle` 写入）；
  - `bG/bH/bI = nationWireOf(player)`（数字 id / 国名 / 官阶）；
  - `aH = wedding.marriageOf(pid).spouseName`；
  - 真实角色优先用玩家字段，地图 profile 只作 NPC 兜底。

### r=85 成员行（ai.A @ ai.java:5040）
- `bI` = 官阶：客户端第三列 `av.b(bI)`（bi.java:7646），权限比较要求 4/3；
- `bM` bit0 = 在线：`bx.B() @ bx.java:890`，`bi.java:7621` 据此显示「在线/不在线」。
- 旧实现 `bI=0,bM=0` → 所有成员都显示「不在线」，官阶错。
- 修复：
  - `bI = social.nationRankCode(p) || 1`；
  - `bM = sessions.isOnline(p.id) ? 1 : 0`（SessionStore 新增 `isOnline`，与 others 同一 90s TTL）。
- 测试：`nation-overview.test.js` 增至 9 条；全量 **811 条（810 通过 + 1 PG 跳过，0 失败）**。

## 七十九、r=27 type=3 据点信息核对

- 客户端 `ai.r @ ai.java:3961` mode=3 每行固定 3 个 UTF；
- `bi.java:6983-6994` 表头 = 据点（av.d(923)）/ 国家名（382）/ 坐标（922）；
- 服务端 `handleBattleReport type=3` 下发 `[据点名, 占领国名, "x,y"]`：
  - 占领国来自 `social.strongholdOwnerOf(n.id)`（默认自己，国战胜利后易主）；
  - 坐标取地图 entry/24。
- 逐字段一致，未发现错位。

## 八十、r=25 语义核对 + r=27 type=1 国力口径

### r=25（窗口 132，`bi.b(Vector) @ bi.java:6727-6778`）
- 列表列 = 时间 `p.d` / 进攻方 `p.i` / 防守方 `p.e`；
- 详情窗口（`bi.b(ae) @ bi.java:995-1040`）：
  - 国战时间 `p.d`、国家战场 `p.h`、进攻方 `p.i`、防守方 `p.e`；
  - 备战费用 `p.a(true)` → 只显示 `j/k/l`（`a(true)` 不追加 m/n/o 资源）；
  - 结果 `p.o == p.m` / `p.o == p.n` / `p.r`。
- 服务端 `warListRows`：`m/n`=双方数字 id、`o`=胜方 id/-1、`bl`→`p.r=1`（未结算），
  `j`=储备金；逐字段一致，未发现错位。
- 注意：同一个 `p.a(false)` 在 r=26 的 `ad` 窗口会把 `m/n/o` 显示成木材/铁矿/石材，
  因此 r=25 用 `a(true)`、r=26 用资源值，两窗口语义分开处理。

### r=27 type=1（`ai.r @ ai.java:3961`，窗口 129）
- 行 = `a(i32) b(UTF 国家名) c(i16 军力) i(i16 国力)`；
- 客户端列 = 国家名 / 国力 `bf.i` / 军力 `bf.c`（`bi.java:6947-6954`），无单位换算；
- 旧实现 `i = 国库`，与 r=83 mode1 的国力（`国库 + 成员×100`）和战争结算 `warPower` 不一致；
- 修复：`social.warRows` 增加 `power: nationPower(n)`，`handleBattleReport` 的 `i` 用它；
  `c` 仍是战争储备（军力），两列按 i16 上限 32767 截断。
- 测试：`war-report.test.js` 断言攻方 300 / 守方 100（国库 200/0 + 成员 1×100）。
- 全量 **811 条（810 通过 + 1 PG 跳过，0 失败）**。

## 八十一、r=105 status=2 升级需求字段 + bit25 农场段核对

### r=105 status=2（升级对话框的数据源）
- 客户端 105 分发 `bi.java:7487 case 2` → `bi.a((byte)2,null,vector)`：
  - 把**列表行**逐个 `cs.h()`（`cs.java:210` = `[a,c,b,p]`）写入 `ck` 静态表；
  - `ck.b = vector` 保留完整 cs 行。
- 升级确认窗 152/155（`bi.java:11885-11940`）从 `ck.a(n)` 取出这条 cs，
  显示 `cs.b()` / `cs.c()`：
  - `cs.b()` = `(t黄金, u农场点) + 升级时间 z + 需求等级 B`；
  - `cs.c()` = `(wXv[,yXx]) + 升级时间 A + 需求等级 B`。
- 因此升级需求字段来自 **status=2 列表**，不是 status=3 详情。
- 服务端 `farm.listRows` 逐项核对：
  - `t=0`（本实现不收金币）、`u=等级×100`、与 `farm.upgrade(mode=1)` 的 `level*100` 一致；
  - `v=等级`、`w=矿洞水晶`、与 `farm.upgrade(mode=2)` 的 `level` 个 `FARM_UPGRADE_ITEM(20006)` 一致；
  - `x=0/y=''`、`B=1`（无等级门槛）、`z=A=0`（升级即时完成）。
- `status=3` 解析器 `ai.p case 3 @ ai.java:3838-3856` **不读** t/u/v/w/x/y/B/z/A，
  详情窗 `bn` 只用 i/k/j/l/h/f/g/b/c，所以详情不需要这组字段。
- 测试：`farm-minigame.test.js` 新增 status=2 字节级用例，并与 `farm.upgrade` 的
  `insufficient_points need=100` / `insufficient_item need=1` 对齐。

### r=13 bit25 农场段（`ai.g @ ai.java:3046-3062`）
- 头：`u8 n(>0) / i32 owner / UTF 名 / i16 点 / u8 aY / u8 aZ / u8 ba / u8 count`；
- 每条固定 6 字节：`by2(类型) by3 by4 n2(x) by5(y) by6(状态)`，
  slot 由循环下标自动写入（不能多发）。
- `farm.segment` 与之一致；`D.a(n2,by5)` 用 SLOT_POS 的 (x,y) 挂到农场场景 ap。
- 未发现错位。

- 全量 **812 条（811 通过 + 1 PG 跳过，0 失败）**。

## 八十二、r=13 bit16/bit23/bit26 段核对 + 战绩字段结论

### bit16 stats（`ai.i @ ai.java:3202`）
- 格式：`u8 n` + 每条 `i16 id + u8 bC + u8 成员数 + 成员×(i16 defId + u8 flag)`；
- `monsterGroupsSegment` 逐字节一致；
- `bC>0` 时 `ai.N()`（ai.java:5526）为真，通关后触发 33 号后续战斗（bi.java:11046）；
  当前内容所有组 `bC=0`，因此不会触发二次战斗，编码原样传递 `bC` 即可。
- 回归：`map-segments-extra.test.js` 复刻 ai.i 解析并断言 `bC/成员`。

### bit23 timer（`ai.n case 0x800000`）
- 首字段 `i32 bJ`；`<=0` 直接跳过，后续 `v/w/x/y/bK/bL + 2×UTF` 不读；
- 服务端 `i32(0)` 是安全空段；`ai.bJ` 在客户端只写不读（全工程无读取点），无可见缺口。

### bit26 time（`ai.n case 0x4000000`）
- 首字段 `i32 aU`；`<=0` 跳过。
- `aU` 唯一读取点：`bi.java:13658 "Into the home"`（`aU < 0` → 「You have not Home!」）；
  `homeOf()` 会自动创建家园，所以 `aU=0`（>=0）与「人人有家园」一致；
  后续 `v/w/x/y/bK/bL` 同样只写不读。
- 服务端 `i32(0)` 安全。

### r=41 c(95)/c(98)/c(99) 结论
- `c(95)` 国家贡献度、`c(98)` 胜利次数、`c(99)` 杀敌次数目前恒 0；
- 服务端没有玩家级贡献/战绩统计表；这三个字段只用于资料页展示，不参与客户端逻辑；
- **明确决定：保持 0**，不引入无证据的统计口径（PvE/PvP/佣兵/国战怎么计数需要产品定义）。
  若以后要做，应作为新功能增加 `player.stats = { kills, wins, nationContrib }` 并在战斗结算/捐献处累加。
- 回归：`map-segments-extra.test.js` 断言三个字段为 0，锁住当前决策。

- 全量 **815 条（814 通过 + 1 PG 跳过，0 失败）**。

## 八十三、r=13 bit20 资源表 + bit21 公告段

### bit20 res（`ai.j @ ai.java:3227`）
- 首字节是 **short 个数**（每组 3 个 short：id/mask1/mask2），u8 最多 255；
- 每组按 j=0..23 读 payload：j=0 用 `i16 长度`，其余用 `u8 长度`；
- `resourceSegment` 逐字段一致；新增截断：最多 85 组（85×3=255），
  防止资源过多时首字节溢出导致后续组错位。
- 测试：`map-segments-extra.test.js` 断言 100 组时首字节 = 255。

### bit21 notice（`ai.v @ ai.java:5387-5409`）
- 格式：`u8 条数 + n×UTF + u8 hasRecord`；
- ★ 第二个 u8 是**无条件读取**的：旧实现 `u8(0)` 只有 1 字节 →
  `ai.n` 抛 EOF → 返回 6 → 客户端退回登录。
- 修复：新增 `noticeSegment(lines)`，至少下发 `[0,0]`；
  地图有 `noticeText` 时作为一条公告下发（客户端用 `"\n\n"` 拼接成 `bi.k`）。
- 测试：复刻 ai.v 解析，空公告与 `noticeText='全服公告'` 两种情况都恰好消费完。
- 说明：bit22(0x400000) 在响应解析器里没有 case，`u8(0)` 只会成为尾部冗余字节，不影响解析。
- 全量 **817 条（816 通过 + 1 PG 跳过，0 失败）**。

## 八十四、r=13 bit17 entities + bit19 fra

### bit17 entities（`ai.h @ ai.java:3140` + `ai.a(dis,false) @ 3511`）
- 每条 bv：`i16 id + UTF 名 + i32 bz + i32 bA + u8 look/bt/bv/bw + u8 ax
  + i32 hp + i16 mp/i + u8 j + 15×i16 + 4×(i16+u8+u8) + u8 ay/az + i16 C`；
- 之后 `u8 n` 外观表（本服务端发 0 条 → `ai.a` 直接返回空）；
- `monsterDefsSegment` 逐字段一致，未发现错位；
- 测试：`map-segments-extra.test.js` 复刻 ai.h，断言字段与字节完全消费。

### bit19 fra（`ai.k @ ai.java:3268`）
- 首字节是 **short 个数**（每组 `i16 id + i16 mask`），u8 上限 255；
  超过 127 组会溢出组数 → 帧数据/第二段整体错位；
- 第二段每条：`i16 id + u8 vLen + v + i16 uLen + u`；
  ★ 客户端 `vLen<=0` 时 `continue`，**不会读 uLen/u**；
- 旧 `propSegment` 两个边界都没防：
  - `props.length` 直接 `*2 & 0xff`；
  - `v` 为空的 spriteArt 仍写 u 段 → 客户端把 uLen 当下一条 id。
- 修复：
  - `props` 截断到 127；spriteArt 截断到 255；
  - 过滤 `v` 为空的 spriteArt（客户端无法表示）。
- 说明：当前 `world.propArt` 的 v 都是 `apFrameTable(png)`（6 字节），正常路径不触发；
  边界加固防止内容包/后续改动踩坑。
- 测试：200 prop → 首字节 254；空 v 条目被过滤且整段恰好消费完。
- 全量 **819 条（818 通过 + 1 PG 跳过，0 失败）**。

## 八十五、r=13 bit24 flag + r=76/108 商店行

### bit24 flag（`ai.n case 0x1000000`）
- 解析器只置 `bl = true`，**不读任何字节**；
- `mapSegmentPayload('flag')` 返回空 Buffer，字节数 0，一致；
- `'monster'` 分支不在 `MAP_SEGMENTS` 里，`mapSegmentPayload` 只会被已登记的 bit 调用，
  属于不可达的 legacy default，不影响解析。

### r=76/108 商店行（`ai.d @ ai.java:4027`）
- 头：`u8 r + i32 M(错误状态) + u8 u + u8 n2(count)`；
- 每行：`bu + i16 aj/am/ap（材料 id）+ UTF ak/an/aq + u8 al/ao/ar + i32 as/at/au（三币价格）`；
- `ai.d` 的返回值是 **n2（行数）**，分发器 `case 76/108` 用它判断「无商品」，
  `M` 只用于 `<0` 错误；
- 旧编码 `count = min(len,127)`，但循环仍遍历**全部** rows：
  count 与实际 payload 行数不一致（多余行虽被客户端忽略，但协议自相矛盾）；
- 修复：`items.slice(0,127)` 后同时用于 count 与循环；
- 测试：200 行 → 与截断到 127 行的输出完全一致，count 字节 = 127；
  `M>0` 且 count=1 的用例锁定「有商品才开窗」。
- 全量 **822 条（821 通过 + 1 PG 跳过，0 失败）**。

## 八十六、r=45/47/46/25 列表条数边界

- 客户端条数字段：
  - r=45 `ai.e`、r=46 type1 `ai.d`、r=47 `ai.j`：`readByte()`（>127 变负数 → 一行不读）；
  - r=25 `ai.q`：`readShort()`（i16 上限 32767）。
- 旧编码普遍 `count = min(len,127/32767)` 但循环仍遍历全部 rows：
  count 与 payload 不一致（多余行被客户端忽略，但协议自相矛盾、浪费带宽）。
- 修复（统一「先截断、再写 count、再循环」）：
  - `bvListResponse`（r=45，127）；
  - `mailListResponse`（r=47，127）；
  - `simplePlayerListResponse`（r=46 type1，127）；
  - `warListResponse`（r=25，32767）。
- 测试：`list-count-bounds.test.js` 4 条：
  - 200 行 r45/r47/r46 输出 === 截断到 127 行的输出，count 字节 = 127；
  - r25 300 行不截断，count = 300。
- r=107 成就分页此前已核对：`listRows` 先按 `page*PAGE` 切片再返回，
  `taskListResponse` 的 i16 条数与实际行数同源，无边界错位。
- 全量 **826 条（825 通过 + 1 PG 跳过，0 失败）**。

## 八十七、其余动态列表的 count/payload 一致性

- 同一类问题（`count = min(len,127/255/32767)` 但循环全量）在剩余构造器里统一修复：
  - `inventorySegment`、`warehouseResponse`、`shopListResponse`、`skillDetailResponse`、
    `itemDetailResponse`、`auctionListResponse`、`gemListResponse`、`mapUpdateResponse`、
    `rankPairListResponse`、`zoneLoginResponse`、`skillInfoResponse`、`mapSwitchResponse`、
    `cfListResponse`、`beListResponse`、`battleStartResponse`、`shopFarmResponse`、
    `mercenaryDetailResponse`、`homeWarehouseResponse`；
  - `baSegment` 的 objects（i16）与每个物件的 actions/options/extra（u8）也按上限截断；
  - `monsterGroupsSegment` 的 groups/members、`monsterDefsSegment` 的 defs 按 255 截断。
- 统一规则：**先截断参数列表，再写 count，再循环**。
- 测试：`list-count-bounds.test.js` 扩展为 6 条：
  - 13 个构造器 200 行输出 === 127 行输出且 count=127；
  - 怪物组/定义 300 → 255、ba 嵌套动作 300 → 255。
- 全量 **828 条（827 通过 + 1 PG 跳过，0 失败）**。

## 八十八、r=79 技能详情字段语义修正 + r=93 核对

### r=79（`ai.c(byte[],Vector,StringBuffer) @ ai.java:2824`，窗口 cm）
- 解析：`bz + u8 w(丢弃) + i32 x/y/z`；`cm.a(bz) @ cm.java:380-450` 显示：
  - `b` = 当前技能等级（0 → 未学习，`av.d(1169)`）；
  - `g` > 0 → `av.d(av.A[g])` 职业限制；
  - `h` = 需求角色等级（"Character level required"）；
  - `o/x/y/z` = 费用(技能点/金币/银币/铜币)（`bz.a(bx)` + `av.d(244-247)`）；
  - `q/r/s`、`t/u/v` = 两条效果（`av.d(279)`）。
- 旧映射把 `attackType→b`、`powerValue1→g`、`power2→h`、`useMP→o`：
  - 等级/费用/需求等级全错；
  - `g` 可能超出 `av.A` 长度 → 技能窗 ArrayIndexOutOfBounds。
- 修复：
  - `b = owned.level（未学 0）`；
  - `g = 0`（无职业限制）；
  - `h = reqLevel`；
  - `o = upgradeCost ?? cost ?? 1`，`x/y/z = 0`（本实现不收金银铜）；
  - `q/r = power1/powerValue1`、`t/u = power2/powerValue2`、`s/v = -1`。
- 测试：`skill-detail.test.js` 2 条（已学 b=level、未学 b=0；费用/需求等级/效果逐字段）。

### r=93（`ai.a(Vector,byte[]) @ ai.java:6377`）
- 每行：`bu + i32 ae + UTF(丢弃) + u8 aa + i32 ab/ac/ad`；
- 服务端映射：`ae = 挂单 id（r94 的 mid）`、`aa = 数量`、`ab = 价格(金)`、`ac/ad = 0`；
- 解析器逐字段一致，未发现错位；`aa` 是 readByte，当前寄售数量在 u8 范围内。
- 全量 **830 条（829 通过 + 1 PG 跳过，0 失败）**。

## 八十九、r=49 家园仓库 uid backfill + r=93 实单验证

### r=49（`ai.n(byte[],Vector) @ ai.java:3006`）
- 头：`u8 49 + i16 条数 + i32 n3(客户端读后丢弃) + i32 aT(仓库容量)`；
- 每条：`i32 uidNum(bu.af) + bu`；客户端 `xhomestore_get <bu.af>` 用它取回（bi.java:15485）；
- `ai.aT` 用于「仓库已满」判断（bi.java:15461）。
- 错位：老存档/手工数据的仓库行没有 `uidNum` → r=49 全发 `0`，
  取回永远只能取第一条。
- 修复：`warehouseRows` 按 `home.warehouseSeq` backfill 成唯一正整数并回写 seq。
- 测试：`xcommands-remaining.test.js` 新增用例（两条无 uid 行 → 1/2，
  `takeFromWarehouse(2)` 取回第二条）。

### r=93 实单验证（`ai.a(Vector,byte[]) @ ai.java:6377`）
- 通过 `/api/auction/sell` 上架 `金创药 x2 价格 500`（listing id=5），
  `r=93&type=1` 返回 `head 93 status 1 count 1 len 114`；
- 行尾字节：`00000005 0000 02 000001F4 00000000 00000000`，
  即 `ae=5（挂单 id）aa=2（数量）ab=500（价格）ac/ad=0`，与解析器逐字段一致，
  且正好消费到包尾。
- 全量 **831 条（830 通过 + 1 PG 跳过，0 失败）**。

## 九十、r=105 status=1 生产总览 + r=52/55 排行行

### r=105 status=1（`ai.p case 1 @ ai.java:3798`）
- 头：`u8 105 + i16 1 + u8 n`；每条 `a(slot) c(kind) g(state) i32 seconds`；
- 尾部：`UTF farmName + u8 b + i32 totalSeconds`；
- 客户端 `t.c()`：`b==0 → av.d(396)`，否则 `b + 级`；每栋 `cs.a()`：
  `g=0` 空闲、`g=1 & now<e` 倒计时、`g=1 & 已到` 可收获。
- 服务端 `timerRows` 逐字段一致；**生产中的槽 g=1/seconds>0，其它 g=0**，尾部 b=0。
- HTTP 实测（生产 slot0）：
```
[(0,kind1,g=1,sec=30),(1,2,0,0),(2,3,0,0),(3,4,0,0)]
tail label=国建618y的综合农场 b=0 totalSeconds=0  consumed 64/64
```
- 测试：`farm-minigame.test.js` 新增 status=1 字节级用例。

### r=52 / r=55 排行行
- r=52 `ai.l @ ai.java:2951`：`[52][i16 status][i32 n] + n×(i32 a + UTF b)`；
- r=55 `ai.C @ ai.java:5561`：`[55][i16 status][i16 n] + n×(i32 bk + UTF bl + i32 bz)`；
- 服务端 `rankListResponse` / `rankRowsResponse` 与之一致；
  名称用 UTF（u16 长度），数值 i32/i16 由数据范围约束，未发现错位。
- 测试：`list-count-bounds.test.js` 新增 200 行 r=52/r=55 逐行解析并消费完。
- 全量 **833 条（832 通过 + 1 PG 跳过，0 失败）**。

## 九十一、r=87 属性列表 + r=88/89 文本消息

### r=87（`ai.D(byte[],Vector) @ ai.java:5587`）
- 结构：`[87][i16 n] + n×(i32 value + UTF name)`；
- **语义是充值档位**（不是属性面板）：唯一调用点是「充值」菜单
  Gold/Silver recharge（bi.java:13306-13309 → u(type,0) → ai.c →
  `r=87&pid=&rmb=&type=`）；`value == -100` 是纯文本行（bi.java:10142），
  其它 value 会被 `G(value)` 拿去打开设备上的 wappay 网关（bi.java:14883）。
- 服务端实现见 §133（`server/src/recharge.js`）。旧实现回角色属性，
  会把攻击/防御数值当商品 id 打开支付页，已修正。

### r=88 / r=89（`ai.b/ai.c(byte[],StringBuffer) @ ai.java:4155/4170`）
- 结构：`[r][i16 status][UTF 文本]`；**status 后无条件读 UTF**，空串也必须存在；
- 服务端 `textMessageResponse(r, msg)` 一致；空文本 = 5 字节（head+i16+UTF 长度 0）；
- HTTP 实测：r=88/r=89 返回 head 88/89、status 0、空 UTF，长度 5。
- 测试：同上文件覆盖空串与非空串。
- 全量 **836 条（835 通过 + 1 PG 跳过，0 失败）**。

## 九十二、r=105 等级 2 升级需求 + r=79 非默认 upgradeCost

### r=105 status=2（等级 2）
- `u=等级×100=200`、`v=等级=2`、`w=矿洞水晶`，与 `farm.upgrade` 实际失败原因一致：
  - mode1 → `insufficient_points need=200`；
  - mode2 → `insufficient_item need=2`。
- 客户端 `cs.b()/c()` 会显示「(0黄金,200农场点)」「(矿洞水晶X2)」，
  升级窗字段来源仍是 status=2 列表（`ck`），与上一轮核对一致。
- 测试：`farm-minigame.test.js` 新增等级 2 用例。

### r=79（非默认 upgradeCost / reqLevel / 效果）
- 用 `skills.setSkillDefs` 注册 `upgradeCost=7, reqLevel=5, power1=60/9, power2=61/4`：
  - `b=3`（当前等级）、`g=0`（无职业限制数据，保持 0）、`h=5`、`o=7`；
  - `q/r=60/9`、`t/u=61/4`、`x/y/z=0`。
- `g>0` 需要职业限制数据（`reqJob`），当前 skill 定义没有该字段，
  客户端 `av.A[g]` 只接受合法下标；在没有内容数据前保持 0 是安全且正确的。
- 测试：`skill-detail.test.js` 新增非默认费用用例。

### c(95)/c(98)/c(99) 最终处置
- 保持 0：仅资料页展示、服务端无玩家级贡献/战绩统计；
- 若要显示真实值，需新增 `player.stats = { kills, wins, nationContrib }` 并在战斗结算/捐献处累加（新功能，另行评审）。
- 全量 **838 条（837 通过 + 1 PG 跳过，0 失败）**。

## 九十三、玩家统计：r=41 c(95)/c(98)/c(99) 接真实数据

- 新增 `server/src/playerStats.js`：
  - `statsOf(player)` 规范化 `{kills, wins, nationContrib}`；
  - `recordBattle(player,{victory,kills,pvp})`：胜利 +1 胜场，
    PvE 击杀按怪物组成员数、PvP 击杀 +1；
  - `addStats(player,patch)`。
- 接线：
  - `handleBattleEnd` 在 permit/幂等校验通过后累计（重复 r=33 不会重复计）；
  - `social.declareWar` 成功时给宣战者 `nationContrib +1`；
  - `handleProfile` 的 `ar/aE/aF` 改为读取 `player.stats`
    （c(95) 国家贡献度 / c(98) 胜利次数 / c(99) 杀敌次数）。
- 测试：
  - `player-stats.test.js` 纯函数（胜利才计胜场、负数归零、PvP 击杀 +1）；
  - `battlePermit.test.js` r=33 胜利后 wins=1、kills=怪物组成员数；
  - `world-war.test.js` 宣战后 nationContrib=1；
  - `nation-overview.test.js` r=41 资料页 ar/aE/aF 下发统计值。
- 全量 **839 条（838 通过 + 1 PG 跳过，0 失败）**。

## 九十四、PvP/国战统计口径 + 队伍接受低字节修复

### PvP（settlePvp）
- r=33 通用统计钩子只处理 PvE（`!isPvp`）；
- PvP 由 `settlePvp` 统一给**胜方** `wins+1 / kills+1`，败方不累计；
- 双方各自写入 `player.stats`，重发 r=33 走幂等分支不会重复累计。
- 测试：`pvp.test.js` 胜负两种分支 + 重发不重复。

### 国战结算
- `settleWarNow` 在结算时对**双方成员**各 `nationContrib +1`（参与贡献）；
- 通过 `social.setPlayerResolver` / `setStatSink` 注入 `accounts` 查找与持久化，
  `handlers.js` 启动时接线。
- 测试：`world-war.test.js` 宣战者 +1（宣战）+1（结算）= 2，防守方成员 = 1。

### 队伍接受 ce type4（关键修复）
- 客户端接受邀请的指令是 `ce type4 e=0, l=m=邀请者, f=m 的低 8 位`
  （`bi.java:5384-5388` / `team.isAcceptCommand`）；
- `f` 在解码器里按 **readInt8** 读取：pid 低字节 128..255 会变成负数
  （例如 pid 385 → 0x81 → -127）；
- 旧实现用 `f < 0` 当作「比武接受」直接拒绝 → 当 pid 跨过 128/256 边界后，
  队伍接受静默失败（全量测试在 id=385 时复现）。
- 修复：只比较 **无符号低字节** `(m & 0xff) === (f & 0xff)`；
  比武接受走 `ce type50 i=-3`，不依赖这条负值判断。
- 测试：`team.test.js` 新增 pid=385 / f=-127 的识别用例。
- 全量 **841 条（840 通过 + 1 PG 跳过，0 失败）**。

## 九十五、ce40/41/50 高 pid 边界核对

- `ce type41`（国家邀请）：`LAYOUTS[41] = { l:[1,4], m:[5,4] }`，m 是完整 i32；
- `ce type40`（比武邀请）：`LAYOUTS[40]` 同上，m 完整 i32；
- `ce type50`（比武接受）：`m` 完整 i32、`i` 为 i16（`i=-3` 精确匹配）；
- 解码器 `readField` 只对 width=1 的字节用 readInt8；40/41/50 的 m 都是 width=4，
  不存在队伍接受（type4 f 低字节）那类符号截断问题。
- 测试：`team.test.js` 新增 `l=385 / m=386` 的 40/41/50 解码用例，
  断言 m 不截断、i=-3 保留；既有 ce41 邀请/ce40→ce50 接受流程用例继续通过。
- 全量 **842 条（841 通过 + 1 PG 跳过，0 失败）**。

## 九十六、任务奖励的声望/国家贡献累计 + r=13 aA 接线

### 证据（客户端会读、服务端没给）
- 任务详情奖励段：`az.ah`/`az.ai`（`bp.java:1131-1143`）显示为
  「声望值+N」「国家贡献度+N」；`questWireRow` 早已把 `reward.rep/contrib`
  放进 `missionRow` 的 `ah/ai`，客户端会显示这两个奖励。
- 任务前置条件：`p/t/x = 4001/4002` 时客户端直接用
  `bv.c(96)`（声望 aA）/`bv.c(95)`（国家贡献 ar）判定（`az.java:93-103`）。
- 但 `quests.claim` 只发 exp/gold/items/skills，**从不累计 rep/contrib**；
  玩家对象也没有任何地方写 `aA`，`playerEntity` 的 `ar/aA/aE/aF` 恒 0
  （`ai.n(dis) @ ai.java:3388-3394`）。

### 修复
- `playerStats.STAT_KEYS` 增加 `rep`（现为 kills/wins/nationContrib/rep），
  `statsOf` 新角色返回 `rep: 0`。
- `quests.claim` 领奖时 `addStats(player,{rep: reward.rep, nationContrib: reward.contrib})`；
  重复领取走幂等分支不重复累计。
- `handleProfile` 的 `aA`（c(96) 声望值）改为读 `player.stats.rep`。
- `playerEntity` 的 `ar/aA/aE/aF` 四个 i32 改为下发 `opts.stats`；
  `mapSegmentPayload('player')` 传入 `playerStats.statsOf(acc)`，
  客户端任务前置 4001/4002 的本地判定因此能看到真实值。
- `persistItems` 的 `accounts.updatePlayer` 带上 `stats`，
  保证任务领奖（ce type12 / xachievereward）改动会落库。

### 测试
- `player-stats.test.js`：statsOf 含 `rep`。
- `quests-depth.test.js`：`reward.rep=7/contrib=3` 领奖后 stats 为 7/3，重发不重复。
- `nation-overview.test.js`：r=41 `aA=2`（预置 rep）。
- `map-segments-extra.test.js`：`playerEntity({stats})` 偏移 64/68/72/76
  依次为 ar/aA/aE/aF；新角色 r=41 四字段仍为 0。
- 全量 **844 条（843 通过 + 1 PG 跳过，0 失败）**。

## 九十七、国家贡献 xcontribute 接线（国库三币种 + 贡献度）

### 证据
- 国家菜单「贡献」（`bi.java:13138`，`av.V[0]=av.d(173)`）→ 选 金/银/铜/木/石/铁
  （`av.d(397..402)`）后预填 `xcontribute <资源名> `，资源名来自
  `av.Z = {money1,money2,money3,wood,rock,iron}`（`bi.java:13357` / `av.java:1635`）。
- 兑换率：字符串 1265 / zh 表 265「每贡献 1 金币增加 1 点贡献 - 每贡献 20 银两增加…」
  → 1 金 = 1 点、20 银 = 1 点；铜按 1 银=100 铜换算 → 2000 铜 = 1 点。
- r=83 mode1 字段：u=国家金币（`n.treasury`）、v=国库银两、w=国家货币（铜）
  （`protocol.js nationOverviewResponse`，此前 v/w 写死 0）。

### 错位
- `xcommands` 把 `xcontribute` 直接转给 `social.donate`（**公会**捐献），
  且用 `num(args[0])` 把资源名 `money1` 解析成 0 → 永远 `bad_amount`；
  玩家在国家贡献窗口点确定后什么都拿不到，贡献度也永不增加。

### 修复
- 新增 `social.contribute(player, kind, amount)`：
  - `money1` → `spendGold`，国库 `treasury += 实扣`，写国库流水；
  - `money2` → 扣玩家银两、`nation.silver += 实扣`；
  - `money3` → 扣玩家铜、`nation.copper += 实扣`；
  - 贡献点 = `floor(数量 / 兑换率)`，`addStats(player,{nationContrib:points})`
    （r=41 c(95) 直接可见）；
  - `wood/rock/iron`：玩家侧还没有库存模型 → 明确 `unsupported_resource`，不猜；
  - 非本国成员 → `not_in_nation`；币不够 → `insufficient_*` 且不扣款。
- `syncNation`/`createNation` 初始化 `silver/copper/resources`；
  `nationOverviewResponse` 的 v/w 改为下发 `n.silver/n.copper`。
- `xcommands`：`money1..3/wood/rock/iron` 走国家贡献；纯数字参数保留旧的公会捐献。

### 测试（`nation-contribute.test.js`）
- `xcontribute money1 100`：扣 100 金、国库 +100、`nationContrib=100`、r=83 u=100；
- `money2 40` → 2 点、银 100→60、国库银 40；`money3 3000` → 1 点、铜 5000→3000、
  国库铜 2000；r=83 v=40 / w=2000；
- 银不足不扣款；木材 `unsupported_resource`；未入国 `not_in_nation`。
- 全量 **847 条（846 通过 + 1 PG 跳过，0 失败）**。

## 九十八、称号变更推送 xalter_title + r=83 国家声望无证据结论

### 称号（xsettitle → xalter_title）
- 客户端：`bx.bm` 是实体称号（`bi.java:6684` 资料页显示）；
  服务端推送 `xalter_title <pid> <称号>` 时执行
  `ai.g(pid).bm = 称号`，称号为 `"x"` 表示清空（`bi.java:19456-19470`）。
  称号窗 `xsettitle <id> <level>` 只在**本地**改 `ai.g.bm`（`bi.java:11753-11757`），
  其他玩家只能靠推送看到；聊天框 `xsettitle <名字>` 本人也不会本地改。
- 错位：服务端此前只写 `player.title`，从未发 `xalter_title`，
  其他玩家要等实体重新同步（换图/重登）才看到新称号。
- 修复：
  - `push.setTitle(pid, targetPid, title)` → `xalter_title <pid> <称号|'x'>`，
    称号去掉空格（客户端按空格分词）；
  - `handlers.broadcastTitle(actor)`：发给**同地图在线玩家**（`sessions.isOnline`
    + 同一 `mapId`）以及本人；三条 `dispatchXCommand` 路径都注入 `onTitleChange`；
  - `xcommands` 的 `xsettitle` 在 `result.ok` 后调用 `deps.onTitleChange`。
- 测试：`push-notify.test.js` 同图收到 / 本人 r12 响应内收到 / 清空发 `x` /
  异图不下发。
- 全量 **849 条（848 通过 + 1 PG 跳过，0 失败）**。

### r=83 mode1 `t`（国家声望）—— 无证据可接
- 客户端 `bf.t` 只在国家总览第 18 行原样显示（`bi.java:6684`，标签 `av.d(410)`），
  解析处 `ai.java:4939`；全客户端没有第二个读取点，也没有任何公式/下限。
- 贡献窗口字符串（1265 / zh 265）只描述「金币/银两 → 贡献点」，
  战争/建筑/成员数据中也没有「国家声望」的增量证据。
- `nationOverviewResponse` 继续下发 `n.rep`（当前 0）：一旦有内容/运营数据写入
  `nations[].rep` 就能直接显示；在没有证据前不猜换算率。
- 同段 `x/y/z`（木材/石材/铁矿）已接 `n.resources`，但玩家侧没有资源库存模型，
  `xcontribute wood/rock/iron` 仍明确返回 `unsupported_resource`（不假装成功）。

## 九十九、佣兵恢复/解雇推送 xalter_recover_soldier / xalter_remove_soldier

### 证据
- `xrecoversoldier <bk>`（`bi.java:11378`，bk = 佣兵实体 id）→ 服务端回满 HP/MP 后，
  客户端只在收到 `xalter_recover_soldier <pid> <percent>` 时执行
  `bv.a(byte 100, percent)` 刷新窗口行与实体（`bi.java:19426-19448`）；percent=0 直接丢弃。
- `xremovesoldier` 后客户端靠 `xalter_remove_soldier <eid>` 执行
  `ai.h.remove(eid)` + `ce.b(eid)` 删实体（`bi.java:19450-19454`）。
- 旧实现只改服务端数据，两个推送都没有 → 恢复后的血量要重开窗口才刷新，
  解雇的佣兵在地图上/列表里残留到下次同步。

### 修复
- `push.setSoldierRecover(pid, eid, percent)` → `xalter_recover_soldier <eid> <percent>`；
- `push.setSoldierRemove(pid, eid)` → `xalter_remove_soldier <eid>`；
- `mercenary.remove` 返回被删行的 `eid`（协议行的 `id` 即 eid）；
- `xcommands` 在 `xrecoversoldier` / `xremovesoldier` 成功后推送。

### 测试
- `xcommands-misc.test.js`：恢复后队列含 `xalter_recover_soldier 1900001 100`；
- `mercenary.test.js`：解雇后队列含 `xalter_remove_soldier <eid>`。
- 全量 **849 条（848 通过 + 1 PG 跳过，0 失败）**。

## 一百、r=80 商店 id 回显 / 查看自己商店 / 农场点（bv.M）

### 证据
- `ai.g(byte[],StringBuffer) @ ai.java:4729` 的第二个字段是 **i32 商店 id**：
  - `ai.j(id)` = `ai.k(id)==9`（id 3000..3999）= 农场商店，三段价只读 `bu.Y`（农场点）；
  - `id == ai.g.bk`（自己）= 查看自己的商店：解析出的行只用于按背包槽
    `bu.i`（20..）写 V/W/X 并置 `Z=true`，随后 `ai.g.bN.b(t)`（`am.java:843-852`）
    **清空向量、用本地背包重建列表**；
  - 其它 id = 普通商店，三段价 V/W/X = 金/银/铜。
- 客户端请求：普通商店 `r=80&shop=<shopId>`；菜单「View store」
  `ai.p(ai.g.bk)`（`bi.java:13260`）= 自己的 pid。
- `bv.M`（`c(109)`）是**农场点**：农场窗 `bn.java:229` 显示
  `c(109) + 农场点`；商店购买 `ce.java:1277-1284` 用它做余额判定与本地扣减；
  `r=13` 实体里由 `ai.java:3385 bv2.M = readInt()` 读入。

### 错位
- `shopListResponse` 恒发 `i32(0)` → 农场店（3000..3999）被当成普通商店
  （按金币判价），「查看自己商店」也不进 `n2 == bk` 分支，窗口内容错误；
- `playerEntity` 的 `M` 恒 0 → 客户端农场点永远显示 0，农场店购买永远余额不足。

### 修复
- `shopListResponse(items, u, shopId)` 回显商店 id；`handleShop`：
  - `shop == 自己 pid` → 回**背包行**（`items.bagRowsOf`，槽位 20+）并把摊位价
    按槽位合并进 V/W/X；
  - 摊位（别的 pid）→ 摊位行 + 回显摊主 id；普通商店 → 商品行 + 回显 shop id；
- `playerEntity` 增加 `farmPoints`，`mapSegmentPayload('player')` 传
  `farm.farmOf(acc).points`（与农场升级/守卫消耗同一池）。

### 测试
- `shop-merchant.test.js`：r=80 回显 1001；`shop=<自己 pid>` 回背包行且槽位 >=20；
- `stall.test.js`：买家看摊位仍有 2 行 + 银价 3；摊主自己查看回显自己 pid；
- `map-segments-extra.test.js`：`playerEntity({farmPoints:123})` 偏移 47 = 123。
- 全量 **850 条（849 通过 + 1 PG 跳过，0 失败）**。

## 一百零一、农场点口径核对（收获 / 升级 / 守卫 / 客户端本地扣减）

### 客户端读点
- `bv.M`（`c(109)`）是农场点：农场窗 `bn.java:229` 显示；`ce.java:1277-1284`
  在**农场商店购买**时校验并本地扣 `Y×数量`；`ce.java:1291-1294` 在
  **农场商店/农场仓出售**时本地加 `B×数量`（`ai.j(商店id)` = id 3000..3999）。
- 客户端只有这两处改 `c(109)`；**收获没有本地加点**（bi.java:8895 只发
  `xfarmharvest <slot>`）。

### 服务端口径
- `farm.harvest`：产物进背包，`farm.points += 1`；
- `farm.upgrade(mode=1)`：扣 `level×100`；`farm.hireGuard`：按守卫档扣 1000/3000/5000/10000，
  不足返回 `insufficient_points`（`farm-minigame.test.js` 已覆盖）；
- `mapSegmentPayload('player')` 把 `farm.points` 写进 `M`。

### 核对结论
- 收获：客户端不本地加 → 服务端 +1 不会双计；
- 升级/守卫：只有服务端扣，客户端靠下一次 r13 的 `M` 刷新（没有可改 M 的 xalter 通道）；
- 农场商店买卖（3000..3999）在当前内容里不存在，属于潜在路径：
  服务端 `shop.buy/sell` 仍按金币结算，若以后启用农场商店需再补农场点扣/加；
- 普通商店出售：客户端本地按 `bu.B` 加**铜币**，服务端 `shop.sell` 按
  `price×0.5` 发**金币** —— 这是内容经济口径（B=1 铜 vs 金价）差异，
  属于产品/内容决策，未在无证据时改动发放。

### 测试
- `farm.test.js` 新增：收获后 `mapSegmentPayload('player')` 偏移 47 = `farm.points`；
  升级扣点后同一偏移同步为 400。
- 全量 **851 条（850 通过 + 1 PG 跳过，0 失败）**。

## 一百零二、农场商店（3000..3999）：r=80 农场点单价 + ce15 扣/加

### 证据
- r=80 `ai.java:4745-4753`：商店 id 满足 `ai.j(id)`（3000..3999）时，
  每行 bu 后只读第三个 i32 → `bu.Y`（农场点单价）；V/W/X（金/银/铜）不赋值。
- 购买 `ce.java:1277-1284`：先查 `bv.c(109)`（农场点）≥ `Y×数量`，再本地扣。
- 出售 `ce.java:1291-1294`：商店是农场店时，本地加 `bu.B×数量` 农场点
  （普通店则加铜币）。
- `bu.B` 服务端来源 = `items.copperValueOf(def)`（装备=分解费，其它=1）。

### 实现
- `shop.isFarmShopId(id)`：3000..3999；
- `shop.farmPriceOf(map,defId)`：内容 `farmPoints` 优先，退回 `v3`/`price`；
- `shop.buyWithFarmPoints`：校验 farm 存在 + `farm.points` 足够（不足
  `insufficient_points`，不扣不加）→ 扣点、库存扣减、入背包；
- `shop.sellForFarmPoints`：扣背包 → `+copperValueOf(def)×数量` 农场点；
- `handleShop`：农场店行写 `v1=0,v2=0,v3=farmPrice`（客户端只看 v3→bu.Y）；
- `activities` `ce type15`：
  - e=1 → 商店 id 是农场店则走 `buyWithFarmPoints`，否则金币 `shop.buy`；
  - e=2 → `f.i` 是农场店则 `sellForFarmPoints`，否则金币 `shop.sell`。

### 测试（`farm-shop.test.js`，合成商店）
- `isFarmShopId` 边界 2999/3001/4000；`farmPriceOf` 三种价格来源；
- 买：10 点买 7 点货 → 余 3、入包；不足 7 → `insufficient_points` 且不扣；
  无农场 → `no_farm`；
- 卖：type35 产物 2 件 → +2 点、背包移除；
- ce15 e=1：扣 7 点、金币不变；e=2：+2 点、剩 1 件；
- r=80&shop=3001：回显 3001，行尾三段价 = 0/0/7。
- 全量 **857 条（856 通过 + 1 PG 跳过，0 失败）**。

### 一百零二·补：未配置的农场店不回落普通商品
- HTTP 复核发现：`shop=3001`（内容无该店）时旧逻辑回落到当前地图普通商品，
  且按农场点计价 —— 相当于凭空多出一个农场店。
- 修复：`handleShop` 对农场店 id 先确认内容里有该 `shopId` 行，否则直接回
  空列表（仍回显 shop id）。
- 测试：`farm-shop.test.js` 新增 `shop=3002` → count=0。
- 全量 **858 条（857 通过 + 1 PG 跳过，0 失败）**。

## 一百零三、普通商店出售改为铜币 `bu.B`（与客户端一致）

### 证据（推翻旧实现）
- 出售确认框：`bi.java:15640-15644` 文案 = `av.d(341)`（**得到了 铜币**）
  `+ bu.B × 数量`；农场店（j=153）才用 `av.d(1350)`（农场点）。
- 本地入账：`ce.java:1281-1284` 非农场店执行 `bv.a((byte)17, B×数量)`
  （17 = 铜币）；`1291-1294` 农场店才加 `c(109)`。
- 背包行 `bu.B` 服务端口径 = `items.copperValueOf(def)`
  （装备 = 分解费 `decomposeCostOf`，其它 = 1；与分解校验同源）。

### 修复
- `shop.sell`：不再发 `price×0.5` 金币，改为 `recordMoney({copper: B×数量})`；
  返回 `{ total, copper }`；`SELL_RATE` 移除。
- `xrecycle`（ai.M==53 回收商店）复用同一函数，同样发铜币。
- `liveopsApi /api/shop/sell`：返回值增加 `copper`（`gold` 保留兼容，数值不再变化）。
- 想提高售价时由内容给物品配 `B`（背包行/分解/出售同源），不再由服务端按金价另算。

### 测试
- 新增 `shop-sell-copper.test.js`：普通物品 `B×数量` 与到账铜币一致、
  装备 `B=decomposeCostOf`、数量不足不扣不发；
- 更新 `liveops.test.js`、`liveopsApi.test.js`、`item-gaps.test.js`、
  `silent-local-actions.test.js`、`xcommands-remaining.test.js`（金币 → 铜币）。
- 全量 **861 条（860 通过 + 1 PG 跳过，0 失败）**。

## 一百零四、国家战绩 A/B（击打/战败）接国战结算

### 证据
- r=83 mode1 第 24/25 行：`bi.java:6684` 的 `stringArray[24]=bf.A`、
  `[25]=bf.B`，标签 `ck.q` 第 25/26 项 = `av.d(711)`（击打次数）/
  `av.d(712)`（战败次数）；解析 `ai.java:4946-4947`。
- 服务端 `nationOverviewResponse` 早已下发 `n.wins/n.losses`，但 `social.js`
  **没有任何写入点** → 永远是 0。

### 修复
- `syncNation` 规范化 `n.wins/n.losses`（非负整数）；`createNation` 初始化为 0；
- `settleWarNow`：胜方 `wins += 1`、败方 `losses += 1`（与据点易主/战报同一事务）。

### 测试
- `nation-overview.test.js`：两国宣战 → 结算 → 胜方 `wins=1`、败方 `losses=1`；
  r=83 `A=1/B=0` 与 `A=0/B=1`，字节恰好消费完。
- 全量 **862 条（861 通过 + 1 PG 跳过，0 失败）**。

## 一百零五、三币种兑换比例改为客户端口径（1 金=10 银=1000 铜）

### 证据
- 客户端字符串 1086 / zh `86`：「1 金币可兑换 10 银两」；
- 1087 / zh `87`：「1000 铜币可兑换 1 金币」；
- 1088 / zh `88`：「1 银两可兑换 100 铜币」；
- `av.b(gold,silver,copper) @ av.java:1487` 内部按 `gold*10+silver` 计算，同一口径。
- 兑换流程 `bi.java:18908-18912`：只发 `xexchangemoney* <金额>`，
  金额显示与到账靠服务端 `xalter_money*` 增量 —— 所以汇率必须由服务端对齐提示文案。

### 错位
- `economy.EXCHANGE_RATES` 原为 `{1to2:100, 1to3:10000, 2to3:100}`：
  玩家看到「1 金=10 银」，实际到账 100 银；金→铜也多给 10 倍。
- `handleAuctionConfirm` 的三币种折金也按 `银/100 + 铜/10000`，同样 10 倍偏差。

### 修复
- `EXCHANGE_RATES = { '1to2': 10, '1to3': 1000, '2to3': 100 }`；
- `handleAuctionConfirm` 改为 `金 + 银/10 + 铜/1000`。

### 测试
- `three-currency.test.js`：1to2 期望 2 金→20 银；1to3 期望 1000 铜；
  新增「1 金 → 10 银 → 1000 铜 == 1 金 → 1000 铜」链路断言；
- `auction-in-game.test.js`：100 金 + 500 银 + 2000 铜 = 152 金。
- 全量 **863 条（862 通过 + 1 PG 跳过，0 失败）**。

## 一百零六、r=83 mode1 剩余字段核对：x/y/z 顺序、p 国战时间、r/s 储备金

### 1. x/y/z 顺序修正（活 bug）
- `ck.q` 第 22/23/24 列（0 基 21/22/23）= `av.d(400)` 木材、`av.d(402)` **铁矿**、
  `av.d(401)` **石材**；`bi.java:6680-6682` 依次取 `bf.x/y/z`。
- 服务端原来 x=wood、y=stone、z=iron → **铁矿和石材互换**。
- 修正为 x=wood、y=iron、z=stone（r=83 mode2 的 M 行是 [5]铁/[6]木/[7]石，本来就对）。

### 2. p = 国战剩余分钟
- `bf.a() @ bf.java:154-162`：`p<=0` → 红字「War」；`p<60` → `p 分钟`；否则 `p/60 小时`。
- 总览第 9 列 `stringArray[8] = bf.a()`，只在 `bf.d()`（有战争）时显示。
- 旧实现 p 恒 0 → 有战争时总览「国战时间」只显示红色 War。
- 修正：`war.minutes = ceil((battleEndsAt-now)/60000)`，`nationOverviewResponse` 写 p。

### 3. r/s = 宣战储备金（不是击打/战败）
- `bi.java:18536-18555`：`av.a(bf2.r, bf2.s, 0, ...)` 显示「War reserve」（金/银），
  并与 `bf2.u/bf2.v`（国库金/银）比较是否足够；击打/战败是 `stringArray[24]/[25] = A/B`。
- 服务端曾把 r/s 写 `n.wins/n.losses`（上一轮接 A/B 后会被误显为储备金）。
- 修正：r = `war.reserveGold`、s = 0（银储备当前未建模，保持 0）。

### 4. r=84 尾部 z/A（宣战最低储备）
- `bi.java:18088-18091` + `2954-2957`：
  `Treasury has gold: B (min z)` / `With silver: C (min A)`；
  输入校验：大于 B/C → 「Reserve over a cap」；**同时小于 z 和 A** →
  「Less than the national minimum reserve」。
- 即 z/A 是**最低储备**（金/银），语义已确认；数值没有客户端公式/常量，
  目前服务端配置为 0（无下限），记录为「数值无源」。

### 已核对清单（r=83 mode1 全字段）
| 字段 | 含义 | 服务端 | 状态 |
|---|---|---|---|
| a | 国家数字 id | numId | ✔ |
| h | 查看者官阶 | nationRankCode | ✔ |
| b/k0 | 国名/公告 | name/message | ✔ |
| t | 声望 | n.rep | 无写入点（无公式，保持 0）|
| u/v/w | 国库金/银/铜 | treasury/silver/copper | ✔ |
| x/y/z | 木材/铁矿/石材 | resources | ✔（本轮修正顺序）|
| A/B | 击打/战败 | wins/losses | ✔（结算累计）|
| C/e/f/g | 税率/进入费 | taxRate/enterFee | ✔（银/铜未建模 0）|
| D/c/d/N | 等级/国力/人口/建国时间 | 计算/成员 | ✔ |
| E..K | 皇帝/将军1-5/创建者 | leader/officers | ✔ |
| l/m/n | 有战争/宣战方/应战方 | war | ✔ |
| o/q | 敌对国/战场 | war | ✔ |
| p | 国战剩余分钟 | battleEndsAt | ✔（本轮）|
| r/s | 宣战储备金/银 | reserveGold | ✔（本轮修正）|

### 测试
- `nation-overview.test.js`：国战中 `p>0`、`r/s=0`；结算后 `A=1/B` 且 `r` 仍 0；
  资源顺序 `x=11/y=33(铁)/z=22(石)`；字节恰好消费完。
- 全量 **864 条（863 通过 + 1 PG 跳过，0 失败）**。

## 一百零七、r=27 type=2 观战第三列 = 军力（不是战利品金额）

### 证据
- `bi.java:6952-6958`：type=2 表头 `{av.d(382) 国家名, av.d(921) 分享, av.d(920) 军力}`，
  行 = 3×UTF（`ai.r @ ai.java:3986-3994`）。
- type=1 的 `c`（军力）与 r=83 mode1 国力同口径（国库 + 成员×100）。

### 错位
- `social.warSideRows` 对已结算战争把第三列写成 `+战利品`（如 `+100`），
  在「军力」列显示金额；type=1 已用国力，两个窗口口径不一致。

### 修复
- 已结算行第三列改为胜方 `nationPower(wn)`（胜方国家已不存在时 0）；
- 进行中行继续用参战储备（troops），与 type=1 的军力口径一致。

### 测试
- 新增 `world-war.test.js`「r=27 type=2 观战：第三列是军力」：结算后第三列
  等于 `nationPower(胜方)` 且不以 `+` 开头；
- `war-settle.test.js` 同步更新旧断言。
- 全量 **865 条（864 通过 + 1 PG 跳过，0 失败）**。

## 一百零八、r=96 宝石合成：客户端真实请求是 hid+type（不是 op=combine）

### 证据
- 宝石窗选中一行 → `bi.a(row.a, row.d)` @ `bi.java:869-875` →
  `ai.e(int,byte) @ ai.java:2573` 拼出
  `r=96&pid=&hid=<row.a>&type=<row.d>`；
- 行编码 `row.a = type*100 + level`（`ai.H` 列表分支与 `gemListResponse` 同源），
  所以 `hid=101` = 红 1 级；`type` 参数是**拥有数量**（`d`），不是合成类型。
- 旧服务端只认 `op=combine` / `combine=1`：真实请求既不合成、也不报错，
  只是把列表原样再发一次。

### 修复
- `handleGem`：只要带 `hid` 就走合成；解码 `type=floor(hid/100)`、
  `level=hid%100`（老 `op=combine` + `gemType/level` 仍兼容）；
- 成功返回 by2=1：`a=新宝石编码`、`c=合成成功`；
  失败也返回 by2=1 弹框：`c=合成失败：需要 3 颗同名同等级宝石`（库存不动）。

### 测试（`gem-combine.test.js`）
- `hid=101&type=3`（3 颗红1）→ `a=102`、红1 清空、红2×1；
- 不足 3 颗 → by2=1、文本提示、库存不变；
- 无 `hid` 列表请求仍 by2=0 且 `d=数量`；
- 旧 `op=combine` 路径仍可用。
- 全量 **869 条（868 通过 + 1 PG 跳过，0 失败）**。

## 一百零九、r=84 行 e/f/g 与 r=91 列表/详情逐字段核对

### r=84 行 e/f/g：无读取点（结论）
- 解析 `ai.a(byte[],Vector,int[]) @ ai.java:5017-5025`：行 = a,b,i,e,f,g；
- 客户端成员/申请窗口 `bi.java:7571-7582` 只取 `b`（名字）与 `i`（等级）渲染
  两列；`e/f/g` 在列表里没有任何读取点；
- 唯一的 `bf.e/f/g` 读取在国战确认框 `bi.java:18497-18500`，而那里的 `bf`
  来自 `ck.e`（r=83 mode1 的 overview 对象），**不是 r=84 行**；
- 结论：r=84 行 e/f/g 保持 0，服务端不发这些值不会丢信息。
  回归：`nation-overview.test.js` 断言 `i=等级`、`e/f/g=0`、B/C=国库金/银。

### r=91 列表/详情：已全部接线
| 字段 | 含义 | 客户端读点 | 服务端 |
|---|---|---|---|
| a | 活动 id（i16，>=10000）| `cq` 列表 + `ai.n(a)` 分支 | `id & 0x7fff` |
| b/c | 标题/时间列 | `cq.java:25` 两列 | title/状态文本 |
| e/f/g | 目标地图 + 格坐标 | `bi.java:16704` ce type4 e/f/g | `enterMap/enterX/enterY` |
| h | 最低等级 | `bi.java:16698` `ai.g.bw < ah.h` | `minLevel`（等级不足也下发）|
| d | 详情文本（op=1/2/3）| 详情弹窗 | desc |
| i/j | 选项 id/标签（op=2）| Vote 列表（`bi.java:6774`）| options |
| k | 提交后消息（op=3）| Vote 弹框 | `submitOption.message` |

- 测试：`activity-enter-map.test.js` 增加 `h=minLevel`（等级不足仍列出，由客户端拦）；
  `r91-options.test.js` 已覆盖 a/d/i/j/k 与字节消费。

### 全量
- **869 条（868 通过 + 1 PG 跳过，0 失败）**。

## 一百一十、婚礼殿堂入场：ce type4 m=1099/2099（地图 id）

### 证据
- 婚礼列表窗口 `aa.java` 选中一行确认 → `bi.w(s,int)` @ `bi.java:9236-9241`
  发 `ce.b((byte)-1, slot, pid, style)` = **ce type4**：
  `e=-1`、`f=slot`、`m=style`（1099 中式 / 2099 西式，`aa.java:56`）。
- 客户端把 `ai.aJ == 1099/2099` 当婚礼场景判定（`bi.java:19372`），
  所以响应头地图 id 必须原样是 1099/2099。
- 内容里没有 1099/2099 两张图，`world.getMap()` 会回落到 1 号图；
  旧 `enterMapFor` 因此把 targetId 写成 1，客户端永远进不了婚礼场景；
  activities 的 type4 也只认 `deps.isMap`（真实地图 1..16）→ 该命令被丢弃。

### 修复
- `activities` type4：`target === 1099 || 2099` 时直接 `deps.enterMap(player,target)`
  （不带 e/f 格坐标，e=-1 不是坐标）；
- `enterMapFor`：婚礼殿堂 id 保留 `targetId = requested`（不被回落图覆盖）。

### 测试 / 验证
- `activity-enter-map.test.js`：ce type4 `m=1099/2099, e=-1` 后，下一次 r13
  响应头 `n3` 分别等于 1099 / 2099；
- 普通地图/活动地图用例继续通过。
- 全量 **870 条（869 通过 + 1 PG 跳过，0 失败）**。

### 一百一十·补：r=50 / r=97 / r=105 status3 尾部字段结论
- **r=50 bq 行**（`ai.java:2376-2401`）：`a`=时段文本、`b`=风格 1099/2099、
  `c`=0 空闲 / 1 已占用、`d`=slot、`e/f`=新人名。
  客户端 `aa.java:34-46` 用 `a` + (`c==0 ? "Idle" : e & f`) 渲染；
  `xwedding_apply <b> <d>` 与入场 `ce type4 m=b`（见上节）均使用这些字段 → 已接线。
- **r=97**：`[97][i16][i32 shop][i32 seq]`；`ai.F(seq)` 只在 `seq > bo` 时清空
  待执行命令队列，`-1` 是中性值（不清空）。**r=98** 只读一个 i32（丢弃）。
  两者无展示字段，服务端回 `shop/-1` 与 `0` 即可。
- **r=105 status=3 尾部**：`biE(u8)` → `bi.e`、`biHSeconds(i32)` → `bi.h`
  (`ai.java:3856-3858`)。`bi.h` 全客户端只有写入、无读取；
  `bi.e` 只被拍卖窗口/case54 使用，农场窗口（bn/cs/ck）无读取点 → 保持 0，无数据源需求。

## 一百一十一、r=85 显示模式 level=3/4：每行尾部 i32 `bz`

### 证据
- 请求构造 `ai.a(int,int,int,int) @ ai.java:2125-2127`：
  `r=85&page=&cid=&pid=&rank=<av.aP>&level=<av.aQ>`；
- 响应解析 `ai.A(byte[],Vector) @ ai.java:5040-5060`：
  `if (av.aQ == 3 || av.aQ == 4) bx2.bz = dis.readInt();`
  —— 模式 3/4 时**每行多一个 i32**；
- 显示 `bi.java:7617-7648`：第二列表头随模式变化
  - `av.aQ==3` → `av.d(412)`「国家贡献度」，值 = `bx.bz`（红色）；
  - `av.aQ==4` → "Last Login"，值 = `bz<=0 ? "--" : av.i(bz)+"Ago"`
    （`av.i` @ `av.java:1368` 把秒数格式化成 s/m/h/d）。
- 旧实现不区分模式、也不发 `bz`：客户端按模式 3/4 解析时会把下一行的
  角色 id 当 `bz` 读，整张成员表错位（行数越多越乱，最后抛异常留下半张表）。

### 修复
- `nationMemberResponse(members, nationId, mode)`：`mode===3||4` 时每行
  追加 `i32 bz`；
- `handleNation`：`mode = Number(params.level)`；
  - 模式 3 → `bz = playerStats.statsOf(p).nationContrib`（国家贡献度）；
  - 模式 4 → 离线成员 `bz = floor((now - lastLoginAt)/1000)`，
    在线成员 `bz = 0`（客户端显示 `--`，在线状态另由 `bM` bit0 表示）。

### 测试 / HTTP
- `nation-overview.test.js`：模式 3 断言 `bz == nationContrib`（7）；
  模式 4 断言离线成员 `bz≈125`、在线成员 `bz=0`；默认模式不发 `bz`；
  三种模式字节都恰好消费完。
- 全量 **873 条（872 通过 + 1 PG 跳过，0 失败）**。

## 一百一十二、r=85 `rank`（官阶筛选）接线 + 排序参数结论

### 证据
- `ai.a(int,int,int,int) @ ai.java:2125-2127` 拼出
  `r=85&page=&cid=&pid=&rank=<av.aP>&level=<av.aQ>`；
- `av.aP` 是官阶分类：`av.t @ av.java:1602` =
  `{All, Apply, National, General, King, Soldier, Mercenary, For new national}`，
  `av.b(String)` @ `av.java:432-451` 把菜单文本映射回 0..7；
- 窗口 141 的标题 `p(int) @ bi.java:8845` 是「官阶 `av.t[av.aP]`」，
  选项 @ `bi.java:8849-8854` 是 4 个排序方向；
- 客户端 case 85（`bi.java:7590-7655`）**不做任何本地筛选**，也不排序：
  它按服务端返回顺序直接渲染，所以 `rank` 只能由服务端生效。

### 修复：rank → 官阶字节
- `handleNation` 读取 `rank`，按 `social.nationRankCode`（4 国王 / 3 将军·官员 / 1 国民）：
  - `2 National` → bI 1
  - `3 General` → bI 3
  - `4 King` → bI 4
  - `0 All`（或未带）→ 全部
  - `5 Soldier` / `6 Mercenary` → 没有国家军队/雇佣兵行，回空；
  - `7 For new national` → **入国申请**，返回 `nation.applicants` 行（bI=7）；
    rank=0（All）也会把申请人追加在成员后（§136）。

### 未接线并记录：排序参数 `level`（av.aQ）
- `level` 是窗口 141 的**排序方向**（`bi.java:11985-11997`）：
  `3` 贡献从高到低、`1` 按等级、`4` 按职位距离、`5` 按入国时间；
- 其中 `4`（职位距离）与 `5`（入国时间）在本实现没有对应数据
  （没有位置/入国时间字段模型），暂不改动顺序；
- 该参数同时决定成员行是否带 `bz`（见 §111）：`3`=贡献度、`4`=最后登录。

### 测试
- `nation-overview.test.js`：国王 + 国民 + 将军三人，
  `rank=4` 只回国王、`rank=3` 只回将军、`rank=2` 只回国民、
  `rank=5/6/7` 为空、`rank=0` 回全部；
- 全量 **874 条（873 通过 + 1 PG 跳过，0 失败）**。

## 一百一十三、r=94 `n3`（mid 回显）修复 + r=92 `by2` 动作值结论

### r=94：action==4 必须回显 mid
- 解析 `ai.q(byte[]) @ ai.java:6408-6450`：
  `[94][i16 status][i32 n3][u8 action][i16 n][12B×n][u8 hasItem][可选 bu]`；
- `action==4` 时客户端执行（`ai.java:6440-6448`）：
  ```java
  for (j…) if (aR[j].a == n3) aR.removeElementAt(j);
  ```
  —— 用响应的 i32 `n3` 在本地拍卖列表 `aR` 里删掉 `au.a == n3` 的行；
- 客户端请求 `ai.d(byte,int,int) @ ai.java:2565`：`op=4&mid=<au.a>`（`bi.java:1198`）。
  旧服务端 `commandResultResponse({ action: 4 })` 的 `n3` 恒为 0 → 本地行删不掉，
  撤销后列表里留一张幽灵单据。
- 修复：op=4 的两条成功分支（撤销求购单 / 撤挂单）都回 `n3 = 请求 mid`。

### r=92 `by2` 动作值：结构已对齐，动作语义记录
- 解析 `ai.k(byte[],StringBuffer) @ ai.java:6333-6375`：
  `[92][i16 status][UTF msg][u8 by2][i16 n][12B×n]`；
- 客户端分支（`bi.java:8178-8192`）：
  - `by2 < 0 || by2 == 2` → `ai.h().a()` 刷新并关窗；
  - `by2 == 1` → 对 `ce type14/e9` 命令把 `bu.ae = status`（上架后的挂单 id）；
  - `msg` 非空 → 弹框。
- 服务端 `skillOpResponse(msg, action, cmds)` 结构一致；当前成功回 `action=0`
  且 `msg=''`，即「无客户端副作用、无提示」。原服成功时究竟回 1 还是 2
  没有可证据化的抓包（客户端两个分支分别属于「上架补 id」和「购买后刷新」），
  因此保持 0，并在此记录为「无证据」，不臆造。

### 测试
- `auction-in-game.test.js`：
  - 撤销求购单：`action=4` 且 `n3 == 求购单 id`；
  - 撤回挂单：`action=4` 且 `n3 == 挂单 id`，挂单被移除；
- 全量 **875 条（874 通过 + 1 PG 跳过，0 失败）**。

## 一百一十四、r=40 语义修正：不是装备列表，而是好友/黑名单/搜索玩家

### 证据
- 请求构造 `ai.a(byte,byte,byte,byte,int) @ ai.java:1881-1884`：
  `r=40&pid=&type=<by2>&page=<by4>&psize=20&f=<n2>`；
- 解析 `ai.B(byte[],Vector) @ ai.java:5536`：`[40][i16 status][i16 n]`，
  每行 `bx.a(dis,3)`（完整玩家实体）+ `bM`；
- 客户端用 `bx.B()`（`bM & 1`）渲染第二列：`bi.java:9771-9783`
  → `av.d(509)`「在线」/ `av.d(510)`「不在线」；
- 打开入口：
  - `type=1` → `av.d(71)`「好友列表」（`bi.java:11300/13804`）；
  - `type=2` → `av.d(72)`「黑名单」（`bi.java:13813`）；
  - `type=7` → `av.d(149/150)`「快速/按条件搜索」（`bi.java:13777/14837`）；
  - `type=10` → `av.d(1347)`「相同任务的玩家」（`bi.java:1148-1152/5744`）；
  - `type=16` → 婚礼邀请名单（`bi.java:5744`）。
- 旧实现把 `player.equipment`（穿戴装备行）当玩家实体发出 → 好友窗显示装备名，
  且 `bM` 恒 0（全部显示「不在线」）。

### 修复
- `handleEquipment` 改按 `type` 取社交列表：
  - type=1 `social.listFriends`；type=2 `social.listEnemies`；
  - type=7 搜索：返回其他玩家（搜索条件位图 `f` 未建模，按页 20 条）；
  - type=10 相同任务 / type=16 婚礼邀请：没有对应数据模型 → 空列表（记录）；
- 每行 `bM = sessions.isOnline(p.id) ? 1 : 0`，其余字段用玩家真实数据
  （`nationWireOf` 补国家/官阶，`items.applyPartCode` 补造型）。
- 分页：客户端 `page` 0 基、20/页（窗口标题 `n*20+1 - n*20+2`）。

### 测试
- `protocol.test.js`：好友甲 + 好友乙（在线）+ 路人丙，
  `type=1` 只回好友 1 行、`bM bit0=1`、字节完全消费；`type=2` 回黑名单 1 人；
- 全量 **875 条（874 通过 + 1 PG 跳过，0 失败）**。

## 一百一十五、r=40 type=7 搜索条件位图 `f`

### 证据
- 请求 `ai.a(byte,byte,byte,byte,int) @ ai.java:1881-1884` 带
  `&f=<n2>`；type=7（`av.d(149/150)` 快速/按条件搜索）的 `n2` 是
  `av.a(byte[]) @ av.java:577-584` 把下拉框选择按位 OR 得到的位图；
- 位表 `av.aL @ av.java:1681`，标签 `av.aK @ av.java:1679`：
  | 组 | 选项 → 位 | 标签 |
  |---|---|---|
  | 0 | 在线 `0x100000` | `av.d(509)` 在线 |
  | 1 | `0x2` / `0x1` | 无 / 有（语义未定） |
  | 2 | 女 `0x8` / 男 `0x4` | `av.d(192/191)` |
  | 3 | `<10` `0x10` / 10-20 `0x20` / 20-30 `0x40` / 30+ `0x80` | `av.d(193-196)` |
  | 4 | Soldier `0x100` / Knight `0x200` / Wizard `0x400` / Hunter `0x800` / Shaman `0x1000` / Artificer `0x2000` | `av.A[1..6]` |
  | 5 | `0x8000` / `0x4000` | 无 / 有（语义未定） |
  | 6 | East `0x10000` / Nordic `0x20000` / Maya `0x40000` / Poseidon `0x80000` | `av.B[1..4]` |
- 职业位与 `bx.bu` 同源：客户端用 `av.d(av.A[bx.bu])` 显示职业
  （`bi.java:7632`），所以 `bx.bu = p.klass` = av.A 下标（1..6）。

### 修复
- `handleEquipment` type=7 解码 `f`：
  - 在线位 → `sessions.isOnline`；
  - 等级组 → `<10 / 10-20 / 20-30 / 30+`；
  - 职业组 → `0x100..0x2000` 映射 `klass 1..6`；
  - 其余组（性别、种族、无/有两组）**没有可证据化的字段映射**
    （gender 0/1 与「男/女」、race 与 East/Nordic… 的对应关系未在客户端常量里给出），
    保持不过滤并在此记录。

### 测试 / HTTP
- `protocol.test.js`：等级 35/12、职业 6/3、在线/离线组合，
  `f=0x80` 命中 30+、`f=0x20` 命中 10-20、`f=0x2000` 命中工匠、
  `f=0x100000|0x2000` 只回在线工匠；字节完全消费。
- 全量 **876 条（875 通过 + 1 PG 跳过，0 失败）**。

## 一百一十六、r=55 / r=108 行尾核对（无缺口）

- **r=55** 解析 `ai.C(byte[],Vector) @ ai.java:5561`：
  `[55][i16 status][i16 n] + n×(i32 bk, UTF bl, i32 bz)`；
  `rankRowsResponse` 正好发 `id / name / value`，与之一致
  （客户端第二列 `bx2.bz` @ `bi.java:9813`）。
- **r=108** 与 r=76 共用 `ai.d(byte[]) @ ai.java:4027`：
  行 = `bu` + `aj(i16) ak(UTF) al(u8) am(i16) an(UTF) ao(u8)
  ap(i16) aq(UTF) ar(u8) as/at/au(i32)`；
  `merchantListResponse` 逐字段一致（`u8 u` / `u8 n` 也对齐）。
  两者均无读取未接字段。

## 一百一十七、r=40 type=7 位图：性别 / 国籍 / 种族映射

### 证据
- 创角 `ai.x() @ ai.java:1973-1986`：`r=63&d=` 的字节序是
  `[0]=j[1]`（性别）、`[1]=j[0]`（种族）、`[2]=j[3]`（职业）、`[3]=j[2]`（造型）；
- 创角选项 `bi.l() @ bi.java:1909-1918`：
  - `aQ[0]=av.B`（`av.java:1611`：`{All, East, Nordic, Poseidon, Maya}`）→ `j[0]=race` 1..4；
  - `aQ[1]=av.D`（`av.java:1612`：`{男(191), 女(192)}`）→ `j[1]=gender` 0=男 / 1=女；
  - `aQ[3]=av.a(av.A)`（`av.java:1609`：All/Soldier/Knight/Wizard/Hunter/Shaman/Artificer）→ `j[3]=klass`；
- 搜索下拉标签 `bi.s(int) @ bi.java:10106-10124` + `av.aK @ av.java:1679`：
  - `av.d(588)`「性别」：女 `0x8` / 男 `0x4`（`av.aL[2]={0,8,4}`）；
  - `av.d(516)`「国籍」：无 `0x8000` / 有 `0x4000`（`av.aL[5]={0,32768,16384}`）；
  - `av.c(14)`「种族」：East `0x10000` / Nordic `0x20000` / Poseidon `0x80000` /
    Maya `0x40000`（`av.aL[6]={0,65536,131072,524288,262144}`，对应 `B[1..4]`）。
- 客户端自身不筛选，筛选只能由服务端做（同 §115）。

### 修复
- `handleEquipment` type=7 增加：
  - 性别：`0x8 → gender===1`、`0x4 → gender===0`；
  - 国籍：`0x8000 → 无 nationId`、`0x4000 → 有 nationId`；
  - 种族：`0x10000/0x20000/0x80000/0x40000 → race 1/2/3/4`（与 `av.B` 下标一致）。
- 仍未接线：`av.d(151)`「照片」组 `0x2/0x1`——本实现没有「自定义头像/照片」
  字段（造型只有 `face 0..3`），记录为无数据源。

### 测试 / HTTP
- `protocol.test.js`：女 East(gender1/race1)、男 Maya(gender0/race4)、国王（有国籍），
  `f=0x8` 只命中女、`f=0x4` 只命中男、`f=0x4000` 命中国王不命中无国籍者、
  `f=0x8000` 反向、`f=0x10000` 命中 East、`f=0x40000` 命中 Maya；
  并按 20/页逐页收集，避免全量测试角色数超过一页。
- 全量 **877 条（876 通过 + 1 PG 跳过，0 失败）**。

## 一百一十八、r=85 排序方向 level=1/3/4/5 接线

### 证据
- 排序菜单 `p(int) @ bi.java:8845-8858`（窗口 141）：
  - 第 0 项是「官阶 `av.t[av.aP]`」→ 打开窗口 142 选官阶（`bi.java:11973-11981`）；
  - 第 1–4 项是排序方向：
    1. "By the contribution from high to low"
    2. "The role of low level"
    3. "Posts from near to far"
    4. "Immigration from the new to the old time"
- 选择回调 `case 141 @ bi.java:11982-11997` 把方向写进 `av.aQ` 并请求 r=85：
  `1→aQ=3`、`2→aQ=1`、`3→aQ=4`、`4→aQ=5`；
- 显示端 `case 85 @ bi.java:7597-7648` 与 aQ 一致：
  - `aQ=3` 第二列表头 `av.d(412)`「国家贡献度」；
  - `aQ=4` 第二列表头 "Last Login"（`av.i(bz)+"Ago"`）；
  - `aQ=1/5` 保持「职业等级」列。
- 客户端**不本地排序**，返回顺序即显示顺序 → 必须服务端排序。

### 数据源与实现
| `level` | 方向 | 服务端排序键 |
|---|---|---|
| 1 | 等级从低到高 | `p.level` 升序 |
| 3 | 贡献从高到低 | `playerStats.nationContrib` 降序 |
| 4 | 最后登录由近到远 | `sessions.isOnline ? now : p.lastLoginAt` 降序（在线视为最新） |
| 5 | 入国时间由新到旧 | `p.createdAt` 降序 |
| 0/其他 | 默认 | 保持成员加入顺序 |

- 同分时用 `id` 升序保证稳定；
- 排序发生在 rank 过滤之后（先筛后排）。

### 测试
- `nation-overview.test.js`：国王 + 三名成员分别设置
  `level 1/5/20/10`、`nationContrib 0/1/9/5`、
  `lastLoginAt 1000/2000/4000/3000`、`createdAt 1000/2000/3000/4000`：
  - `level=1` → `[K,A,C,B]`（等级升序）；
  - `level=3` → `[B,C,A,K]`（贡献降序）；
  - `level=4` → `[B,C,A,K]`（最后登录由近到远）；
  - `level=5` → `[C,B,A,K]`（入国时间由新到旧）；
  - 模式 3 行尾 `bz=9` 与排序口径一致。
- 全量 **878 条（877 通过 + 1 PG 跳过，0 失败）**。

## 一百一十九、r=87/88/89/107/90 逐字段核对（结论 + r=90 回归）

### r=87 充值档位（`ai.D @ ai.java:5587`）
- `[87][i16 n] + n×(i32 value, UTF name)`；`attributeListResponse` 完全一致；
- 客户端 `case 87 @ bi.java:7666-7687` → 窗口 119；`value=-100` 为说明行，
  其它 value 打开 wappay 支付网关（§133）。

### r=88/89 文本消息（`ai.b/ai.c @ ai.java:4155/4170`）
- 两者逐字节相同：`[r][i16 status][UTF msg]`；`textMessageResponse` 一致；
- r=88 且 `m1=5` 时回邮件正文 + 附件摘要（`handleTextMessage`），其余回内容
  `text88/text89`；无未接字段。

### r=107 任务/成就（`ai.o @ ai.java:3750`）
- 富行（by2=1）：`a(i16) b(u8) c/d/e(UTF) f(u8) g(i32) h(UTF) i(u8)
  m/j/k/l(i32) n(UTF)`；短行（by2=0）：`a(i16) b(u8) n(UTF)`；
- `taskListResponse` 与之一致；
- 客户端使用点：
  - 列表 `bl.java:25-31`：`c`+`b`（等级）+ `f%`（`bm.a()`）；
  - 详情 `bl.java:76-150`：`d/e`（目标）、`m`（经验）、`j/k/l`（金/银/铜）、
    `g/h/i`（奖励物品与数量）、`n`（备注）；
- 服务端 `achievements.listRows` 已逐项赋值（`g=item.defId`、`h=item.name`、
  `i=count`、`m/j/k/l` 四币）；`titleRows` 只填 `a/b/n`，标题窗 `c(Vector)`
  只读 `n`（`bi.java:8912-8934`）→ 无缺口。

### r=90 世界地图（`ai.b @ ai.java:1770`）
- 行 `aj.a(dis) @ aj.java:20-31`：`c(i16) g(UTF) e(i16) f(i16) 2×丢弃 h(u8) i(u8)`；
- `aj.e/f` = 地图节点坐标（`cj.java:320-322`），`h/i` = 等级区间
  （`aj.a(int level) @ aj.java:33-40`，决定是否可进入）；
- 运行时 `world.js denormalizeV2` 已把内容 `map.world.x/y/levelMin/levelMax`
  平铺为 `mapX/mapY/levelMin/levelMax`，`handleMapSwitch` 读取正确；
- `aj.a`（short[][] 连线）客户端只用于画道路（`cj.java:309-317`）；
  内容里没有 portals/links（v2 地图 `portals` 均为空）→ **无数据源**，保持 0 条。
- 新增回归：`protocol.test.js` 的 r90 用例逐行断言
  `name/e/f/h/i` 与 `world.getMap(id)` 的 `name/mapX/mapY/levelMin/levelMax` 一致。

### 全量
- **878 条（877 通过 + 1 PG 跳过，0 失败）**。

## 一百二十、r=22 响应 `q` 回显物品 id（修复）+ r=93/95/28 核对

### r=22：`q` 不是占位
- 解析 `ai.f(byte[],StringBuffer) @ ai.java:4670-4715`：
  `[22][i16 status][i32 q][u8 action][i16 n][12B×n][u8 hasItem][bu?]`；
- 解析后对 action 2/3/4 调用 `ai.f(q, action)`（`ai.java:1224-1240`）：
  ```java
  for (cf cf2 : o) if (cf2.a == q) {
      cf2.s = action;
      if (action == 2 || action == 3) { cf2.m=n=o=p=q=0; cf2.g=-1; cf2.h=0; cf2.k=0; }
  }
  ```
  —— 用 `q` 在本地物品行里找 `cf.a == q` 并刷新状态/强化计数；
- 客户端请求 `ai.b(byte,int) @ ai.java:1994`：`r=22&pid=&op=<by2>&id=<物品 id>`，
  调用点传的都是物品 id（`bi.java:11649/14009/7308` 的 `cf.a`/`bu.l`）；
- 旧服务端 `itemOpResponse` 的 `q` 恒 0 → 找不到对应行，装备/卸下/使用后
  图标状态与强化计数不刷新。
- 修复：op=1/2/3/4 的响应 `q = 请求 id`。

### r=93 物品详情行（无缺口）
- `ai.a(Vector,byte[]) @ ai.java:6377`：`[93][i16 status][u8 标记][u8 n]
  + n×(bu + i32 ae + UTF 丢弃 + u8 aa + i32 ab/ac/ad)`；
- `itemDetailResponse` 逐字段一致（丢弃的 UTF 服务端发空串）。

### r=95 拍卖行（无缺口）
- `ai.G(byte[],Vector) @ ai.java:6458`：`[95][i16 status][u8 种类][u8 n]
  + n×(i32 a, i16 h/d, i32 e/f/g, 按种类 1~2 个 UTF)`；
- `auctionListResponse` 一致；c=物品名、b=卖家名、h=数量、d=需求、
  e/f/g=三币单价（`ao.f @ ao.java:136-183`）。

### r=28 确认框（无缺口）
- `ai.b(byte[]) @ ai.java:3901`：`[28][i16 status][UTF msg][u8 code]`，
  **msg 是无条件 readUTF**（在 status 判断之前）；
- `confirmResponse` 始终发 msg，即使空串；code 只由调用点按场景给 0/1/2。

### 测试
- `pvp.test.js`：穿/卸装备响应 `readInt32BE(3) == 10090`（请求 id）；
- 全量 **878 条（877 通过 + 1 PG 跳过，0 失败）**。

## 一百二十一、r=13 位段全量核对（18 个客户端 case 与服务端段一一对应）

### 客户端 case 表（`ai.n @ ai.java:5097-5385`）
`2,4,8,16,32,128,256,512,1024,2048,4096,8192,16384,32768,65536,131072,262144,524288`
（另有无 case 的 `0x1000000`；`0x2000000/0x4000000/0x8000000` 为农场/时间/忽略位）。

### 服务端 `MAP_SEGMENTS`（bit → type）
| bit | 值 | type | 结论 |
|---|---|---|---|
| 1 | 2 | player | 玩家实体，恒发（缺失会让 `v.s=ai.g` 为 null） |
| 2 | 4 | questflags | 1000B 任务位图，空块安全 |
| 3 | 8 | quests | 已接任务列表 |
| 4 | 16 | inventory | 背包（`ai.c`） |
| 8 | 256 | bx1 | 场景实体（`bx.a(dis,1)`） |
| 9 | 512 | bx2 | 名字/等级（`bx.a(dis,2)`），含同图其他玩家/佣兵 |
| 10 | 1024 | chat | 聊天泡泡（`ai.u`，2 字节打包文本） |
| 11/12 | 2048/4096 | co | 场景（两个 bit 共用解析） |
| 13/14 | 8192/16384 | ba1/ba2 | 地图物件 / 任务定义表 |
| 15 | 32768 | tex | `ai.f(dis)`：空段 `u8 0` → 返回 null，安全 |
| 16 | 65536 | stats | 属性表（空 = 0 条） |
| 17 | 131072 | entities | 怪物定义表 |
| 18 | 262144 | spx | 装饰帧 |
| 19 | 524288 | fra | 装饰贴图 |
| 20 | 0x100000 | res | 资源表 |
| 21 | 0x200000 | notice | 公告段 |
| 22 | 0x400000 | skill2 | 技能列表 |
| 23 | 0x800000 | timer | 计时器 |
| 24 | 0x1000000 | flag | flag 段 |
| 25 | 0x2000000 | farm | 农场段（普通地图回空，客户端 `aW=0`） |
| 26 | 0x4000000 | time | 时间（i32 0） |

### 客户端递进请求表 `bA = [256, 0x100000, 0x6008600, 262144, 524288]`
- `0x6008600 = 0x4000000(bit26) | 0x2000000(bit25) | 0x8000(bit15) | 0x400(bit10) | 0x200(bit9)`；
- 服务端增量分支 `mask = requested & 0x7FFFFFFC`，上述位都有对应 `MAP_SEGMENTS` 段，
  **不会出现「头里置位但没有载荷」的错位**；
- bit5(32)/bit7(128) 客户端有解析分支但递进表从不请求，服务端不发（无影响）；
- bit27(0x8000000) 客户端无 case，忽略。

### 结论
- r=13 各 bit 已一一对应，无未接字段；新增本清单以便后续位段改动时有对照表。

## 一百二十二、r=26 / r=30/36 / r=33 逐字段核对（无缺口）

### r=26 世界战争列表（`ai.c(byte[]) @ ai.java:3919`）
- 行 `p`：`a(i32) b(UTF) c(i64) d(UTF) e(UTF) f(u8) g(u8) h(UTF) i(UTF)
  j/k/l/m/n/o(i32×6) p/q(i16×2)`，尾部 `bc(i32)`；
- 明细窗 `ad.java:96-140` 读取：
  - `d` 争夺时间、`e` 报名截止、`h` 在线战场、`f-g` 等级限制、
    `a(false)` 备战费用（`p.java:27-45`：j/k/l 三币 + m/n/o 木/铁/石）、
    `i` 当前占领、`q/p` 可宣战数/总数；
- `social.warNationRows` 全部赋值：`d/e` 时间文本、`h` 战场名、`f/g=1/99`、
  `j=reserveGold`（k/l/m/n/o=0：银/铜/资源未建模）、`i` 占领国、`p/q` 计数；
- 尾部 `bc` = 我方国家数字 id（`social.nationNumId`）。
- 结论：无未接字段。

### r=30/36 战斗回合（`ai.m(byte[]) @ ai.java:4835`）
- `[head][round(u8)][bid(i32)][seconds(i16)][aA(u8)]`
  `+ ai.o`（`i16 n + n×12B + n×UTF`）`+ 1 字节 + ai.u`（`u8 n + …`）；
- `battleRoundResponse` 逐字段一致；`ai.o` 的标签数组长度与记录数相同；
- `aA=12` 时客户端提前返回 0，不会消费动作表；服务端用 5。
- 结论：无未接字段。

### r=33 战斗结算（`ai.h(byte[]) @ ai.java:5411`）
- `[33][i16 status][i32 丢弃][u8 by2][i16 s3][i32 exp][i32 gold]
  [i16 命令字节数 + bytes][ai.c 背包][u8 n5 + (n5>0 ? i16/i16/i32)][i32 n5...]`；
- `battleEndResponse` 一致：n5 标记 0 → 客户端跳过可选坐标块，再读 i32 0 跳过第二块；
- 命令块空数组 `ce.a(new byte[0])` 安全返回空列表。
- 结论：无未接字段。

### r=45/46 佣兵
- `ai.e @2262 → ai.a(dis,Vector)` 行字段（bk/ba/bj/bl/bv/bu/bt/bw/bz/by/
  U/V/aC/aD/i…/bz[]/aq[]）与 `bvEntity` 一一对应；
- `ai.d @2235` 与 `simplePlayerListResponse`（bk/bl/bu/bw）一致；
- `ai.c @2194` 与 `mercenaryDetailResponse` 一致。

## 一百二十三、r=24 图鉴详情 / r=56 排行分类（逐字段核对，无缺口）

### r=24 图鉴详情（`ai.t @ ai.java:4109` → `l.a(dis,by3,true) @ l.java:31`）
- by3=0（怪物）：
  `b(i16) d(UTF) k(u8 等级) c(u8 种类) e(UTF 描述) f(UTF) g(UTF) l(u8) i16 图片长度 + 图片`；
  `list24Response` 按此顺序发，图片长度固定 0（客户端 `s>0` 才 createImage）；
- by3=1（任务）：
  `b(i16) d(UTF) k(u8) c(u8) e(UTF) h(UTF 条件) i(UTF 奖励) j(UTF 位置/类型)`；
  `bestiary.detail` 全部赋值（h=目标、i=经验/金币/物品、j=讨伐/收集…）；
- `br.java` 详情窗读取点与上述字段一一对应；无未接字段。

### r=56 排行分类（`ai.e(byte[]) @ ai.java:4129`）
- `[56][i16 count][(u8 code, UTF name) × count]` → `ai.bs`（code）/`ai.br`（name）；
- `stringTableResponse(rankings.categoryEntries(), 56)` 结构一致；
- code 由内容定义（等级/战力/金币/竞技场），点击后原样作为 r=55 的 `type`，
  `rankings.rowsOf(code)` 按同一份 CATEGORIES 取排序键；
- 无未接字段。

### HTTP 实测（pid 24）
```text
r56 head=56 count=4 cats=[(1,等级榜),(2,战力榜),(3,金币榜),(4,竞技场榜)] consumed=54/54 OK
r24 monster: by3=0 d=荒野狼 k=2 c=0 l=1 img=0, f=掉落, g=出现地图, consumed=183/183 OK
r24 quest  : by3=1 d=初次狩猎 e=击败3只… h=数量3 目标… i=经验100 金币50 物品… j=讨伐, consumed=133/133 OK
```

### TASKS.md
- 从待审计移除 r=24、r=56；补入「已审计无缺口」表。

## 一百二十四、r=83 mode2/mode3 与 r=93/r=95 分页搜索（逐字段核对，无缺口）

### r=83 mode2 国家建筑（`ai.a(dis,bf) @ ai.java:3715`）
- L 行：`u8 slot, u8 type, u8 level, i32 remaining`；
- M 行：`u8 type, u8 level, i16 gold, i16 silver, i32 copper,
  i16 iron, i16 wood, i16 stone, i32 time, u8 reqType, u8 reqLevel`；
- `nationBuildingResponse` 逐字段一致；服务端按 `slot < 15` 过滤，
  与客户端 `ck.s = 15`（`ck.java:558`，r 数组 17 项但只显示前 15）一致；
- HTTP：`consumed 336/336`，M 共 15 行（51..68），L 为空（该国尚未建建筑）。

### r=83 mode3 国家文本（`ai.a(byte[],bf) @ ai.java:4960-4975`）
- 固定 5 个 UTF，写入 `bf.k[0..4]`（`bf.java:20/131-142`）；
- `nationTextResponse` 发 5 行：国名/首领/成员/公告/税率+入境费；
- HTTP：5 行全部读回，`consumed 116/116`。

### r=93 物品搜索/分页（`ai.a(Vector,byte[]) @ ai.java:6377`）
- 请求 `r=93&type=&value=&page=&psize=30&name=`（`ai.java:2558`）；
- type=1 我的寄售、type=2 名称搜索、type=3 四字节过滤（部位/品质/等级段/货币）；
- 分页 `start = page*30`；响应 status=1 → cg(46) 撤销窗、status=2 → cg(45) 购买窗；
- HTTP：type=2 page0 count=1、page1 count=0（分页切片生效）。

### r=95 拍卖/寄售分页（`ai.G @ ai.java:6458`）
- `[95][i16 status][u8 kind][u8 n] + n×(i32 a, i16 h, i16 d, i32 e/f/g,
  按 kind 1 或 2 个 UTF)`；
- `handleAuction` 按 kind 选列（0 全部/1 求购/2 拍卖），page×15 分页；
- HTTP：kind=0 page0 count=1、page1 count=0。

### TASKS.md
- 待审计移除 r=83 mode2/3、r=93/95；剩余 4 项：r=21、r=63–68、r=105、r=107。

## 一百二十五、r=21 工单/指令 与 r=105 农场三模式（核对结论）

### r=21（`ai.e(byte[],StringBuffer) @ ai.java:4638`）
- status<0：读 UTF 弹框；
- status≥0：`i16 n + n×12B` 命令块，`ce.c(vector)` 应用，追加 `av.d(500)`，返回 10
  → 客户端 `bi.java:7284-7294` 关窗并提示；
- 服务端：成功 `combatCommandResponse([])` = `[21][0][i16 0]`；失败 `[21][i16 -1][UTF]`；
- 请求 att 30B 由 `ai.a(cf) @ ai.java:1891` 生成：`l..q`（cf 的金/银/铜/附件等）
  + `g(u8) h(i32) k(u8)`；服务端解出金额/物品摘要写入工单正文；
- HTTP：`r21 msg="help" → head21 status0 count0 len5`；空 msg → `status -1 / 请填写内容`。
- 结论：无未接字段。

### r=105 status1/2/3（`ai.p(byte[],Vector) @ ai.java:3798`）
- status1：`u8 a,c,g + i32 seconds`（生产总览）+ 尾部 label/b/totalSeconds；
- status2：`csRecord`：a/c/b/p/s + 升级需求
  `t/u/v(w)/x(y)/B/z/A`（`cs.a(DataInputStream) @ cs.java:126-150`）；
- status3：详情 `c/b/a/g/h/i/k/j/l/丢弃/o/seconds/f/d/biE/biH`；
- 服务端 `farm.listRows/detailRow/timerRows` 逐字段一致：
  - `u = level×100`（与 `farm.upgrade` 扣点一致）、`v = level`、`w = 矿洞水晶`；
  - status3 `i=产物 defId`、`k=产物名`、`o=farm.points`、`f=kind.seconds`；
- 两处保持 0 的字段（已记录）：
  - `d`（标签 `av.d(1304)`「Harvest protection」）：本实现没有收获保护计时；
  - 建筑状态 `g=2`（建造中）：farm 建筑只有 idle/growing，没有建造中状态。
- HTTP：type2 `244/244`、type3 `54/54` 字节完全消费；type1 4 条。
- 结论：除上述无模型字段外全部接线。

### TASKS.md
- 待审计移除 r=21、r=105；剩余 2 项：r=63–68、r=107。

## 一百二十六、r=63–68 账号/登录与 r=107 分页/领取（逐字段核对，无缺口）

### r=63 创建角色（`ai.E @ ai.java:5688`）
- 成功：`[63][i16 0][i32 pid][UTF name][i32 bz][i32 bA][u8 look][u8 level]`；
- 失败：`[63][i16 code][UTF msg]`；客户端 status<0 直接弹文本；
- HTTP：未知账号 → `status=-105 账号不存在`；会话失效 → `-111`。

### r=64 删除角色（`ai.F @ ai.java:5723`）
- 成功 `[64][i16 0][i32 pid]`，客户端按 pid 从角色列表移除；
- 越权由守卫回 `-111 会话已失效`（HTTP 已验证）。

### r=65 主登录（`ai.j(byte[]) @ ai.java:4395`）
- status<0 → 弹错返回 8；status==0 → 客户端返回 11（进入场景）；
- 服务端 `ok(Buffer.alloc(0), 0, 65)`；HTTP `status=0 len=3`。

### r=66/67 登录上报（`ai.f(byte[]) @ ai.java:4206`）
- 成功走 loginFull 段；`-2`（/i…/c）与 `-45`（验证码）是原服手机登录分支；
- 本服登录走 r=60/r=65，r=66/67 的 -2/-45 分支无数据源，记录不实现。

### r=68 账号操作（`ai.h(byte[]) @ ai.java:4299`）
- `[68][u8 op][i16 status][UTF value]`；status<0 → 弹 UTF；
- op=1 账号名、op=2 角色名、op=4 密码；HTTP：`op=4 短密码 → -106 新密码至少 4 位`。

### r=107 分页/领取（`ai.o @ ai.java:3750`）
- 富行 by2=1 / 短行 by2=0；分页 `page×10`（客户端 psize=10）；
- 领取后 `achievements.listRows` 过滤已领取；
- HTTP：page0 count=6（id 1..6）、page1 count=0；`xachievereward 1 1` 后 count 6→5
  且 id=1 消失，字节消费 460/460 → 389/389。

### TASKS.md
- 待审计清单清空；无源项最终复核表已写入。

## 一百二十七、注册路由覆盖核对（67 个 r 全部有解析器对照）

用脚本比对 `server/src/index.js` 注册的 67 个 `register('rNN')` 与
`PROTOCOL.md`/`TASKS.md` 的覆盖记录，补齐此前未显式列出的 4 个窗口：

| 窗口 | 解析器 | 结构 |
|---|---|---|
| r=48 | `ai.i(byte[],Vector) @ ai.java:2433` | `[48][i16][u8 first][u8 n] + n×(i32,UTF,i32,UTF)`，`rankPairListResponse` 一致 |
| r=57 | `ai.i(byte[]) @ ai.java:4337` | `[57][i16 0][UTF bb][UTF 丢弃][UTF bc]`，`versionCheckResponse` 一致 |
| r=58 | `ai.v(byte[],Vector) @ ai.java:4370` | `[58][i16 status][bool,bool,UTF,UTF]`，`sessionCheckResponse` 一致 |
| r=81 | `ai.u(byte[],Vector) @ ai.java:4185` | status 位即条数 + n×bu，`itemUseResponse` 一致 |
| r=54 | `ai.g(byte[]) @ ai.java:4280` | `[54][i16 status][UTF au] + ai.d(dis)`（id/name/bz/bA/by/look/level/bf），`zoneLoginResponse` 一致 |
| r=59 | `ai.o(byte[]) @ ai.java:5611` | `[59][u8 count][(UTF name/addr/extra)]`，addr 不带 `http://`，`handleServerList` 一致 |

核对脚本结果：注册 67 个 r，未在文档中出现的数量 = 0。

## 一百二十八、r=80 查看玩家商店：没有摊位必须回空（修复）

### 证据
- 客户端「查看商店」/交易入口：
  - 自己：`ai.p(ai.g.bk)`（`bi.java:13260`）；
  - 他人：`ai.p(pid)`（`bi.java:16148` → 交易/摊位窗口 cg 10/13）；
- `ai.p(int) @ ai.java:1944`：`r=80&pid=&shop=<pid>&type=1`；
- 玩家摊位与 NPC 商店共用 r=80，服务端用「shop 是否内容商店」区分。

### 问题
旧逻辑：`seller = findPlayer(shop)`，只有 `seller.stall.items.length > 0` 才回摊位行；
否则继续走「按 shopId 在内容里找商店」→ 找不到就回当前地图的 `shopItems`。
因此查看一个**没有摆摊的玩家**时，窗口会显示并可以购买本地地图的 NPC 商品。

### 修复
- 先判断 `contentShop = 是否存在 shopItems.shopId === shop`：
  - 有内容商店 → 走 NPC 商店（即使 pid 撞号也以内容为准）；
  - 无内容商店且有该玩家 → 玩家商店：有摊位回摊位行，没有摊位回**空列表**（回显 shop id）；
- 自己的商店（shop === 自己 pid）仍回背包行 + 价格，保持不变。

### 测试 / HTTP
- `stall.test.js`：`shop=<无摊位玩家 pid>` → `count=0` 且回显该 pid；
- 全量 **879 条（878 通过 + 1 PG 跳过，0 失败）**。

## 一百二十九、r=93 type=3 分类过滤修正（刃/宝石/卡）

### 证据
- 过滤四字节 `value = [分类, 品质, 等级段, 货币]`，分类下标来自客户端
  `av.x`（`bi.java:1265-1310` 直接拿 `av.x` 做选项数组，`bu.e(int) @ bu.java:582`
  用同一个下标显示物品分类）；
- `av.x` 分类：11 盾、12/13/14 剑类（单手/双刃/双手）、15-17 斧、18-20 刀、
  21 长柄、22 弓、23 吹管、24 副手、25 法杖、26 坐骑、27 宠物、28 任务物品、
  29 战斗道具、30 道具、31 野外道具、32 时装、33 附魔卷轴、34 炼金/锻造材料、
  35 农场物品、36 枪械、37 返回。

### 修复
- 内容物品没有独立的分类字段（`type` 同时是客户端布局类型），只能用名称+槽位归类；
  补上内容里实际出现但旧正则漏掉的词：
  - 「天空之刃」→ 剑类（补 `刃` 到 12/13/14）；
  - 红/绿/蓝/紫宝石 → 材料（补 `宝石|宝珠|石` 到 34）；
  - 交易卡 → 道具（补 `卡` 到 30）；
  - 坐骑/宠物补 `马`/`宠物`。
- 「返回」(37) 继续恒 false。

### 测试 / HTTP
- `auction-in-game.test.js`：刃→12、头盔→2、护腕→4、护甲→3、宝石→34、
  药→30、卡→30、时装→32、返回→false；
- 全量 **880 条（879 通过 + 1 PG 跳过，0 失败）**。

## 一百三十、婚礼祝福、功能冒烟矩阵与无源结论

### 婚礼祝福（xhome_bless）
- 客户端 `bi.java:9273` 只发 `xhome_bless <weddingId>`，窗口只显示祝福人数
  （`wedding.js:390-400`）；没有属性/时限/道具字段，也没有读取点。
- 结论：只记录祝福数（当前实现），**不存在可证据化的「祝福限时增益」**；
  若后续原服数据/抓包给出效果字段再补。

### 功能冒烟矩阵（HTTP，pid 24，main 23a2d7e 容器）
| 入口 | 响应 |
|---|---|
| r=45 type 1/2/3/4 | head45 status0，len 5 / 7597 / 449 / 5 |
| r=46 type1 | head46 status0 len397 |
| r=47 竞技场 | head47 status0 len67 |
| r=51 type1 / r=52 | head51/52 status0 len37 |
| r=55 / r=56 | head55 len437 / head56 count4 len54 |
| r=83 type2 / type3 | 分别 336 / 116 字节 |
| r=84 / r=85 | len55 / len27 |
| r=93 搜索 | status2 len114 |
| r=95 拍卖 | head95 len48 |
| r=105 type1/2 | 64 / 244 |
| r=107 | count5 len389（已领 1 条后） |

- r=93 分类过滤 HTTP：全部/道具(30) 命中金创药 1 条；剑类(12)/材料(34)/头盔(2) 均 0 条。

### TASKS.md 无源项补充
- 婚礼祝福限时增益：无客户端字段/读取点，仅记录祝福数（无源）。

## 一百三十一、r=40 type=10/16 接线 + 婚礼邀请扣 10 金

### r=40 type=10「Find players with the task」（`bi.java:17800-17808`）
- 请求在标准 r=40 串后追加 `&arg=<任务 id>`；
- 服务端返回**其他玩家**中 `player.quests[arg].state !== 'available'`
  （已接/已完成/已领取）的角色，行仍是 bx 实体 + 在线位；
- 之前的实现把 type=10 当「无模型」回空，属于漏接。

### r=40 type=16 婚礼邀请名单（窗口 214，`bi.java:9754-9762`）
- 第二列由 `bx.B()`（bM bit0）决定：`Has invited` / `Invite`；
- 服务端返回好友列表，`bM bit0 = 是否已在当前婚礼 guests` 里；
- 之前回空 → 邀请窗口永远空白。

### 婚礼邀请费用（`bi.java:14681`）
- 客户端文案：「Issued invitations takes 10 gold.」；
- `wedding.invite` 现在扣 10 金（`WEDDING_INVITE_COST=10`，ref 带 wedding/target/时间），
  余额不足回 `insufficient_gold`；重复邀请返回 `duplicate` 不重复扣费。

### 测试 / HTTP
- `wedding.test.js`：邀请后 601→591，重复邀请仍 591；r=40 type=16 好友行 bM=1；
- `protocol.test.js`：type=10 只返回已接该任务的玩家；
- 全量 **881 条（880 通过 + 1 PG 跳过，0 失败）**。

## 一百三十二、r=47 比武大会 / xapplymatch 报名 / r=48 赛况（修正旧「对手列表」实现）

### 证据链
- **列表**：窗口码 43（bi.java:5790）→ `ai.A()` = `r=47&pid=` →
  `ai.j(byte[],Vector) @ ai.java:2468` 解析 aq 行；空列表时客户端弹
  「There are currently no contest」（bi.java:8065）。
- **aq 行字段**（顺序即协议）：
  `a(i32 赛事 id) b(u8 单/团) c(UTF 开赛时间) e(i16 等级上限) f(i16 人数上限)
   g/h/i(i32 报名费 金/银/铜) ——丢弃 i32—— j(UTF 冠军奖) k(i16 数量)
   ——丢弃 i32—— l(UTF 亚军奖) m(i16) ——丢弃 i32—— n(UTF 参与奖) o(i16)
   p(u8 在线人数) d(UTF 报名截止) q(i32 报名人数)`。
- **详情页**（`b.java:174-230`）逐字段读：`c`「Resorting to violence time」、
  `d`「Application deadline」、`p`「club online」、`e-10..e` 等级限制、
  `b` 单/团、`f` 人数上限、`q` 已报名、`g/h/i` 三项报名费、
  `j..o` 冠/亚/参与奖；奖项文案「1st place 40% of the total registration fee」
  「Second received 20% of the entry fee」。
- **报名**：窗口 200 确认 → `xapplymatch <aq.a>`（bi.java:11681）。
  全反编译树中 `xapplymatch` 只有这一处，参数是**赛事 id**。
- **观战**：「Watch resorting to violence will be fighting」→
  `ai.s(aq.a)` = `r=48&match=<赛事 id>`（bi.java:9003）；
  `ai.i @ ai.java:2433` 解析 `[48][i16 status][u8 轮次][u8 n]`
  + n×(i32 比赛 id, UTF 左方名, i32 右方 id, UTF 右方名)；
  `bh.java:21-46` 渲染「左方 Against 右方」，选中行把**比赛 id**回传。
- **看比赛**：选中行 → 窗口 202 → `r=35&tid=<比赛 id>`（bi.java:8960-8976）。

### 实现（server/src/contests.js）
- 每 10 级一档（上限 10/20/…/100，即客户端显示的 `e-10..e`，覆盖 1–100 级），
  报名费 `max(1, e/10)` 金，`:45` 截止报名，
  `:45–:15` 进行中，结束后发奖；状态存 `liveops.state.contests`（JSON/PG 同源）。
- `xapplymatch <赛事 id>`：校验赛事/截止/等级段（`max(1, e-10)..e`）/人数上限/重复报名，
  用 `economy.recordMoney` 一次性扣金/银/铜（不足整体失败）。
- 结算：报名费池冠军 40%、亚军 20%（客户端文案口径）；奖项名→内容库 defId
  发物品（内容库没有同名物品时只记 `missing`，不臆造 id）。
- 人数 <2：到截止时间全额退报名费；
- 旧版本落盘赛事（`schema` 不符）在无人报名时按当前档位原地升级，已报名则保留到结束。
- r=48：`match=<赛事 id>` → 轮次 1 + 对阵行；`rankPairListResponse` 复用。
- 旧 `arena.opponentsOf` 快照仍保留给 `resolveArenaTid` 的旧序号兼容路径。

### 无法证据化 / 明确取舍
- 客户端没有任何「赛程生成 / 胜负上报 / 观战快照」协议；对阵由服务端按报名顺序
  两两配对、按（等级, 竞技积分, 报名先后）判胜负（服务端自有规则）。
- `r=35&tid=<比赛 id>` 在客户端只接受**战斗开始包**（ai.z），没有观众视角包；
  目前该 tid 落到普通战斗回退，未伪造观战数据（记录为无源）。

### 测试
- 新增 `server/test/contests.test.js` 6 条：aq 列表字段、报名扣费/重复/等级、
  1v1 结算 40%/20%+参与奖、人数不足退款、r=48 对阵解析、比赛 id 反查。
- 全量 **887 条（886 通过 + 1 PG 跳过，0 失败）**。

## 一百三十三、r=87 充值档位（修正旧的「属性面板」语义）

### 证据
- 「充值」菜单（av.d(0)）展开 `av.H = {752 Gold recharge, 753 Silver recharge,
  143 金→银, 144 金→铜, 145 银→铜, 927 Top-Mail}`（av.java:1616）。
- 「Gold recharge」→ `u(0,0)`、「Silver recharge」→ `u(1,0)`（bi.java:13306-13309）；
  `u(type,rmb)` @ bi.java:19609-19620 → `ai.c(type,rmb)` =
  `r=87&pid=&rmb=&type=`（ai.java:2097-2103）。
- `ai.D @ ai.java:5587`：`[87][i16 n] + n×(i32 value, UTF name)`；
  `case 87 @ bi.java:7666-7687` 把它建成窗口 119。
- 窗口 119：`V @ bi.java:14868-14887`：
  - `value == -100` → 点击只弹 `name` 里 `\n` 之后的详情（bi.java:10142-10145）；
  - 其它 value → `G(value)` → `bw.a(ai.ac, ai.ad, ...)` 打开 wappay 支付网关。
- `ai.ac/ai.ad`（网关地址）来自本机 RecordStore `wappay_gil_api`
  或设备预置（av.java:860-900，bi.java:809），**服务端不参与**。

### 实现
- `server/src/recharge.js`：`rows(products, type)`：
  - 内容 `rechargeProducts = [{ id, type(0 金/1 银), name, desc }]` 有配置时按 type
    下发（name 用 `\n` 拼「标题 / 详情」）；
  - 未配置时回 `value=-100` 的说明行（「当前服务器未配置支付渠道」），
    不再把属性数值当商品 id。
- `handleRecharge` 接管 `r=87`；`handleAttributes` 保留为内部工具/测试。

### 无法复刻（记录，不伪造）
- 实际支付与到账依赖外部 wappay 网关及设备端密钥，客户端协议没有
  支付回调、订单号或查询接口；服务端只能提供档位表。
- 兑换码是**客户端协议内**能力（窗口 9 → `xcoupon`，bi.java:4066），服务端已实现
  （金币/物品/次数/过期/每人一次）；只有「外部充值到账」没有客户端回调协议。
- 测试：`recharge.test.js` 4 条（-100 说明行、内容档位、按 type 过滤、报文消费）。


## 一百三十四、商店三段价 + 材料，拍卖 op=3 求购供货（部分成交）

### 商店（r=76/108 cb 行、r=80 商品行）
- 客户端证据：`ai.java:4027-4062` 的 cb 行尾部是
  `(i16 aj, UTF ak, i8 al) ×3` + `i32 as/at/au`；
  `ce.java:1419-1445`（ce type15 e=6）逐项校验并本地扣减：
  金 `as`、银 `at`、铜 `au`，材料 `aj/al`、`am/ao`、`ap/ar`。
- 服务端：
  - `shop.pricesOf` 读取 `as/at/au`（金币回退 `v1/price`；`v2/v3` 是
    r=80 商品行字段，**不是**银/铜价，不能混用）；
  - `shop.materialsOf` 读取三组材料；
  - `shop.buy` 先校验材料，再 `recordMoney` 一次扣金/银/铜（任一不足整体失败），
    最后扣材料，返回 `silverPaid/copperPaid/materials`；
  - r=76 列表把三段价与材料 id/名/数量下发给客户端；
    r=80 保持 `v1=金价、v2=0、v3=农场点`（ai.java:4745-4753）。

### 拍卖 r=94 op=3（求购供货，不是买挂单）
- 客户端证据：窗口 88 是**求购单列表**（`bi.java:8280-8312`，
  空列表提示「No purchase orders for the item.」）；
  菜单 `av.d(829)`=Sell items → 数量框（上限 = min(背包数量, 求购剩余)）
  → `ai.d(3, au.a, cnt)` + `&pos=<背包槽>`（`bi.java:2803-2810`）。
- `au.a` 是求购单 id；买挂单是 op=1（`av.d(1)`，bi.java:15891）。
- 新增 `auction.fulfillOrder`：按 `cnt` 部分成交，成交价
  `floor(order.price × qty / order.count)`，扣 5% 税后给卖家；
  买家收到物品；订单剩余数量/托管继续挂着，最后一件成交后 `filled`。
- 自动撮合（上架 × 求购）仍是整单匹配，避免托管拆分口径不一致；
  手动供货（客户端明确发数量）支持部分成交。

### 测试
- `shop-merchant.test.js`：r76 尾部 as/at/au、三币一次扣 + 材料消耗、
  银币不足/材料不足整体失败；
- `auction-in-game.test.js`：op=3 供 1 件 → 订单剩 1 件（价 100）→ 再供 1 件成交；
  op=1 买挂单仍正常；
- 全量 **896 条（895 通过 + 1 PG 跳过，0 失败）**。

## 一百三十五、端到端串行回归（国战 / 农场偷菜 / 竞技结算 / 公会）

单点测试都过不代表串起来不断；本轮把客户端真实命令链按顺序跑通，
并固化成 `server/test/e2e-flows.test.js`（4 条）。

### 国战：宣战 → 时间推进 → 自动结算
- 入口：`xjoinworldwar <国家数字 id> <日期>`（bi.java:1086）→ `social.declareWar`；
- 时间线 `WAR_PREP_MS=24h`、`WAR_BATTLE_MS=1h`，`advanceWars(now)` 到
  `battleEndsAt` 之后按国力（国库 + 成员×100）判胜负；
- HTTP 实测（pid 24 攻 / pid 1000 守，储备 0）：
  - 双方各贡金 1000 / 500 → 国力 1120 / 600；
  - 宣战后 `GET /api/nations/wars` → `state=prep`；
  - `GET /api/nations/wars?now=<created+25h+1s>` → `state=settled`，
    `winner=攻方`，`report.spoils=100`（守方国库 20%）、`payout=100`，
    `captured` 记录王城据点易主；
  - 胜方国库 1020 → 1120（+100）。
- 客户端展示：`r=83 type=1` 在未结算时带 `war {opponent, minutes, reserve}`，
  结算后不再显示（`nation.war.state=settled`）。

### 农场偷菜：成熟 → 进农场 → 偷
- 证据：`xfarmproduce` / `xfarmsteal <slot>`（bi.java:8893/8895），
  进入农场 `ce type4 e=10 f=10 m=0x20000000|pid`（bi.java:19201）；
- HTTP 实测（pid 1000 农场）：
  - `xfarmproduce 0 1` → r=105 type3 详情 `growing=1, seconds=26`；
  - 轮询到 `growing=1, seconds=0`；
  - 访客 `d=` 队列（head=24, type4, m=0x200003E8, e/f=10）→ `xfarmsteal 0`；
  - 再看详情：`growing=0`，产物名 `凝神丹`（20002）——偷菜成功。
- 守卫：客户端成本 t.a=1000/3000/5000/10000 农场点（t.java:64），
  当前收获 +1 点，HTTP 账号点数不足无法走「雇守卫成功」；
  该分支由 `farm-minigame.test.js` 覆盖（先打空守卫 HP 再偷）。

### 竞技场：配对 → 开战 → 结算
- `xapplymatch <非赛事 id>` 仍走旧竞技队列（赛事 id 走 §132）；
- HTTP 实测：24/1000 先后报名 → 第二人 `matched=true`；
  `r=35&tid=对方` 返回 `head=35, mode=2, bid`；
  `r=33&bs=2&bid=` 结算后 `/api/arena` 积分 **10/2 → 12/12**（负 +2、胜 +10）。

### 公会：创建 → 加入 → 捐献 → 科技 → 仓库
- HTTP 实测：
  - `POST /api/guilds/create`（24）、`/join`（1000）→ members `[24,1000]`；
  - 成员 1000 捐 500 → funds 610、contribution 510；
  - 会长 24 研究 `attack` L1 → funds 110、contribution 90、
    `tech.attack=1`、`bonus=0.01`（成员研究返回 `no_permission`，权限符合预期）；
  - 仓库存 2 取 1：`warehouse=[{defId:20001,count:1}]`。
- `e2e-flows.test.js` 覆盖同样的四条链路（含农场 `no_farm_visit` 拒绝）。

### 测试
- 新增 `server/test/e2e-flows.test.js`（4 条）；全量 **900 条
  （899 通过 + 1 PG 跳过，0 失败）**。

## 一百三十六、r=84 国家列表 / r=85 申请人 / r=88·r=89 国战宣战与应战

### r=84 = 国家列表（不是成员/申请）
- 请求 `r=84&pid=&cid=&page=&type=&blg=&name=`（ai.java:2112）；
- 响应 `ai.a @ ai.java:5002`：`[84][i16 n] + n×(a i32,b UTF,i i32,e/f/g i32)
  + u8 n2 + u8 by2 + i32 B/C/z/A`；
- 行语义（窗口 93 标题 av.d(82)「国家列表」）：
  - `a` = 国家数字 id（客户端与 `ai.g.bG` 比较高亮）；
  - `b` = 国名；`i` = 第二列：type 1/3 = 国力，type 2 = 所选建筑等级，
    type 4 = 战功（av.d(711) Beat number）；`e/f/g` 客户端不读；
  - `n2` = 列表类型（2 → 客户端用 `ck.a(by2)+级` 作列名），
    `by2` = type 2 的建筑筛选 id；
  - `B/C` = 自己国库金/银（宣战输入框上限），`z/A` = 最低储备（配 0）。
- 类型（`av.G={2,3,4,1,5}` + `av.F` 筛选项）：1 国力、2 建筑、
  3 最新、4 战功、5 名称；20/页。

### r=85 申请人 = bI 7
- `nation.applicants` 以 `bI=7`（av.t「For new national」）出现在成员列表；
- `rank=7` 只列申请人；`rank=0`（All）成员 + 申请人；
- 客户端「批准申请」把 bI 7→1 并发 `xcountryaccept <pid>`（bi.java:17896-17905）。

### r=88 宣战（带储备金）
- `ai.a(int,int,int) @ ai.java:1648`：`r=88&pid=&df=<国家数字 id>&m1=<金>&m2=<银>`
  （窗口 125 确认，bi.java:2959-2961；df = bf.a）；
- 服务端：`df>0` → `social.declareWar(actor, nationByNumId(df).id, m1, {reserveSilver:m2})`；
  `df=0` 仍是邮箱/GM/系统消息（原 m1=5 邮件分支不变）。
- 宣战即从攻方国库扣储备金/银；失败回文案（未建国/非国王/同国/已交战/国库不足）。

### r=89 守方应战（支付同额储备）
- `ai.m(int) @ ai.java:1642`：`r=89&pid=&war=<warId>`（窗口 126 确认，bi.java:18064-18065）；
- 服务端 `social.acceptWarDemand`：校验防守方 + 国王、扣同额金/银，
  `war.defenderPaid=true`；重复应战幂等。

### 结算（客户端文案 1187/1200）
- 攻方胜：返还自己储备 R + 守方已付 R（双倍）；守方未付 →
  抢败方国库 **5%** + 随机拆 1 座建筑；
- 守方胜：拿攻方全部储备为赔款，自己付过的储备退回；
- `war.report` 增补 `reserveSilver/defenderPaid/defenderReserveGold/
  defenderReserveSilver/payoutGold/payoutSilver/spoilsGold/spoilsSilver/
  buildingRemoved`；旧 `payout/spoils` 保留金币口径。
- 修正：此前「败方国库 20%」与客户端文案不符，已改为 5%（未付储备时）。

### HTTP 实测（main 重建后）
```text
r84 rows 4 n2=1 tail B/C=1120/0 z/A=0/0
own row (numId 5, 国力 1220, wins 2, members 1, treasury 1120)
r88 df=4 m1=100 → msg "…宣战（储备 100 金）"；war prep reserveGold=100
r89 war=<id> → defenderPaid=true, defenderReserveGold=100
auto settle → winner=攻方, payoutGold=200, spoilsGold=0, buildingRemoved=null
r85 all  = [(24,bI=4), (1,bI=7)]；rank=7 = [(1,bI=7)]
```

### 测试
- `war-demand.test.js` 4 条：88/89 全链路、未付 5%+拆建筑、守方胜赔款、失败分支；
- `nation-overview.test.js`：r=84 国家列表/战功、r=85 申请人 bI=7；
- `e2e-flows.test.js` / `war-settle.test.js` 按 5% 规则更新；
- 全量 **905 条（904 通过 + 1 PG 跳过，0 失败）**。

## 一百三十七、r=83 mode1 恒 0 字段逐个复核（客户端读取点 vs 数据源）

`ai.a(byte[],bf) @ ai.java:4918` 的 mode1 字段，按 `bi.java:6650-6698`
（窗口标题 `av.d(381)`）与 `ck.q` 标签顺序逐项核对：

| stringArray | 标签 | bf 字段 | 服务端 | 结论 |
|---|---|---|---|---|
| 0 | Emperor | E | leaderName | ✔ |
| 1 | National power | c(i16) | nationPower | ✔ |
| 2 | National level | D(u8) | `n.level || 1` | **只读无源**：客户端显示，服务端没有国家升级/等级写入点（见下） |
| 3 | Population | d(i32) | members.length | ✔ |
| 4 | 国家公告 | k[0] | message | ✔ |
| 5 | State of war | `bf.e()` | war 状态 | ✔ |
| 6 | 国家创建时间 | `bf.f()` | createdAt(N) | ✔ |
| 7 | Hostile | o | war.opponentName | ✔ |
| 8 | National War Time | `bf.a()` | war.minutes(p) | ✔ |
| 9 | National Front | q | battlefield | ✔ |
| 10 | Tax rate | C | taxRate×100 | ✔ |
| 11 | Entry fee | `bf.a(false,false)` = e/f/g | e=enterFee，f/g=0 | 客户端读三币；**只有 `xcountrymodify enterFee <金>` 一个输入**，银/铜无设置入口 → 0 |
| 12-16 | General | F..J | officers[0..4] | ✔ |
| 17 | 声望值 | t | `n.rep` | **只读无源**：客户端显示，服务端没有声望写入公式/入口 |
| 18-20 | 国库金/银/铜 | u/v/w | treasury/silver/copper | ✔ |
| 21-23 | 木材/铁矿/石材 | x/y/z | resources | ✔（贡献接口明确不支持资源，保持 0） |
| 24 | Beat number | A | wins | ✔ |
| 25 | Number of defeat | B | losses | ✔ |
| 26 | Creator | K | leaderName | ✔（建国者=首任国王） |

### 结论
- **t（声望值）**：客户端有读取点，但全客户端没有声望公式/写入接口；
  服务端 `n.rep` 也无写入点 → 保持 0，记录为无源。
- **D（国家等级）**：客户端有读取点；`xcountryupgraderank` 改的是成员官阶，
  `xcountrybuild/upgrade` 改建筑等级，没有任何「国家等级」升级动作 → 保持 1。
- **e/f/g（入境费）**：三币一起显示；客户端命令只允许设置一个金额
  （`xcountrymodify enterFee`），按金币解释，银/铜恒 0。
- 其余字段均有真实来源；与 §106 的旧结论一致并补齐逐字段证据。

## 一百三十八、心跳命令块压缩流修复 + xcountryaccept 回写国家

### 1. 心跳命令块必须是 ce.d 压缩流（真实 bug）
- 客户端 `ai.k @ ai.java:4432`：读 `[u8 12][i32 tick][bx[]][i16 len][bytes]`
  → `ce.a(bytes)`；`ce.a @ ce.java:262-282` 对每个 `[u8 块长度]` 调 `ce.d`
  解压（`ce.d @ ce.java:226`：4 字节共享 l + `[type][bytes5..11]`）。
- 任务/背包 builder（`ceMissionCommand`/`ceMissionProgress`/`ceBagAdd`）返回的是
  **12 字节记录**（type 在 [0]），旧实现直接塞进心跳 → 客户端把 type 当 l 高位，
  任务接取/进度/加物品命令全部丢失。
- 修复：新增 `compressCeRecord(record)`（ce.c 的 JS 实现），`missionChunks`
  统一压缩后再拼块；type1/2 走 0xE0/0xF0|e 单字节。
- 回归：`heartbeat-cmd-codec.test.js` 3 条（任务/进度/背包；裸记录对照；
  type1/2 压缩），并把 mission/bag/nationInvite 测试改为按压缩流解码。
- HTTP（重建后，pid 24）：
  - 接任务 1005 → 下一次 r=12 解出 `{type:12,l:24,m:2,e:82,i:1005}`；
  - 公会仓库存 2 取 1 → 下一次 r=12 解出 `{type:14,l:24,m:20001,e:1,f:1}`。

### 2. xcountryaccept 批准后回写申请人 nationId
- 客户端「批准申请」只发 `xcountryaccept <pid>`（bi.java:17896-17905）。
- 旧 `social.approveNation` 只改 `nation.members/memberRanks`，**没有把
  nationId 写回申请人角色** → 申请人 r=83/85 仍被当成「无国家」。
- 修复：`approveNation(..., { targetPlayer })` 设置 `targetPlayer.nationId`；
  `xcountryaccept` 用 deps.resolvePlayer 传入目标。
- HTTP（pid 24 批准 pid 1）：
  - r=85 `rank=7` → count 0（申请队列清空）；
  - r=85 `rank=0` → `[(24,bI=4),(1,bI=1)]`；
  - `/api/nations` 成员包含 `24,1`。

### 3. r=83 mode1 字段复核
见 §137：`t`（声望）、`D`（国家等级）为「客户端有读取点但无数据源」；
`e/f/g`（入境费）只有 `enterFee` 一个设置入口，银/铜恒 0；其余字段均有来源。

## 一百三十九、客户端 x 命令全量对照 / 兑换码到账 / r=105 d 与状态 2 取证

### 1. 客户端 x 命令全量对照
从 `game-strings.json`（t4）与 `decompiled/*.java` 字面量提取到 94 条 `x*`：
- **服务端→客户端推送**（不是请求）：`xalter*`（含 `xalterphoto/xalter_weather/xalter_store_id` 等）、
  `xreset`、`xfullupdate`、`xenter*`、`xnewtopic`、`xenter_farm`
  （bi.java:19216-19228 / 19503 / 19540；push.js:10/99 的白名单）；
- **客户端→服务端请求**：其余命令，全部在 `xcommands.js` 有 `case`；
  新增 `xcommands-coverage.test.js` 用 67 条真实命令逐条断言 `handled=true`，
  未知命令返回 `unknown_command`（handled=true，避免落进聊天广播）。
- 结论：不存在「客户端发了、服务端没有路由」的 x 命令；未实现只可能出现在
  命令内部语义，已由各玩法测试覆盖。

### 2. 充值/兑换码
- 客户端充值（r=87 档位）只把商品 id 交给设备上的 wappay 网关
  （`ai.ac/ai.ad` 来自 RecordStore，§133）；**没有任何支付回调/订单查询协议**，
  因此「支付成功 → 到账」无法由游戏服复刻（已记录为外部依赖）。
- 客户端**有**兑换码入口：窗口 9 输入 → `bi.e("xcoupon " + code)`（bi.java:4066）；
  服务端 `xcoupon` 已实现：校验存在/过期/次数/每人一次，发金币+物品并落
  `redeemedCoupons`；后台 `/api/admin/coupon` 创建。
- HTTP 实测（pid 24，创建 `RECHARGE……` 500 金 + 金创药×2，maxUses=1）：
  - 第一次 `xcoupon <code>`：金币 397 → 897（+500）；
  - 第二次：金币不变（`already_used`/`used_up`）。
- 结论：**兑换码到账 = 已复刻**；外部充值到账 = 无客户端协议，跳过。

### 3. r=105 `d`（Harvest protection）与状态 2（建造中）
- 客户端字段：
  - `bn.java:12` 标签数组第 10 项 = `av.d(1304)`「Harvest protection」，
    值来自 `cs.g()`（cs.java:204）→ 直接返回 `cs.d`；
  - `cs.java:36-68` 状态显示：`g=0` 空闲（av.d(972)）、`g=1` 生产中
    （`e` 为完成时间，av.d(968)）、`g=2` 「建造中」（av.d(971)）。
- 客户端**没有任何命令/表单**能设置 `cs.d` 或把建筑置为 2：
  农场操作只有 `xfarmcreate/delete/produce/harvest/upgrade/guarder/steal`
  （bi.java:8893/8895/11854/11880/11928），升级请求没有时间/保护参数；
  `cs.d` 只在详情窗展示，`g=2` 只能由服务端在响应里给。
- 结论：两者都是**服务端自驱状态**，客户端不提供数值/时长来源；
  本实现没有「收获保护/建造计时」的原服数据，保持 `d=0`、状态只用 0/1。
  已加测试锁住 `detailRow.d === 0` 与 0/1 状态编码，避免未来误填假数据。

## 一百四十、服务端→客户端 CE builder 全量审计 + 剩余零字段核对

### 1. CE 推送 builder 压缩流审计（ce.a → ce.d）
心跳命令块 `[u8 块长度][ce.c 压缩流]`，压缩流 = `4B 共享 l + [type][bytes5..11]`
（type1/2 → `0xE0/0xF0|e`）。全部 builder 逐条解码验证：

| builder | type | 字段 | 测试 |
|---|---|---|---|
| `cePositionCommand` | 4 | l, m=0, e=gx, f=gy | `heartbeat-cmd-codec.test.js` |
| `ceTeamInviteCommand` | 37 | l=邀请者, m=被邀请者 | 同上 |
| `ceDuelInviteCommand` | 40 | l=发起者, m=目标 | 同上 |
| `ceNationInviteCommand` | 41 | l=邀请者, m=被邀请者 | 同上 |
| `ceHandshakeCommand` | 50 | l, m, e, i=组 | 同上 |
| `ceMissionCommand`→`compressCeRecord` | 12 | m=mask, e=82, i=quest | 同上 |
| `ceMissionProgress`→`compressCeRecord` | 12 | m=增量, e=99, i=target | 同上 |
| `ceBagAdd`→`compressCeRecord` | 14 | m=defId, e=1, f=count | 同上 |
| `heartbeatBattleResponse`（r=12 内联） | 50 | 同上 | 同上 |

结论：心跳路径只有这 8 类 builder，全部符合 `ce.d`；没有剩余裸 12B 记录。

### 2. 国战储备**银**字段接线（发现并修复）
- 客户端 `p.a()`（ad.java:14-18）把 `j/k/l` 显示成三币「War reserve」；
  `bf.r/s`（r=83 mode1）也是金/银储备（bi.java:18536-18555）。
- `declareWar(..., { reserveSilver })` 与 `acceptWarDemand` 已经存/扣银，
  但两处响应仍硬编码 0：
  - `warNationRows`（r=26）`k: 0`；
  - `warListRows`（r=25）`k: 0`；
  - `handleNationText`（r=83 mode1）`reserveSilver: 0`。
- 修复：全部改为 `war.reserveSilver`；测试在 `nation-overview.test.js`
  断言 `r=83 r/s = 300/40`、`r=26 p.j/p.k = 300/40`、`r=25 k = 40`。
- 客户端没有铜储备输入（r=88 只有 m1/m2），`l`/`o` 保持 0 合法。

### 3. 剩余零字段核对（有客户端读取点）
| 位置 | 字段 | 客户端读取 | 结论 |
|---|---|---|---|
| r=51 家园 | `e` 物品数量 / `g` 银 / `h` 铜 / `i` 升级剩余秒 | bt.java:45-53 显示三项费用+道具+时间；`i>0` 显示升级中 | 客户端升级命令无参数，原服费用/时长无来源；本实现只收金币、即时完成 → e/g/h/i=0；`c` 仅展示 |
| r=93 拍卖行 | `ac/ad` | bi.java:2769 编辑价格时作为银/铜价传入 r=92 sl | 客户端寄售只有三个价格输入框，但服务端只建模金币价 → 银/铜=0 |
| r=26/25 国战 | `m/n/o` 木/铁/石 | p.a(false) 追加显示 | 国战储备只支持金/银（r=88 m1/m2），资源无设置入口 → 0 |
| r=27 战况 | `c` 军力 | bi.java:6947-6954 第三列 | 无兵力模型，用战争储备金作代理（已注释） |
| r=41 角色详情 | 全部字段 | bv profile 窗 | 已核对：声望/贡献/胜负/杀敌/国家/官阶/配偶均有真实来源 |
| r=43 宠物详情 | 技能/属性 | bvDetailEntity | 技能列表由 pets.js 填充，属性来自宠物对象 |

上述零值均为「客户端有读取点、但没有客户端输入/原服数据来源」，
不是漏接；其余响应字段已逐项有来源。

## 一百四十一、r=30/36 战斗记录复核 + 世界状态（ce 18）补全 + 农场点受控发放

### 1. r=30/36 战斗动作记录 70/71（本轮补回归）
- 客户端 `ce.b` @ ce.java:2276-2293：
  - case 70 读 e/f/g/h/i/j/k；
  - case 71 读 e/f/g/h/i/j（不读 k）。
- 消费方 `bi.o(int,int)` @ bi.java:10839-10867：按 `ce.e < 10 ? 0 : 1` 分阵营，
  `ce.h` = 其后命中记录条数；`ab.a(ce,vector,n)` @ ab.java:348-470 把
  e=出手槽位、f=目标槽位、g=动作组（1/3/4）、i=动作 id、j/k 传给动画。
- `ab.a(ac,ce,byte[])` @ ab.java:530-531：`g & 0x7F` = 动作 id，
  `g >> 7 & 1` = 暴击位。`ce.i` = HP 变化（负=伤害）。
- 新增 `battle-round-wire.test.js` 用例：构造 70/71 记录经
  `battleRoundResponse`（r=30）下发，按客户端字段序解码并断言
  e/f/g/h/i/j/k、暴击位、标签一一对应、字节恰好消费完。

### 2. 世界状态 ce type18（此前完全缺失）
客户端支持地图状态图标，但服务端从未下发：
- 实体字段：ai.n @ ai.java:3395-3404
  `Y/Z/aa` = buff 状态/数值/分钟，`ac/ad/ae` = debuff；`ab/af = now + 分钟*60000`。
- 实时命令：ce.b @ ce.java:2214-2221 的 case 18 布局
  `[18][i32 实体 id][e=0 设置/1 清除][f=1 buff/2 debuff][g=状态 id][h=数值][i16 分钟]`；
  执行体 @ ce.java:1860-1890；图标绘制 @ v.java:335-340（`bv.e()` → U[2]，
  `Y/ac == 81` → U[3]）。
- 全量检索客户端：**没有任何构造 type18 的入口**，也没有申请状态的 x 命令
  → 状态只能由服务端主动下发，原服具体触发点（活动/GM/怪物）未留在客户端。
- 实现：
  - `server/src/worldStatus.js`：持久化 `player.worldStatus`，支持
    apply/clear/expire/queue/drain/entityFields；状态 1..127、时长 ≤1440 分钟。
  - `ceStatusCommand`（protocol.js）严格按 case 18 字段，并返回 **ce.d 压缩流**
    （`[l 4B][18][e][f][g][h][i16]`）；之前直接返回裸 12B 记录会被客户端
    当成 `l=0x12000000`，HTTP 实测心跳里解不出 type18，已修正并加断言。
  - `playerEntity` 下发 Y/Z/aa/ac/ad/ae（不再恒 0）；到期自愈。
  - `pushWorldStatus` 把事件排队给同图所有玩家（含自己）。
  - 后台 `/api/admin/status`（apply/clear，写审计）；这是唯一写入源。
  - 解毒草 20004（描述「恢复 80 点生命并解除中毒」）在 r=81 使用时清 debuff。
- 测试：`world-status.test.js` 6 条（编码/实体/过期/广播/解毒草），
  `heartbeat-cmd-codec.test.js` 增 type18 压缩流断言，`liveopsApi.test.js`
  增后台接口权限/应用/清除/审计断言。

### 3. 农场点受控发放（守卫真实路径不再靠测试注入）
- 客户端只有 `xfarmcreate/xfarmproduce/xfarmharvest/xfarmupgrade/xfarmguarder`，
  收获 +1 点/次，没有任何购买/充值农场点入口；守卫 1000 点起。
- 新增 `farm.grantPoints` 与后台 `/api/admin/farm/points`
  （正数、100 万封顶、写审计），这样守卫/升级可直接从运营发放的点数走真实命令。
- 测试：`farm-minigame.test.js`（发放/封顶/无农场/直接雇佣）、
  `liveopsApi.test.js`（权限/发放/负数拒绝/雇佣）。

### 4. 放行验证（本线容器 http://127.0.0.1:18790）
- 农场：`/api/admin/farm/points` +3000 → `r=12 msg=xfarmguarder 1`（UTF-16BE）
  → `/api/admin/player?pid=24`：`points 6005→5005`、`guard.type=1/初级守卫`；
- 世界状态：后台 apply buff `7/12/30`、debuff `8/3/10` →
  - r=12 心跳：`{type:18,l:24,clear:0,kind:1,state:7,value:12,minutes:30}` 与
    `{kind:2,state:8,value:3,minutes:10}`；
  - r=13 玩家实体：`Y/Z/aa = 7/12/30`、`ac/ad/ae = 8/3/10`；
  - 后台 clear → 心跳两条 `clear:1`（buff/debuff 各一）；
- 解毒草：后台发 20004 → `r=81&item=20004` → `worldStatus.debuff=null`，
  心跳收到 `clear:1,kind:2`。

## 一百四十二、r=90 连线 + r=92 上架回包 + 「照片」无源结论修正

### 1. r=90 世界地图连线（此前恒 0）
- 客户端解析：ai.b(byte[],Vector) @ ai.java:1770-1795：
  `ai.r` 读节点列表，`ai.s` @ ai.java:3597-3613 读 `i16 n + n×4×i16`。
- 绘制：bi.java:8117 把第 2 个元素存 `aj.a`；cj.java:309-316 把
  `[x1,y1,x2,y2]` 当**像素线段**画在节点坐标系里（与 aj.e/f 同空间）。
- 数据源：内容 `maps[].placements.portals[].targetMapId`
  （world.v2.json：1↔2、3↔2、3↔4、4↔5、5↔6、6↔7、7↔8 等）。
- 实现：`handleMapSwitch` 用两端地图 `world.x/y` 生成去重后的线段，
  `mapSwitchResponse` 增加 `extra.lines`；背景图 byte[] 无内容资源，保持 flag=0
  （避免用空图覆盖世界地图）。
- 测试：`protocol.test.js` r90 用例注入 1↔2 传送门后断言线段端点均为节点坐标、
  不重复、且字节恰好消费完。

### 2. r=92 确认回包：返回值 2 + 背包增量
- 客户端 ai.k @ ai.java:6333-6371：返回 `by2`；`by2 == 2` 时
  bi.java:8181-8187 刷新背包并关闭确认框；命令队列里 type14/e=9
  由 ce.java:1484（case 14 的 case 9）按 `g` 槽位、`f` 增量改数量。
- 实现：上架成功返回 `action=2` 且带 `ceBagDelta(pid, slot, -n)`
  （12B 记录 → ce.d 压缩流）；求购成功返回 `action=2`（不扣背包）。
  以前返回 0 且无命令：客户端背包里物品不消失、确认框不关闭，二次上架必失败。
- 测试：`auction-in-game.test.js` 解析 r=92 后断言 result=2、命令 type14/e=9/f=-3/g=真实槽位。

### 3. 「照片」结论修正（不是 r=40）
- 全量检索：游戏内「View Photos / Players Photos」（strings 982/985）
  是打开手机浏览器访问 `lkt/bbs/myalbum.do`（bi.java:16359-16366），
  **不走 J2ME 服务端协议**，不存在照片上传/列表请求。
- r=40 的真实类型（bi.java:9736-9800 + strings 71/72/1346/1347/16）：
  1=好友、2=黑名单、10=相同任务玩家、16=婚礼邀请；这些均已由
  `handlePlayerList`/好友/婚礼逻辑实现。
- 因此「r=40 照片组」从无源清单移除；照片属于外部 WAP，不纳入服务端复刻。

## 一百四十三、剩余「无源/折算」项穷尽核查（带行号）

### 1. r=83 `t` 声望 / `D` 国家等级
- 读取/展示：`bi.java:6664`（`stringArray[2] = bf.D`）、`bi.java:6684`
  （`stringArray[17] = bf.t`）；列名见 `ck.java:555`：index2=`av.d(703)`「National level」、
  index17=`av.d(410)`「声望值」。
- 请求：唯一构造器 `ai.d(int,int)` @ ai.java:2130-2133
  `r=83&type=&cid=&pid=` —— 不带等级/声望。
- 写入面：客户端命令表只有 `xcountryupgraderank/degraderank`（官阶）、
  `xcountryupgrade <slot>`（建筑），没有国家等级/国家声望命令（strings 353-373）。
- 结论：两字段只有读取点，没有客户端输入或服务端数据源；当前 `D=n.level||1`、
  `t=n.rep||0`，不会伪造数值。战功/战败走 `A/B`（真实 wins/losses）。

### 2. r=105 `d`（Harvest protection）与状态 2
- 读取：`ai.java:3840-3861` 的 r=105 模式3 顺序；
  `cs.java:206-208` `g()` 返回 `d`；显示位置 `bn.java:202/237`
  第 10 项标签 `av.d(1304)`「Harvest protection」。
- 请求：唯一构造器 `ai.b(byte,int,int)` @ ai.java:1594-1597
  `r=105&pid=&type=&pos=&tid=` —— 无时长/状态参数。
- 写入面：全部农场命令只有
  `xfarmproduce`（bi.java:8893，参数为槽位/工人/两个整型）、`xfarmharvest`
  （:8895）、`xfarmguarder`（:11854）、`xfarmsteal`（:11880）、
  `xfarmupgrade`（:11928/:11934）、`xfarmcreate`（:11948）、`xfarmdelete`（:12813）
  —— 没有任何「建造中/保护时长」输入。
- 结论：状态 2 与 `d` 无法由客户端触发；服务端保持 `d=0`、状态 0/1，
  并已有测试锁定（`farm-minigame`/`world-status` 之外见 PROTOCOL §140）。

### 3. r=93 `ac/ad` 银/铜价（折算而非漏接）
- 客户端：r=92 的 19 字节 `sl` 里带金/银/铜三段（`bi.java:2769` 附近构造），
  r=93 解析最后两个 i32 到 `bu.ac/ad`（`ai.java:6397-6398`），
  结果窗按三币种展示（`cg.java:126-132/696-697`）。
- 服务端：r=92 已读取三段并按 1 金=10 银=1000 铜折算成总金币价
  （`handlers.js handleAuctionConfirm`），挂单模型只有 `price`（金币）。
- 结论：这是**折算建模**，不是丢字段：挂单确实按总金币价成交；
  因此 r=93 回 `ac=0/ad=0` 与真实挂单数据一致。若以后要保留三币种原样结算，
  需要同时改购买/求购托管与卖家到账；当前行为已在测试中固定。

## 一百四十四、拍卖三币种挂单/结算（取代 §143 第 3 条的折算结论）

### 1. 客户端证据：三币种是「单价三分量」，不是总价
- 请求：`ai.a(byte,short,int,int,int,int)` @ ai.java:1264-1276 生成 19 字节
  `[u8][u16 数量][i32 金][i32 银][i32 铜][i32 物品]`；r=92 构造器
  `ai.a(String,byte)` @ ai.java:2547。
- 结果窗：r=93 解析 `bu.ab/ac/ad`（ai.java:6397-6398），
  `cg.java:126-132` 三币种显示、`cg.java:696-712` 购买确认分别比较
  `ai.g.J/K/L`，并把税加到银/铜（`av.b @ av.java:1482-1507`）。
- 税率：r=93 响应第 3 字节写入 `av.bv`（ai.java:6388），默认 3（av.java:1713）；
  服务端交易税 5% → 必须回 5。
- r=95 行：`ao.java:136-183` 第 3 列「单价」= `e/f/g` **单价三币种**；
  以前按「总价/数量」显示，多数量时会显示错。

### 2. 服务端实现
- 挂单：`auction.sell` 保存 `priceGold/priceSilver/priceCopper`（单价），
  r=93 回 `ab/ac/ad`，r=92 回包照旧 `action=2 + ce14 背包增量`。
- 购买：买家付 `单价×数量 + 税`，税 = 5% 的金银折银 + 5% 的铜
  （客户端同一公式，最小 1），卖家拿挂牌价全款；税入卖家国家银/铜国库。
  以前「买家只付金币、卖家被扣 5%」，与客户端确认窗不一致。
- 求购：托管 = 单价×数量 + 税（三币种）；供货按单价×数量结算，
  税在成交时入国库；未成交余额/撤销按三币种原路退回。
- 自动撮合：按托管覆盖「挂单价×数量 + 税」判断，差额三币种退回买家。
- 一口价（buyout）：同样由买家付税、卖家拿全款；竞价出价本身没有
  三币种/加税协议，到期结算保持金币净额。
- r=93 税率字节改为 5（此前误发搜索 type）。

### 3. 测试
- `auction-in-game.test.js`：三币种单价保存、r=93 `ac/ad` 回显、
  购买三币种+税扣款、卖家全款到账、r=95 单价列、求购托管/供货；
- `auction-order-match.test.js` / `liveops.test.js` / `liveops3.test.js`：
  固定价/一口价税由买家承担、卖家全款；竞价出价保持金币原行为；
- `protocol.test.js`：r=93 第 3 字节 = 5%。
- 全量 928 条（927 通过 + 1 PG 跳过，0 失败）。

### 4. HTTP 放行（本线容器，main `0d2112b` 重建后）
- 卖家 pid1000 上架 1×金创药，单价 `1 金 / 2 银 / 3 铜`：
  `r=92&pid=1000&type=1&sl=<19B>` → `/api/auction` 行
  `{id:9, price:1, priceGold:1, priceSilver:2, priceCopper:3, count:1}`；
- r=93（买家 pid24）`type=2&name=金创药`：`tax%=5`、rows=3，
  行内存在 `ab/ac/ad = 1/2/3` 的连续 i32；
- r=94 `op=1&mid=9` → head=94/status=0/action=1：
  - 买家 pid24：金 1000→999、银 110→107（2+1 税）、铜 2002→1998（3+1 税）；
  - 卖家 pid1000：金 +1、银 +2、铜 +3（拿挂牌价全款）。

## 一百四十五、全路由 / 字段 / 无源项最终审计清单

### 1. 路由覆盖（客户端字面量 vs 服务端注册）
统计方法：
```
client routes = 反编译所有文件里 "r=<数字> 的字面量
server routes = server/src/index.js 的 register('rNN', ...)
```
结果：
- 客户端字面量 **65** 条，全部在服务端注册（missing = 0）；
- 服务端注册 **67** 条，多出的 `r=33`（战斗结算）和 `r=79`（技能详情）
  是客户端用 `"r=" + n` 动态拼的，不在字面量里 —— 两条都有真实请求构造
  （ai.h(byte[],StringBuffer) @ ai.java:5411 / ai.c @ ai.java:2824）；
- 每个注册函数都有协议解析器与字段对照，索引见 PROTOCOL §1–§144；
- `server/test/route-coverage.test.js` 自动比对反编译字面量与注册表，防止回归。

### 2. x 命令覆盖
统计方法：反编译里 `"x...` 字面量 vs `xcommands.js` 的 `case '...'`。
- 客户端**发出**的 x 命令 63 条，全部有 case（missing = 0）；
- 另外 17 条 `xalter*/xenter_farm/xnewtopic` 是**服务端→客户端**的通知前缀
  （bi.java:19213 起 `string.startsWith("xalter")`、:19228 `xnewtopic`、
  :19503 `xenter_farm`），不是客户端请求，不需要 case；
- 服务端 case 共 77 条（含别名/后台扩展），覆盖客户端全部请求。

### 3. 字段审计结论（`route-coverage.test.js` 锁定路由/x 命令）
- r=12/13/30/36 等所有 builder 均有逐字段证据与回归（见 §138–§142）；
- 「存储字段 → 响应是否接线」扫描出的漏发已修复：reserveSilver、
  ce18 状态、r90 连线、r92 背包增量、r93 三币种/税率、r95 单价；
- 零值字段均已核对到「客户端读取点 + 无输入/无数据源」或「按客户端公式折算」。

### 4. 最终不可复刻 / 无源项（逐条证据）
| 项 | 客户端证据 | 为什么无法复刻 |
|---|---|---|
| 外部 wappay 充值到账 | 充值档位 r=87 只展示（ai.D @ ai.java:5587）；支付跳外部 WAP，客户端没有「支付成功回调」请求构造 | 到账由外部支付系统回调，J2ME 协议里没有该报文；兑换码/后台补发已实现并验证 |
| r=83 `t` 声望 / `D` 国家等级 | 读点 bi.java:6664/6684、列名 ck.java:555；写入点只有解析器 ai.java:4939/4952 | **已实现（§146）**：持久化 level/rep + 后台 meta 写入口，r=83 下发 |
| r=105 `d` / 状态 2 | 读点 ai.java:3840-3861、cs.java:206、bn.java:202/237；状态文案 cs.java:51-72 | **已实现（§146）**：状态 2=成熟可收获；d=守卫剩余秒 |
| 照片（View Photos） | bi.java:16359-16366 打开 `lkt/bbs/myalbum.do` | 走手机浏览器/WAP，不属于 J2ME 服务端协议；不是 r=40（r=40 是好友/黑名单/同任务/婚礼邀请） |
| r=90 世界地图背景图 | ai.b @ ai.java:1781-1795 的 byte[2]/byte[3] | **已实现（§146）**：服务端生成 720×480 PNG 背景 + 24×24 图标随 extra 下发 |

## 一百四十六、r83 D/t、r105 状态/d、r90 背景、竞拍税一致化（取代 §143/§145 对应结论）

### 1. r=83 `D`（National level）/`t`（声望值）—— 穷尽写入路径 + 数据驱动实现
静态穷尽（全 `decompiled/*.java`）：
- `bf.D`：唯一赋值 `ai.java:4952`（r=83 解析器 `bf2.D = readByte()`），
  唯一读取 `bi.java:6664`（总览第 3 行，列名 `ck.java:555` 的 `av.d(703)`）；
- `bf.t`：唯一赋值 `ai.java:4939`（`bf2.t = readInt()`），
  唯一读取 `bi.java:6684`（第 18 行，列名 `av.d(410)`「声望值」）；
- 客户端命令表（strings 353-373）只有 `xcountryupgraderank/degraderank`（官阶）、
  `xcountryupgrade <建筑槽>`（建筑），没有国家等级/国家声望写入；
- r=83 唯一请求构造 `ai.d(int,int)` @ ai.java:2130-2133 只带 `type/cid/pid`。
结论：客户端只读，服务端必须提供数据；原服事件来源未留在客户端。
实现：`nation.level`（1..255，默认 1）与 `nation.rep`（>=0，默认 0）持久化，
`syncNation` 收敛越界；r=83 直接下发；新增唯一写入口
`POST /api/admin/nation/meta {nationId, level?, rep?}`（写审计）。
测试：`nation-overview.test.js`（默认 1/0、设置 6/1234 后 r83 D/t、越界收敛）、
`liveopsApi.test.js`（权限/审计）。

### 2. r=105 `g` 状态 2 与 `d`（Harvest protection）
- `cs.java:51-72` 状态文案：0=Idle（972）、1=生产倒计时（968）、
  2=Has been harvested（971）；以前成熟后仍发 1。
- `cs.java:206-208` `g()` 返回 `d`；`bn.java:202/237` 第 10 行标签
  `av.d(1304)`「Harvest protection」；字符串 1295：「雇佣守卫后 24 小时内农场受保护」。
- 实现：`farm.statusOf` 返回 0/1/2（growing 且剩余 0 → 2）；
  `detailRow.d` = 守卫剩余秒数（`guard.expiresAt - now`，无守卫 0）。
- 测试：`farm-minigame.test.js` 断言生产=1、到期未收=2、雇守卫后 d∈(23h,24h]、
  收获后状态 0 但保护仍在。

### 3. r=90 世界地图背景/图标
- 客户端 `ai.b` @ ai.java:1781-1795：flag==1 时读两个 `byte[]`；
  `bi.java:8119-8123` 传给 `new cj(...)`；`cj.java:34-39` 用 `Image.createImage`
  并对背景取宽高决定节点定位/拖动范围。
- 内容包没有原版素材：新增 `server/src/worldMapImage.js`，用 Node zlib 生成
  720×480 PNG 背景 + 24×24 图标（确定性、无第三方依赖），r=90 随 `extra.a/b` 下发。
- 测试：`protocol.test.js` 校验 flag=1、PNG 签名/IHDR、背景 ≥700×440、图标 24×24、
  字节恰好消费完。

### 4. 竞拍税一致化（bid/buyout/settle）
- 出价即按当前最高价付 5% 税（银/铜，`taxOf` 同客户端公式），
  同一买家加价只补差额；
- 被超价退款 = 冻结金币 + 已付税；离线买家退款挂 `auctionRefunds`，
  下次心跳 `claimPendingRefunds` 自动补发；
- 一口价：最高出价者只补「金币差价 + 税差额」，其他出价者全额退款；
- 到期成交：卖家拿最高出价全款，已付税入国家银/铜国库；
- 测试：`liveops3.test.js`（出价/退款/一口价/到期税的银币数值）、
  `push-notify.test.js`（被超价通知）。
- 全量 930 条（929 通过 + 1 PG 跳过，0 失败）。

### 5. HTTP 放行（main `33f4bf1` 重建后）
- r=90：`flag=1`，背景 PNG 6476B / 720×480，图标 PNG 167B / 24×24，响应 6896B 恰好消费完；
- r=83：`/api/admin/nation/meta {level:8, rep:777}` → r83 mode1 `D=8、t=777`
  （国库 u=1260、r/s=10/5 未受影响）；
- r=105 status3：pid24 slot0 `g=0`、`d=84677`（守卫剩余 ≈23.5h）。
- 竞拍：pid1000 挂 auction 100 金起拍 → pid24 出价 100：
  金 999→899、银 107→57（税 = 100×10×5%=50 银）、铜不变。

## 一百四十七、机器校验的字段/证据审计 + 原版素材注入 + 剩余范围确认

### 1. 机器校验（新增测试，不依赖人工阅读）
- `server/test/client-evidence-audit.test.js`：
  - `bf.D` 唯一赋值 `ai.java:4952`（readByte）、`bf.t` 唯一赋值 `ai.java:4939`（readInt）；
  - 其他反编译文件不得写 bf.D/t；`bi.java` 各只有 1 处读取（国家总览）；
  - 客户端 `xcountry*` 命令集合精确等于 strings 353-373（无等级/声望写入）；
  - 客户端 `ai.d((byte)N)` 只出现 1/2/3/4 —— **没有竞价请求**；
  - 农场命令精确 7 条，`xfarmproduce` 参数无时长。
- `server/test/route-coverage.test.js`：客户端 65 条 r= 字面量全部注册；
  x 命令 63 条全部有 case（下行 xalter* 17 条除外）。
- `server/test/world-map-image.test.js`：默认生成 PNG 尺寸；素材注入/非法回退。
- `protocol.test.js` 增 r=18 空载荷断言（67 条路由全部有测试引用）。

### 2. 原版素材注入（不再只能靠生成图）
`worldMapImage.js` 支持：
- `EMPIRE_WORLD_MAP_PNG=/path/world.png`
- `EMPIRE_WORLD_MAP_ICON_PNG=/path/icon.png`
PNG 签名/IHDR 校验通过就原样下发；否则回退生成的 720×480/24×24。
拿到原服世界地图图片后无需改代码即可替换。

### 3. 仍需原版服务端/素材才能证明的语义（客户端无写入路径）
| 项 | 机器证据 | 仍缺什么 |
|---|---|---|
| r=83 `D`/`t` | 客户端仅解析器写入 + 总览读取；无等级/声望命令 | 原服计算/事件来源（任务？战争？运营？）；当前持久化 level/rep + 后台写入口 |
| r=90 背景/图标 | 客户端只读 PNG 字节；无素材 | 原服世界地图 PNG/图标原件；可用环境变量注入 |
| 竞拍 bid 税 | 客户端无 `ai.d(5/6)` 竞价请求（只 1..4） | 原服竞价税模型不可由客户端证明；当前按「出价即付税、被超价连税退」实现 |
| wappay 到账 | r=87 只有档位；无回调报文 | 外部支付网关回调协议/密钥 |
| 照片 | 外部 WAP `lkt/bbs/myalbum.do` | 不属于 J2ME 服务端协议 |

### 4. 测试
- 全量 **936 条（935 通过 + 1 PG 跳过，0 失败）**。

## 一百四十八、原版资产考古结论（用户选择：无原件继续尽力考古）

### 1. 本地包
- J2ME jar 全部 PNG 最大 130×130（`BG.png`），没有世界地图大图；
- APK 壳资源只有 `assets/ani` 与 `frames/ani`（196 帧动画），无地图素材；
- `apk/classes.dex` 原服地址：`acc1.lakoo.net:8081`（DNS sinkhole 198.18.2.197，
  连接超时）、`fooapp.com/empire/library`（404）。

### 2. 公开渠道
- GitHub code search 唯一字符串 `xfarmguarder` / `xcountryacceptinvite` /
  `"r=83&type="` 均 0 命中；
- Web 搜索只有官方宣传、Gamezebo 新手攻略、APK 下载页，无服务端文件；
- Internet Archive CDX 请求超时（网络不可达）。

### 3. 结论
原版服务端/世界地图素材在本地与公开渠道均不可得。当前保留：
- r=83 level/rep：持久化 + `/api/admin/nation/meta`（可用原服 DB/抓包填入真实值）；
- r=90：生成 PNG，支持 `EMPIRE_WORLD_MAP_PNG/ICON_PNG` 注入原版素材；
- 竞拍：客户端无竞价请求，按「出价即付税、超价连税退」实现。
详见 `ARCHAEOLOGY.md`。

### 4. 机器校验
- 936 条测试（935 通过 + 1 PG 跳过）；
- `client-evidence-audit` 3 条、`route-coverage` 2 条、`world-map-image` 2 条全过。

## 一百四十九、机器校验的字段台账（field-ledger）

### 1. 台账内容（`server/test/field-ledger.test.js`）
1. **路由 → handler → 证据**：67 条注册路由逐个解析 `handlers.js` 函数体，
   要求出现 `*.java:行号` 或 `NO-SOURCE/无源`；
2. **builder → 字段证据**：`protocol.js` 全部 129 个函数（去掉 u8/i32/ok/utf 等
   基础编码器）逐个检查函数体 + 紧邻注释块，必须有 decompiled 行号；
3. **PROTOCOL §2 逐字段表**：32 个解析器的 `读取顺序 + 裸读取数 + ai.java 行号`
   全部解析出来，行号必须在 `ai.java` 行数范围内；
4. **无源台账**：r83 D/t、r90 素材、竞拍税、wappay、照片逐项机器定位
   （客户端读点 + 缺失原因 + 服务端回退实现）。

### 2. 台账结果
- 所有路由 handler 均有证据引用（本轮补齐 13 个 handler 的注释）；
- 所有响应 builder 均有证据（补齐 marriage*/pet*/fusion 等 5 处，其余已有）；
- §2 表 32 行全部通过行号校验；
- 无源项不再只写在文档：测试同时检查
  `n.level/rep`、`/api/admin/nation/meta`、`EMPIRE_WORLD_MAP_PNG`、
  `worldMapBackgroundPng`、`taxOf(...)`、`claimPendingRefunds`、
  `myalbum.do` 等实现/读点是否存在。

### 3. 边界
- 没有原服资产时，r83 的「计算来源」、r90 的「原图」、竞拍的「原服税模型」
  仍只能标记为 `NO-SOURCE`，而不是伪造公式；
- 台账机器检查的是「字段有客户端读点证据 / 缺失有明确回退」，
  不是「原服数值一致」；后者需要原服 DB/抓包/素材（见 ARCHAEOLOGY.md）。

### 4. 测试
- 全量 **940 条（939 通过 + 1 PG 跳过，0 失败）**。
