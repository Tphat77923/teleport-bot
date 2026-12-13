async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'TeleportBot/1.0 (https://tphat77923.github.io/teleport/)' },
    signal: AbortSignal.timeout(15000),
    ...options,
    redirect: 'error',
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response;
}

async function json(url, options) {
  return (await request(url, options)).json();
}

function valid(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Missing response text');
  return value.trim();
}

async function image(url, host, name) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.host !== host) throw new Error('Unexpected image host');
  const response = await request(url);
  const type = response.headers.get('content-type')?.split(';')[0];
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' }[type];
  if (!ext) throw new Error('Invalid image type');
  const attachment = Buffer.from(await response.arrayBuffer());
  if (!attachment.length || attachment.length > 10 * 1024 * 1024) throw new Error('Invalid image size');
  return { attachment, name: name + '.' + ext };
}

async function advice() {
  return valid((await json('https://api.adviceslip.com/advice')).slip?.advice).slice(0, 2000);
}

async function pet(kind) {
  const data = await json('https://nekos.life/api/v2/img/' + (kind === 'cat' ? 'meow' : 'woof'));
  return image(data.url, 'cdn.nekos.life', kind);
}

function jail(avatar) {
  return image('https://api.popcat.xyz/jail?' + new URLSearchParams({ image: avatar }), 'api.popcat.xyz', 'jail');
}

async function meme() {
  const data = await json('https://api.imgflip.com/get_memes');
  const memes = data.success && data.data?.memes?.filter(m =>
    typeof m?.name === 'string' && m.name.trim() && m.url?.startsWith('https://i.imgflip.com/'));
  if (!memes?.length) throw new Error('No memes');
  return memes[Math.floor(Math.random() * memes.length)];
}

let catalog, expires = 0;
async function emojis() {
  if (Date.now() < expires) return catalog;
  try {
    const entries = await json('https://emoji.gg/api');
    const items = entries.filter(e => typeof e?.title === 'string' && e.title.trim() &&
      e.image?.startsWith('https://cdn3.emoji.gg/') && e.slug);
    if (!items.length) throw new Error('Empty catalog');
    catalog = items;
  } catch {
    const entries = await json('https://api.github.com/emojis');
    catalog = Object.entries(entries)
      .filter(([, url]) => typeof url === 'string' && url.startsWith('https://github.githubassets.com/'))
      .map(([title, image]) => ({ title, image }));
    if (!catalog.length) throw new Error('Empty fallback catalog');
  }
  expires = Date.now() + 600000;
  return catalog;
}

async function searchEmotes(query) {
  const data = await json('https://7tv.io/v3/gql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      query: 'query Search($term: String!) { emotes(query: $term, limit: 25) { items { id name animated } } }',
      variables: { term: query },
    }),
  });
  const items = data.data?.emotes?.items;
  if (!Array.isArray(items)) throw new Error('7TV search unavailable');
  return items.filter(e => /^[a-z0-9]{20,32}$/i.test(e?.id) && typeof e.name === 'string' && e.name.trim())
    .map(e => ({ title: e.name, image: 'https://cdn.7tv.app/emote/' + e.id + (e.animated ? '/2x.gif' : '/2x.png') }));
}

async function wiki(query) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', generator: 'search',
    gsrsearch: query, gsrlimit: '1', prop: 'extracts', exintro: '1', explaintext: '1',
  });
  const data = await json('https://en.wikipedia.org/w/api.php?' + params);
  if (data.error || !('batchcomplete' in data)) throw new Error('Wikipedia query failed');
  const page = data.query?.pages?.[0];
  if (!page && !data.query) return null;
  return { title: valid(page?.title), summary: valid(page.extract), url: 'https://en.wikipedia.org/?curid=' + page.pageid };
}

async function ask(prompt) {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('Missing GOOGLE_API_KEY');
  const model = encodeURIComponent(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
  const data = await json('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal: AbortSignal.timeout(60000),
  });
  return valid(data.candidates?.[0]?.content?.parts?.filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text).join(''));
}

module.exports = { advice, pet, jail, meme, emojis, searchEmotes, wiki, ask, image };
