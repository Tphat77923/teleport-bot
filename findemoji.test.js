const test = require('node:test');
const assert = require('node:assert/strict');
const findEmoji = require('./utils/findEmoji');

const guild = { emojis: { cache: new Map([
  ['123456789012345678', { id: '123456789012345678', name: 'Happy_Pepe', animated: true }],
]) } };

test('exact emoji, shortcode and server names work offline', async () => {
  for (const query of ['heart', ':heart:', '❤️']) {
    const [first] = await findEmoji({}, query, guild);
    assert.equal(first.title, 'heart');
    assert.match(first.image, /2764\.png$/);
  }
  for (const query of ['happy pepe', '<a:Happy_Pepe:123456789012345678>']) {
    const [first] = await findEmoji({}, query, guild);
    assert.equal(first.image, 'https://cdn.discordapp.com/emojis/123456789012345678.gif');
  }
});

test('custom search falls back when catalog is unavailable or has no match', async () => {
  for (const emojis of [async () => [], async () => { throw Error('offline'); }]) {
    const api = { emojis, searchEmotes: async name => [{ title: name }] };
    const [item] = await findEmoji(api, 'pepe', { emojis: { cache: new Map() } });
    assert.equal(item.title, 'pepe');
  }
});
