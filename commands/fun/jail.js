const { EmbedBuilder, ApplicationCommandOptionType } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'jail',
  category: '😀fun',
  description: 'Jail your friend!',
  options: [{
    name: 'user',
    description: 'The user you want to jail',
    type: ApplicationCommandOptionType.User,
    required: true,
  }],
  callback: remoteCommand(async (api, interaction) => {
    const user = interaction.options.getUser('user');
    const file = await api.jail(user.displayAvatarURL({ extension: 'png', size: 256 }));
    const embed = new EmbedBuilder().setDescription(user.username + ' is going to jail!')
      .setImage('attachment://' + file.name);
    return { embeds: [embed], files: [file] };
  }),
};
