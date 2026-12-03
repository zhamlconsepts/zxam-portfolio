const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const url = process.argv[2];
if (!token || !/^[A-Za-z0-9_-]{20,256}$/.test(secret || '') || !url || new URL(url).protocol !== 'https:') {
  throw new Error('Provide server environment and the public HTTPS webhook URL.');
}
const response = await fetch('https://api.telegram.org/bot' + token + '/setWebhook', {
  method: 'POST', headers: {'Content-Type':'application/json'},
  body: JSON.stringify({url,secret_token:secret,allowed_updates:['message','callback_query']})
});
if (!(await response.json()).ok) throw new Error('Telegram did not register the webhook.');
console.log('Webhook registered.');
