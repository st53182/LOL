// Летописец: пишет тексты партии через OpenRouter.
// Механику задаёт игра; модель получает каркас (отряд, области, задания, встречи
// с эффектами вариантов) и возвращает только слова в строгом JSON.
const OR_KEY = process.env.OPENROUTER_API_KEY || '';
const OR_MODEL = process.env.OPENROUTER_MODEL || 'anthropic/claude-opus-5.5';
const OR_EFFORT = process.env.OPENROUTER_EFFORT || 'low';
const MOCK = process.env.STORY_MOCK === '1';
const DAILY_LIMIT = +process.env.STORY_DAILY_LIMIT || 300;
const IP_HOURLY = +process.env.STORY_IP_HOURLY || 24;

const enabled = () => !!OR_KEY || MOCK;

const SYS = `Ты — Летописец кооперативной настольной игры «Туманный Компас». Мир: параллельная вселенная, 1978 год. За стеной вечного тумана открыта новая неизведанная земля: дикие леса, горы, болота, озёра и циклопические руины нечеловеческой цивилизации, спирали на камнях, нечто огромное под озёрами. Туда уходят экспедиции с палатками, вездеходами, гидропланами, полевыми рациями, плёночными фотоаппаратами и картами от руки. Отряд выполняет задания и собирает три печати, чтобы открыть Врата Спящего Колосса. Ты пишешь тексты для одной партии. Правила и механику задаёт игра, ты пишешь только слова.

Требования:
- Русский язык: живой и образный, но короткий. Тексты читают вслух друзьям с телефона, поэтому никаких ремарок вроде «Пауза.», «(смеётся)», «*вздыхает*»: паузу и действие передавай словами повествования («она замолкает», «эфир молчит»).
- Тон — приключение и открытие с тихим космическим ужасом и долей юмора, в духе экспедиций 70-х. Без жестокости и натурализма. Никаких городов и реальных стран, никакой привязки к России и СССР; имена интернациональные. Без реальных людей, без персонажей и названий из чужих книг и игр: все имена и названия придумай сам.
- Не называй героев по именам и не придумывай им имён: обращайся к отряду на «вы». Эти тексты потом получат другие отряды. Призвания в отряде бывают разные (Проводник — сила, Пилот — ловкость, Учёный — разум, Репортёр — обаяние).
- Канон сюжета (держи его во всех текстах, раскрывай намёками, не пересказывай целиком): отряд нанял Консорциум «Северный Свет»; Диспетчер Кросс по радио требует найти печати и разбудить Спящего Колосса — тогда туман уйдёт. В 1931 году экспедиция Эйнара Халворсена дошла до Врат и пропала; страницы его дневника разбросаны по землям. Правда: Колосс — не пленник, а часовой; туман — его сон, одеяло, под которым мир не слышно тому, что внизу и тянется ко всему, что шумит и светит. Безликие — люди, ушедшие в туман без фонаря; они стоят на постах вместе с часовым и смотрят наружу. Консорциум знал это с 1931 года и хочет энергию часового. Старатели и поселенцы живут за стеной давно и Консорциуму не верят.
- Игра для взрослых: выборы часто без правильного ответа, у добра бывает цена, у людей — скрытые мотивы. Без морализаторства: показывай последствия, а не оценки.
- Земли: Долина, Пустыня Шёпота (барханы, руины, зной) и Туманные острова (море, рифы, затонувшие камни). Встреча в пустыне или на островах должна звучать по-местному.
- У каждой встречи и задания есть иллюстрация. Сохраняй главный образ встречи (то же существо, персонаж, предмет или место), меняй имена, детали и ход истории.
- Строго сохраняй механику. Подпись варианта соответствует навыку (stat). Текст успеха соответствует effectWin, текст неудачи — effectFail. Не обещай наград, которых нет в эффекте, не называй чисел.
- Сохраняй количество и порядок элементов из входных данных: те же n, i, id, столько же шагов и вариантов в том же порядке.
- Длины: названия 2–6 слов; сцены 2–3 предложения; успех 1–2 предложения; неудача 1 предложение; подпись варианта 2–5 слов.
- Ответ — только JSON по заданной схеме, без пояснений.`;

