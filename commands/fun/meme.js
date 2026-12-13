const { EmbedBuilder } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'meme',
  category: '😀fun',
  description: 'Get a random meme!',
  callback: remoteCommand(async (api, interaction) => {
    const meme = await api.meme();
    const embed = new EmbedBuilder().setTitle(meme.name.slice(0, 256)).setImage(meme.url)
      .setColor('#ff69b4').setFooter({ text: 'Requested by ' + interaction.user.tag }).setTimestamp();
    return { embeds: [embed] };
  }),
};
