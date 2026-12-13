const QRCode = require('qrcode');
const { EmbedBuilder, ApplicationCommandOptionType } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'wikipedia',
  category: '⚙Misc',
  description: 'Shows results from Wikipedia',
  options: [{
    name: 'query',
    description: 'The query to search for',
    type: ApplicationCommandOptionType.String,
    required: true,
  }],
  callback: remoteCommand(async (api, interaction) => {
    const page = await api.wiki(interaction.options.getString('query'));
    if (!page) return { content: 'No Wikipedia results found. Try another search.' };
    const embed = new EmbedBuilder().setTitle(page.title.slice(0, 256)).setURL(page.url)
      .setDescription(page.summary.length > 4096 ? page.summary.slice(0, 4095) + '…' : page.summary)
      .setColor('#20ff03');
    const attachment = await QRCode.toBuffer(page.url, { width: 256, margin: 4 });
    embed.setImage('attachment://wiki-qr.png');
    return { embeds: [embed], files: [{ attachment, name: 'wiki-qr.png' }] };
  }, true),
};