const S = { type: 'string' };
const obj = (props) => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props });
const MAIN_SCHEMA = obj({
  title: S, intro: S, twist: S,
  regions: { type: 'array', items: obj({ id: { type: 'integer' }, name: S }) },
  quests: { type: 'array', items: obj({
    n: { type: 'integer' }, name: S, giver: S, hook: S, resolution: S,
    steps: { type: 'array', items: obj({ place: S, scene: S, options: { type: 'array', items: S }, win: S, fail: S }) },
  }) },
});
const EPI_SCHEMA = obj({ title: S, text: S });
const MID_OPT = obj({ label: S, stat: { type: 'string', enum: ['str', 'agi', 'mind', 'cha', 'none'] }, win: S, fail: S, reward: { type: 'string', enum: ['xp', 'gold', 'sanity', 'reveal', 'oil', 'settlers', 'consortium', 'voices'] }, cost: { type: 'string', enum: ['none', 'hp', 'sanity', 'gold', 'settlers', 'consortium', 'voices'] } });
const MID_SCHEMA = obj({ title: S, text: S, options: { type: 'array', items: MID_OPT } });
const EPS_SCHEMA = obj({
  eps: { type: 'array', items: obj({
    i: { type: 'integer' }, title: S,
    nodes: { type: 'array', items: obj({ id: S, x: S }) },
    options: { type: 'array', items: obj({ key: S, l: S }) },
  }) },
});
const CELLS_SCHEMA = obj({
  cells: { type: 'array', items: obj({
    i: { type: 'integer' }, title: S, text: S,
    options: { type: 'array', items: obj({ label: S, win: S, fail: S }) },
  }) },
});

const ASK = {
  mid: 'Часть «mid». Экспедиция в разгаре. Напиши одну новую сцену, которая выросла именно из решений этого отряда (decisions, facts, factions): например, кто-то, кому отряд помог или навредил, возвращается со своей просьбой или счётом. Сцена — тяжёлый выбор без правильного ответа, 3–4 предложения, обращение на «вы». title — 2–5 слов. options — ровно 3 варианта: подпись 2–5 слов; stat — характеристика проверки (none — без проверки, тогда fail повторяет смысл win); win/fail — 1–2 предложения последствий; reward — что отряд получает при успехе; cost — чем платит (при неудаче, а у варианта без проверки — всегда). Земля сцены — land. Данные экспедиции:',
  epi: 'Часть «epi». Экспедиция окончена. Напиши эпилог: title — 2–5 слов; text — 5–8 предложений, обращение к отряду на «вы», в прошедшем времени. Опирайся на исход (ending и ending_text), отношения фракций, главные решения (decisions) и факты (facts): покажи, к чему привели решения отряда, через судьбы конкретных людей — без оценок «правильно» или «неправильно». Если кто-то остался часовым (stays_as_watchman), упомяни его по призванию, без имени. Упомяни спутников (companions) и раскрой тайные цели (secret_goals): у кого-то из отряда, без имён, была своя тайная задача. Если есть bonds (что связывало героев друг с другом, их собственные слова) и trust (доверие в отряде к концу), покажи одной-двумя фразами, чем отряд стал друг для друга, без имён. moments — ключевые моменты пути, можно опереться на один-два. Если season не пуст — это конец сезона из нескольких экспедиций: заверши историю всего сезона по его history и ending. Последняя фраза — тихая и тревожная. Данные экспедиции:',
  main: 'Часть «main». Напиши: title — название экспедиции; intro — вступление из 3–5 предложений с обращением к отряду; twist — 2–3 предложения: местная тайна этой экспедиции, которая раскроется в третьем акте вместе с правдой о часовом (например, кто из персонажей заданий связан с Консорциумом или с экспедицией 1931 года), без имён героев; regions — имя для каждой области карты с учётом местности; quests — три задания. Для задания: name; giver — имя и кто это, до 7 слов; hook — завязка из 3–4 предложений, можно с прямой речью заказчика; steps — для каждого шага place, scene, options (подписи вариантов в том же порядке), win, fail; resolution — развязка из 2–3 предложений, задание дарит печать Врат (если returnToGiver, герой возвращается к заказчику). Данные партии:',
  eps: 'Часть «eps». Для каждой клетки перепиши эпизод встречи под эту экспедицию. title — новое название встречи, 2–6 слов. nodes — текст каждой сцены по её id: 1–3 предложения, обращение к отряду на «вы». ref — исходный текст сцены: сохрани её события и смысл. effect — что происходит по механике (награды, кодовые слова, итог): текст должен этому соответствовать, но без чисел и без названий механик. options — подпись каждого варианта по key, 2–6 слов, по смыслу как ref и kind. Для клеток типа «Опасность» дай только title, nodes и options оставь пустыми. Сохраняй главный образ встречи (он нарисован на иллюстрации) и смысл кодовых слов из keywords, но сами кодовые слова прописными буквами не пиши. Можно связывать встречи между собой: персонажи могут вспоминать друг друга. Действовать в сцене может любой герой отряда, поэтому в сценах после первой не называй, кто именно из героев действует: пиши «вы». Данные партии:',
  cells: 'Часть «cells». Перепиши встречи под эту экспедицию: для каждой клетки дай title, text и options в том же порядке. Можно менять сюжет и персонажей встречи, но не её тип и не механику вариантов. Данные партии:',
};

