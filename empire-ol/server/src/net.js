/**
 * 请求来源 IP。只有 EMPIRE_TRUST_PROXY=1 时才信 X-Forwarded-For，
 * 否则一律用 socket 地址——避免客户端伪造头绕过会话绑定。
 */
export function clientIp(req, config = {}) {
  if (config.trustProxy) {
    const xff = req.headers?.['x-forwarded-for'];
    if (xff) return String(xff).split(',')[0].trim();
    const real = req.headers?.['x-real-ip'];
    if (real) return String(real).trim();
  }
  return req.socket?.remoteAddress || req.connection?.remoteAddress || '';
}
