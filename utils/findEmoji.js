const emoji = require('node-emoji');

function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s_:-]+/g, '');
}

const unicode = emoji.search('').map(({ name, emoji: symbol }) => {
  const chars = symbol.includes('\u200d') ? symbol : symbol.replace(/\ufe0f/g, '');
  const code = Array.from(chars, c => c.codePointAt(0).toString(16)).join('-');
  return { title: name, image: 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/' + code + '.png' };
});

function discordEmoji(title, id, animated) {
  return { title, image: 'https://cdn.discordapp.com/emojis/' + id + (animated ? '.gif' : '.png') };
}

function matches(items, query) {
  const key = normalize(query);
  const exact = [], partial = [];
  for (const item of items) {
    const name = normalize(item.title);
    if (item.title.toLowerCase() === query.toLowerCase() || (key && key === name)) exact.push(item);
    else if (key && name.includes(key)) partial.push(item);
  }
  return exact.concat(partial);
}

module.exports = async function findEmoji(api, input, guild) {
  const text = input.trim();
  const custom = text.match(/^<(a?):(\w+):(\d{17,20})>$/);
  if (custom) return [discordEmoji(custom[2], custom[3], custom[1])];
  const query = emoji.find(text)?.key || text.replace(/^:|:$/g, '').trim();
  if (!query) return [];
  const server = Array.from(guild.emojis.cache.values(), e => discordEmoji(e.name, e.id, e.animated));
  const local = matches([...server, ...unicode], query);
  if (local.length && normalize(local[0].title) === normalize(query)) return local;

  const catalog = await api.emojis().catch(() => null);
  const results = matches([...server, ...unicode, ...(catalog || [])], query);
  const unique = [...new Map(results.map(item => [item.title.toLowerCase(), item])).values()];
  if (unique.length || !/^[\w -]{2,64}$/.test(query)) return unique;
  return api.searchEmotes(query);
};