const str = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function cleanMain(raw, sk) {
  const out = { title: str(raw.title, 80), intro: str(raw.intro, 1200), twist: str(raw.twist, 700), regions: [], quests: [] };
  const ids = new Set((sk.regions || []).map(r => r.id));
  for (const r of Array.isArray(raw.regions) ? raw.regions : []) if (ids.has(r.id) && str(r.name, 60)) out.regions.push({ id: r.id, name: str(r.name, 60) });
  for (const q of sk.quests || []) {
    const g = (Array.isArray(raw.quests) ? raw.quests : []).find(x => x && x.n === q.n);
    if (!g) continue;
    out.quests.push({
      n: q.n, name: str(g.name, 60), giver: str(g.giver, 80), hook: str(g.hook, 1200), resolution: str(g.resolution, 800),
      steps: q.steps.map((st, k) => {
        const s = (Array.isArray(g.steps) ? g.steps : [])[k] || {};
        return { place: str(s.place, 70), scene: str(s.scene, 800), win: str(s.win, 500), fail: str(s.fail, 300),
          options: st.options.map((_, j) => str((Array.isArray(s.options) ? s.options : [])[j], 60)) };
      }),
    });
  }
  return out;
}
function cleanEps(raw, sk) {
  const out = [], got = Array.isArray(raw.eps) ? raw.eps : [];
  for (const c of sk.eps || []) {
    const g = got.find(x => x && x.i === c.i);
    if (!g) continue;
    const gn = Array.isArray(g.nodes) ? g.nodes : [], go = Array.isArray(g.options) ? g.options : [];
    out.push({ i: c.i, title: str(g.title, 70),
      nodes: (c.nodes || []).map(n => ({ id: n.id, x: str((gn.find(z => z && z.id === n.id) || {}).x, 600) })).filter(n => n.x),
      options: (c.options || []).map(o => ({ key: o.key, l: str((go.find(z => z && z.key === o.key) || {}).l, 70) })).filter(o => o.l) });
  }
  return { eps: out };
}
function cleanCells(raw, sk) {
  const out = [];
  const got = Array.isArray(raw.cells) ? raw.cells : [];
  for (const c of sk.cells || []) {
    const g = got.find(x => x && x.i === c.i);
    if (!g) continue;
    out.push({ i: c.i, title: str(g.title, 70), text: str(g.text, 800),
      options: c.options.map((_, j) => { const o = (Array.isArray(g.options) ? g.options : [])[j] || {}; return { label: str(o.label, 60), win: str(o.win, 500), fail: str(o.fail, 300) }; }) });
  }
  return { cells: out };
}

function parseJSON(text) {
  if (typeof text !== 'string') throw new Error('пустой ответ');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('в ответе нет JSON');
  return JSON.parse(text.slice(a, b + 1));
}

async function callOpenRouter(part, sk) {
  const body = {
    model: OR_MODEL,
    max_tokens: part === 'main' ? 7000 : part === 'epi' || part === 'mid' ? 3000 : 14000,
    reasoning: { effort: OR_EFFORT },
    messages: [{ role: 'system', content: SYS }, { role: 'user', content: ASK[part] + '\n' + JSON.stringify(sk) }],
    response_format: { type: 'json_schema', json_schema: { name: 'story_' + part, strict: true, schema: part === 'eps' ? EPS_SCHEMA : part === 'cells' ? CELLS_SCHEMA : part === 'epi' ? EPI_SCHEMA : part === 'mid' ? MID_SCHEMA : MAIN_SCHEMA } },
  };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), part === 'main' || part === 'epi' || part === 'mid' ? 110000 : 220000);
  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + OR_KEY, 'Content-Type': 'application/json', 'X-Title': 'Tumanny Kompas' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error('OpenRouter ' + r.status + ': ' + ((j && j.error && j.error.message) || 'ошибка'));
    const u = j && j.usage;
    if (u) console.log(`[летописец] ${part}: ${OR_MODEL}, вход ${u.prompt_tokens}, выход ${u.completion_tokens}${u.cost != null ? ', $' + u.cost : ''}`);
    const choice = j && j.choices && j.choices[0];
    if (choice && choice.finish_reason === 'length') throw new Error('ответ оборвался по лимиту токенов');
    return parseJSON(choice && choice.message && choice.message.content);
  } finally { clearTimeout(timer); }
}

