const recent = new Map();
export default async function review(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { TELEGRAM_CHAT_ID, TELEGRAM_BOT_TOKEN } = process.env;
  if (!TELEGRAM_CHAT_ID || !TELEGRAM_BOT_TOKEN) return res.status(503).end();
  const { name, rating, comment, tags } = req.body || {};
  if (typeof name !== 'string' || name.length > 120 || typeof comment !== 'string' || comment.length > 1600 ||
      !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      !Array.isArray(tags) || tags.length > 12 || tags.some(t => typeof t !== 'string' || t.length > 80)) return res.status(400).end();
  const client = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, until] of recent) if (until <= now) recent.delete(key);
  if (recent.has(client)) return res.status(429).end();
  recent.set(client, now + 60000);
  try {
    const response = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage', {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        chat_id:TELEGRAM_CHAT_ID, text:['ZXAM · Portfolio bahosi', name || 'Mehmon', rating + '/5', ...tags, comment].filter(Boolean).join('\n')
      })
    });
    if (response.ok && (await response.json()).ok) return res.status(200).json({ok:true});
  } catch { /* Return a delivery failure to the form. */ }
  return res.status(502).end();
}
