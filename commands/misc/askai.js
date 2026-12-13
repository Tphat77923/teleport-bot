const { EmbedBuilder, ApplicationCommandOptionType } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'askai',
  category: '⚙Misc',
  description: 'Ask the AI a question',
  options: [{
    name: 'question',
    description: 'The question you want to ask the AI',
    type: ApplicationCommandOptionType.String,
    required: true,
  }],
  callback: remoteCommand(async (api, interaction) => {
    const answer = await api.ask(interaction.options.getString('question'));
    const embed = new EmbedBuilder().setTitle('AI Response').setColor('#cb05f7')
      .setDescription(answer.length > 4096 ? answer.slice(0, 4095) + '…' : answer)
      .setFooter({ text: 'Requested by ' + interaction.user.tag }).setTimestamp();
    return { embeds: [embed], files: answer.length > 4096 ?
      [{ attachment: Buffer.from(answer), name: 'answer.txt' }] : [] };
  }),
};