function mock(part, sk) {
  if (part === 'main') return {
    title: 'Экспедиция к Тихим Холмам',
    intro: 'Туман сегодня пахнет мёдом и железом. Проверочный текст летописца.',
    twist: 'Проверочная тайна: заказчица картографа когда-то работала на Консорциум.',
    regions: (sk.regions || []).map(r => ({ id: r.id, name: r.terrain + ' Шепчущих Ветров' })),
    quests: (sk.quests || []).map(q => ({ n: q.n, name: q.template + ' (летопись)', giver: 'Мельник Тарас', hook: 'Проверочная завязка: ' + q.hook, resolution: 'Проверочная развязка.',
      steps: q.steps.map(s => ({ place: s.place + ' у ручья', scene: 'Проверочная сцена.', options: s.options.map(o => o.label + '!'), win: 'Получилось!', fail: 'Не вышло.' })) })),
  };
  if (part === 'mid') return { title: 'Старый должник', text: 'Проверочная сцена середины: решений ' + (sk.decisions || []).length + '.', options: [{ label: 'Помочь', stat: 'cha', win: 'Помогли.', fail: 'Не вышло.', reward: 'settlers', cost: 'gold' }, { label: 'Пройти мимо', stat: 'none', win: 'Мимо.', fail: 'Мимо.', reward: 'xp', cost: 'sanity' }, { label: 'Потребовать долг', stat: 'str', win: 'Отдал.', fail: 'Сбежал.', reward: 'gold', cost: 'settlers' }] };
  if (part === 'epi') return { title: 'Проверочный эпилог', text: 'Проверочный эпилог: исход ' + sk.ending + ', решений ' + (sk.decisions || []).length + '.' };
  if (part === 'eps') return { eps: (sk.eps || []).map(c => ({ i: c.i, title: c.title + ' (летопись)', nodes: c.nodes.map(n => ({ id: n.id, x: 'Проверочная сцена: ' + n.ref })), options: c.options.map(o => ({ key: o.key, l: o.ref + '!' })) })) };
  return { cells: (sk.cells || []).map(c => ({ i: c.i, title: c.title + ' (летопись)', text: 'Проверочный текст встречи.', options: c.options.map(o => ({ label: o.label + '!', win: 'Проверочный успех.', fail: 'Проверочная неудача.' })) })) };
}

// лимиты: на адрес в час и на весь сервер в сутки
const ipHits = new Map();
let day = new Date().toDateString(), dayCount = 0;
function allow(ip) {
  const now = Date.now(), today = new Date().toDateString();
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= DAILY_LIMIT) return 'Летописец устал: дневной лимит сервера исчерпан.';
  const list = (ipHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= IP_HOURLY) return 'Слишком много историй за час. Попробуйте позже.';
  list.push(now); ipHits.set(ip, list); dayCount++;
  return null;
}

async function generate(part, sk, ip) {
  if (!enabled()) throw new Error('Летописец не настроен на сервере.');
  if (!['main', 'cells', 'eps', 'epi', 'mid'].includes(part)) throw new Error('Неизвестная часть.');
  const why = allow(ip);
  if (why) { const e = new Error(why); e.status = 429; throw e; }
  let raw, lastErr;
  for (let k = 0; k < 2; k++) {
    try { raw = MOCK ? mock(part, sk) : await callOpenRouter(part, sk); break; }
    catch (e) { lastErr = e; console.warn('[летописец] попытка', k + 1, e.message); if (e.name === 'AbortError') break; }
  }
  if (!raw) throw lastErr || new Error('нет ответа');
  if (part === 'epi') return { title: str(raw.title, 80), text: str(raw.text, 2000) };
  if (part === 'mid') { const R = ['xp', 'gold', 'sanity', 'reveal', 'oil', 'settlers', 'consortium', 'voices'], C = ['none', 'hp', 'sanity', 'gold', 'settlers', 'consortium', 'voices'], ST = ['str', 'agi', 'mind', 'cha', 'none'];
    const opts = (Array.isArray(raw.options) ? raw.options : []).slice(0, 3).map(o => ({ label: str(o.label, 40), stat: ST.includes(o.stat) ? o.stat : 'none', win: str(o.win, 400), fail: str(o.fail, 400), reward: R.includes(o.reward) ? o.reward : 'xp', cost: C.includes(o.cost) ? o.cost : 'none' })).filter(o => o.label && o.win);
    if (!str(raw.title, 80) || !str(raw.text, 900) || opts.length < 2) throw new Error('пустая сцена'); return { title: str(raw.title, 80), text: str(raw.text, 900), options: opts }; }
  return part === 'main' ? cleanMain(raw, sk) : part === 'eps' ? cleanEps(raw, sk) : cleanCells(raw, sk);
}

module.exports = { generate, enabled, model: () => (MOCK ? 'проверочный режим' : OR_MODEL) };
