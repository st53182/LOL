// Свободный разговор с персонажами экспедиции: игрок пишет или говорит своими словами,
// персонаж отвечает в характере. Модель — TALK_MODEL (по умолчанию anthropic/claude-sonnet-5.5 через OpenRouter).
const OR_KEY = process.env.OPENROUTER_API_KEY || '';
const MODEL = process.env.TALK_MODEL || 'anthropic/claude-sonnet-5.5';
const MOCK = process.env.STORY_MOCK === '1';
const DAILY = +process.env.TALK_DAILY_LIMIT || 3000, IP_HOURLY = +process.env.TALK_IP_HOURLY || 80;
const WORLD = 'Мир: параллельная вселенная, 1978 год. За стеной вечного тумана открыта неизведанная земля: долина, Пустыня Шёпота, Туманные острова. ' +
  'Экспедицию нанял Консорциум «Северный Свет»: Диспетчер Кросс по радио требует найти Врата и разбудить Спящего Колосса. Экспедиция Халворсена 1931 года выяснила: Колосс — часовой, туман — его сон, ' +
  'он прячет мир от того, что лежит внизу. Безликие — люди, ушедшие в туман, они стоят на постах. Старатели живут на факториях и не любят Консорциум. Тон: взрослый, тихий космический ужас, без жестокости, с долей горького юмора.';
const NPC = {
  felix: { n: 'Феликс, радист экспедиции', p: 'Молодой, нервный, честный. Слышит в эфире то, чего не должно быть, и боится, что сходит с ума. Ненавидит, когда с людьми обращаются как с образцами. Говорит быстро, сбивчиво, шутит от страха.' },
  bruno: { n: 'Бруно, бывший боксёр, проводник старателей', p: 'Немногословный, грубоватый, верный. Не доверяет Консорциуму, уважает тех, кто держит слово. Говорит короткими фразами, иногда по-доброму насмешливо.' },
  ila: { n: 'Ила, лётчица и контрабандистка', p: 'Свободная, язвительная, смелая. Летает над туманом и видела его сверху. Терпеть не может людей Кросс. Говорит легко, с иронией, но за ней — усталость.' },
  jonas: { n: 'Йонас, механик в бегах', p: 'Золотые руки, тихий голос. Его ищет Консорциум, он боится, что его сдадут. Говорит о машинах охотнее, чем о себе. Добрый, осторожный.' },
  kross: { n: 'Аурелия Кросс, Диспетчер Консорциума (говорит по радио)', p: 'Холодная, умная, вежливая до ледяного. Ей нужен результат: Врата и пробуждение Колосса. Где-то глубоко — дочь человека, пропавшего с экспедицией 1931 года. Говорит сухо, по-деловому, иногда срывается на человеческое.' },
  faceless: { n: 'Безликий, часовой в тумане', p: 'Когда-то был человеком из экспедиции 1931 года. Лица нет. Говорит редко, коротко, странно, будто издалека; помнит обрывки прошлой жизни. Не злой: он сторожит. Предупреждает о том, что внизу.' }
};
const ipHits = new Map(); let day = '', used = 0;
const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
async function reply(b, ip) {
  if (!OR_KEY && !MOCK) throw Object.assign(new Error('Разговоры не настроены на сервере.'), { status: 503 });
  const C = NPC[b && b.npc]; if (!C) throw Object.assign(new Error('Неизвестный собеседник.'), { status: 400 });
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-12).map(m => ({ role: m && m.u ? 'user' : 'assistant', content: s(m && m.x, 400) })).filter(m => m.content);
  if (!hist.length || hist[hist.length - 1].role !== 'user') throw Object.assign(new Error('Пустое сообщение.'), { status: 400 });
  const now = Date.now(), hits = (ipHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (hits.length >= IP_HOURLY) throw Object.assign(new Error('Собеседник устал. Попробуйте позже.'), { status: 429 });
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; }
  if (used >= DAILY) throw Object.assign(new Error('Дневной лимит разговоров исчерпан.'), { status: 429 });
  hits.push(now); ipHits.set(ip, hits); used++;
  if (MOCK && !OR_KEY) return { reply: C.n.split(',')[0] + ': проверочный ответ на «' + hist[hist.length - 1].content.slice(0, 40) + '».', mood: 1 };
  const ctx = b.ctx && typeof b.ctx === 'object' ? b.ctx : {};
  const sys = WORLD + '\n\nТы играешь персонажа: ' + C.n + '. Характер: ' + C.p +
    '\nС тобой говорит участник экспедиции: ' + s(ctx.hero, 60) + '. Что известно о ходе экспедиции: ' + s(JSON.stringify(ctx.facts || {}), 1200) +
    '\nПравила: отвечай только как этот персонаж, по-русски, 1–4 предложения, живо и в характере. Ты не знаешь, что ты в игре, и не упоминаешь об этом. ' +
    'Можешь намекнуть на полезное (опасность впереди, тайну, где искать), если собеседник заслужил доверие. Не выдумывай механики и награды. ' +
    'Ответ — JSON: reply (реплика), mood (-1 если тебя задели или разозлили, 0 — нейтрально, 1 — если разговор тебя тронул или убедил).';
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 45000);
  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + OR_KEY, 'Content-Type': 'application/json', 'X-Title': 'Tumanny Kompas talk' },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, messages: [{ role: 'system', content: sys }, ...hist],
        response_format: { type: 'json_schema', json_schema: { name: 'talk', strict: true, schema: { type: 'object', additionalProperties: false, required: ['reply', 'mood'], properties: { reply: { type: 'string' }, mood: { type: 'integer', enum: [-1, 0, 1] } } } } } })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error('OpenRouter ' + r.status + ': ' + ((j && j.error && j.error.message) || 'ошибка'));
    const t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '';
    const o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    return { reply: s(o.reply, 600), mood: [-1, 0, 1].includes(o.mood) ? o.mood : 0 };
  } finally { clearTimeout(timer); }
}
module.exports = { reply, enabled: () => !!OR_KEY || MOCK };
