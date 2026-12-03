export const botName = (import.meta.env.VITE_PORTFOLIO_BOT_USERNAME || '').replace(/^@/, '');
export const profileLink = /^[A-Za-z0-9_]{5,32}$/u.test(botName) ? 'https://t.me/' + botName + '?start=portfolio' : '';

export function getLocalVisitorHistory() {
  try { return JSON.parse(localStorage.getItem('zxam_visitor_logs') || '[]'); }
  catch { return []; }
}
