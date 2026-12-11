# WebSocket 网关（双栈）

> 目标：保留原版 J2ME 的 HTTP 客户端不变，同时给新 Web 客户端、GM/客服后台、
> 聊天/在线状态提供带 token 的常连接。**不是把 HTTP 拆掉**。

## 1. 连接

```
ws://127.0.0.1:8910/ws
```

- 与 HTTP 共用端口；HTTP `/m/h`、`/api/*`、`/healthz` 不受影响。
- `EMPIRE_WS_PATH` 可改路径；`EMPIRE_WS_ORIGIN` 可配 Origin 白名单（生产不要用 `*`）。
- 单条消息上限 `EMPIRE_WS_MAX_MESSAGE_BYTES`（默认 256KB），
  每连接每秒消息数 `EMPIRE_WS_RATE_PER_SEC`（默认 30）。

## 2. 认证

连接建立后服务端先发：

```json
{"type":"hello","protocol":1,"server":"127.0.0.1:8910","auth":["login","token"]}
```

两种认证方式：

```json
{"type":"login","un":"player1","pwd":"pw"}
{"type":"auth","token":"<登录接口/上一次 welcome 返回的 token>"}
```

成功返回：

```json
{
  "type":"welcome",
  "uid":"7",
  "un":"player1",
  "role":"player",
  "pid":null,
  "token":"...",
  "expiresAt":1797000000000,
  "players":[{"id":3,"name":"角色名","level":1}]
}
```

- token 默认 24h 滑动续期（`EMPIRE_TOKEN_TTL_MS`）。
- 同一账号可多设备并存，`/api/auth/logout` 或 `{"type":"logout"}` 撤销当前 token。
- 连接认证后，后续请求仍会校验 `pid` 是否属于该账号；不再依赖 IP 绑定。

## 3. 游戏请求 / 回包

客户端发 JSON：

```json
{"type":"req","id":7,"r":13,"params":{"pid":"3","map":"1","b":"2304"}}
```

服务端回 **binary**：

```
[u32 id][u32 bodyLen][body]
```

`body` 就是 HTTP `/m/h` 的原始响应字节（`[u8 head][i16 status][payload]`），
可以直接交给原来的 `bi.b()` 解析逻辑。示例：

```js
const view = new DataView(buf);
const id = view.getUint32(0);
const len = view.getUint32(4);
const body = new Uint8Array(buf, 8, len);
if (body[0] === 13) { /* r13 地图 */ }
```

- `id` 由客户端生成，用于并发请求匹配；范围 0..2^32-1。
- `r` 是原来的命令号（13/12/15/22/33…），`params` 是原来的键值对。
- 未认证、pid 不属于 token、token 失效等会先回 JSON error：

```json
{"type":"error","id":7,"code":-113,"message":"pid 不属于当前会话"}
```

## 4. 频道 / 聊天 / 在线状态

```json
{"type":"subscribe","channels":["chat:global","presence:global"]}
{"type":"chat","channel":"chat:global","text":"你好"}
```

服务端广播：

```json
{"type":"chat","channel":"chat:global","from":{"uid":"7","pid":"3","name":"角色名","role":"player"},"text":"你好","at":1797000000000}
{"type":"presence","event":"online","pid":"3","name":"角色名","online":12,"at":1797000000000}
```

- 频道只允许 `chat:` / `presence:` / `system:` 前缀；`system:` 仅 `admin` 可订阅。
- 聊天当前是**内存广播、不落库、无审核**；企业级需要接审核/举报/日志。
- 多实例部署时 `presence.broadcast` 需要换成 Redis pub/sub，并做网关间路由。

## 5. HTTP JSON API（新 Web / GM / 客服）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/login` | `{un,pwd}` → `{token,uid,role,players}` |
| POST | `/api/auth/logout` | Bearer token 撤销 |
| GET | `/api/me` | Bearer token → 账号/角色 |
| GET | `/api/presence` | 在线数；admin 额外返回 pids |
| GET | `/api/admin/players?page=1&pageSize=50&q=` | admin：角色列表 |
| POST | `/api/admin/broadcast` | admin：`{channel,text}` 向 WS 频道广播 |
| GET | `/healthz` / `/readyz` | 健康检查 |

HTTP 游戏接口也支持 Bearer token：

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://127.0.0.1:8910/m/h?r=13&pid=3&map=1&b=2304"
```

- `role` 默认 `player`；`EMPIRE_ADMIN_USERS=admin1,admin2` 可临时指定管理员。
- 正式环境应把角色写进账号表，并给 GM 接口加 RBAC/审计。

## 6. 自检

```bash
# 服务端在跑
node tools/verify-ws-flow.mjs ws://127.0.0.1:8910/ws
```

覆盖：hello → login → welcome → r63 建角 → r65 进游戏 → r13 首包
→ 订阅 chat:global → 聊天广播。

## 7. 边界

- 原版 J2ME 客户端仍走 HTTP；本网关不会改变它的行为。
- token/presence/频道目前是单进程内存；多实例需要 Redis + 网关路由。
- 聊天没有审核/持久化；GM 接口是最小可用，不是完整运营后台。
- 这只是“传输层双栈”的第一步，不替代服务端权威战斗、内容、合规和 SRE。
