const profileLabel = 'Ism, @username va profil rasmini yuborish';
const phoneLabel = 'Telefon raqamimni tanlash';

async function call(method, body) {
  const response = await fetch('https://api.telegram.org/bot' + process.env.TELEGRAM_BOT_TOKEN + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!result.ok) throw new Error('Telegram delivery failed');
  return result.result;
}

export default async function webhook(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers['x-telegram-bot-api-secret-token'] !== secret) return res.status(403).end();
  const owner = process.env.TELEGRAM_CHAT_ID;
  if (!owner || !process.env.TELEGRAM_BOT_TOKEN) return res.status(503).end();
  const callback = req.body?.callback_query;
  const msg = callback?.message || req.body?.message;
  const user = callback?.from || msg?.from;
  if (!user || msg?.chat?.type !== 'private' || msg.chat.id !== user.id) return res.status(200).end();
  const reply = (text, extra = {}) => call('sendMessage', { chat_id: user.id, text, ...extra });
  try {
    if (callback) {
      await call('answerCallbackQuery', { callback_query_id: callback.id });
      const contact = msg.reply_to_message?.contact;
      if (callback.data === 'share-own-phone' && contact?.user_id === user.id) {
        await call('sendContact', { chat_id: owner, phone_number: contact.phone_number, first_name: user.first_name, last_name: user.last_name });
        await call('editMessageText', { chat_id: user.id, message_id: msg.message_id, text: 'Telefon raqamingiz Jamshidga yuborildi.' });
      } else if (callback.data === 'cancel-phone') {
        await call('editMessageText', { chat_id: user.id, message_id: msg.message_id, text: 'Bekor qilindi.' });
      }
    } else if (msg.text?.startsWith('/start') || msg.text === '/settings') {
      await reply('ZXAM portfolio. Jamshidga qaysi ma’lumotni yuborishni tanlang. Profil va telefon alohida yuboriladi. Istalgan payt chatni yopishingiz mumkin.', {
        reply_markup: { resize_keyboard: true, keyboard: [[{text:profileLabel}], [{text:phoneLabel, request_contact:true}]] }
      });
    } else if (msg.text === profileLabel) {
      const caption = ['ZXAM · Aloqa uchun profil', [user.first_name,user.last_name].filter(Boolean).join(' '), user.username && '@'+user.username].filter(Boolean).join('\n');
      const photos = await call('getUserProfilePhotos', {user_id:user.id,limit:1});
      const photo = photos.photos?.[0]?.at(-1)?.file_id;
      if (photo) await call('sendPhoto',{chat_id:owner,photo,caption});
      else await call('sendMessage',{chat_id:owner,text:caption});
      await reply('Profilingiz Jamshidga yuborildi.');
    } else if (msg.contact?.user_id === user.id) {
      await reply('Shu kontakt kartasidagi ismingiz va raqamingizni Jamshidga yuborasizmi?', {
        reply_parameters:{message_id:msg.message_id},
        reply_markup:{inline_keyboard:[[{text:'Yuborish',callback_data:'share-own-phone'},{text:'Bekor qilish',callback_data:'cancel-phone'}]]}
      });
    }
    return res.status(200).end();
  } catch { return res.status(502).end(); }
}
