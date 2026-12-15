// 充值 / 兑换码位（r=87，客户端窗口 87 → 119）。
//
// 客户端证据：
//   bi.java:13077-13079 主菜单「充值」(av.d(0)) 展开 av.H =
//       {752 Gold recharge, 753 Silver recharge, 143 金→银, 144 金→铜,
//        145 银→铜, 927 Top-Mail}
//   bi.java:13306-13309 「Gold recharge」→ `u(0,0)`、「Silver recharge」→ `u(1,0)`
//   bi.java:19609-19619 `u(type,rmb)` → `ai.c(type,rmb)` =
//       `r=87&pid=&rmb=&type=`（ai.java:2097-2103）
//   ai.java:5587        r=87 解析：[87][i16 n] + n×(i32 value, UTF name)
//   bi.java:10137-10154 value == -100 时按 `\n` 拆成「标题 / 详情」，
//                       详情行点击只弹说明，不打开支付
//   bi.java:14868-14887 其它 value → G(value) → bw.a(ai.ac, ai.ad, ...) 打开
//                       wappay 支付网关（ai.ac/ai.ad 来自本机 RecordStore
//                       `wappay_gil_api`，见 av.java:860-900，服务端不参与）
//
// 因此：服务端只能提供「充值档位表」；真正的支付/到账由外部 WAP 网关回调，
// 客户端协议里没有回调字段，也没有订单查询接口。未配置网关时只回
// value=-100 的说明行，避免把属性数值当成商品 id 去打开支付页。

const TEXT_ROW = -100;

function textRow(title, detail) {
  return { value: TEXT_ROW, name: `${title}\n${detail}` };
}

function normProduct(p) {
  const id = Number(p?.id ?? p?.value ?? TEXT_ROW);
  const name = String(p?.name ?? p?.title ?? '').trim();
  const desc = String(p?.desc ?? p?.detail ?? '').trim();
  if (!name) return null;
  return {
    value: Number.isFinite(id) ? Math.trunc(id) : TEXT_ROW,
    name: desc ? `${name}\n${desc}` : name,
  };
}

/**
 * @param {Array} products 内容配置：`[{ id, type, name, desc }]`（type 0 金 / 1 银）
 * @param {number} type 0 = Gold recharge / 1 = Silver recharge
 */
export function rows(products = [], type = 0) {
  const t = Number(type) === 1 ? 1 : 0;
  const list = (Array.isArray(products) ? products : [])
    .filter(p => p && (p.type == null || Number(p.type) === t))
    .map(normProduct)
    .filter(Boolean);
  if (list.length) return list;
  const kind = t === 1 ? '银币' : '金币';
  return [textRow(`${kind}充值`, '当前服务器未配置支付渠道，请联系管理员或使用兑换码')];
}

/** 兑换码/邮件索引导航行（Top-Mail）：客户端把 -100 行当纯文本。 */
export function infoRow(title, detail) {
  return textRow(title, detail);
}

export const RECHARGE_TEXT_ROW = TEXT_ROW;