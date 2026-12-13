const findEmoji = require('../../utils/findEmoji');
const { ApplicationCommandOptionType, ButtonBuilder, ButtonStyle, MessageFlags, PermissionFlagsBits,
  EmbedBuilder, ActionRowBuilder } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'findemoji',
  description: 'Find an emoji from a given name',
  category: '⚙Misc',
  options: [{ name: 'emoji', description: 'The emoji you want to find',
    type: ApplicationCommandOptionType.String, required: true }],
  permissionsRequired: [PermissionFlagsBits.ManageMessages],
  callback: remoteCommand(async (api, interaction) => {
    const matches = await findEmoji(api, interaction.options.getString('emoji'), interaction.guild);
    if (!matches.length) return { content: 'No matches. Try heart, :smile: or paste an emoji.' };

    let page = 0;
    function render() {
      const item = matches[page];
      return new EmbedBuilder().setTitle(item.title.slice(0, 256)).setImage(item.image)
        .setURL(item.slug ? 'https://emoji.gg/emoji/' + encodeURIComponent(item.slug) : item.image)
        .setColor('00FFFF').setFooter({ text: `Emoji ${page + 1}/${matches.length}` });
    }
    const row = new ActionRowBuilder().addComponents(
      ...[['prev', 'Previous', ButtonStyle.Primary], ['next', 'Next', ButtonStyle.Primary],
        ['add', 'Add Emoji', ButtonStyle.Success], ['cancel', 'Cancel', ButtonStyle.Danger]]
        .map(([id, label, style]) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style))
    );
    const msg = await interaction.editReply({ embeds: [render()], components: [row] });
    const collector = msg.createMessageComponentCollector({
      filter: button => button.user.id === interaction.user.id, time: 120000,
    });
    collector.on('collect', async button => {
      try {
        if (button.customId === 'add') {
          const item = matches[page];
          await button.deferUpdate();
          collector.stop();
          const host = new URL(item.image).host;
          if (!['cdn3.emoji.gg', 'github.githubassets.com', 'cdn.jsdelivr.net', 'cdn.discordapp.com', 'cdn.7tv.app'].includes(host)) {
            throw new Error('Unexpected emoji source');
          }
          const { attachment } = await api.image(item.image, host, 'emoji');
          const name = item.title.replace(/\W/g, '_').slice(0, 32).padEnd(2, '_');
          const created = await interaction.guild.emojis.create({ attachment, name });
          await button.followUp({ content: 'Successfully added ' + created });
        } else if (button.customId === 'cancel') {
          collector.stop();
          await button.deferUpdate();
        } else {
          page = Math.max(0, Math.min(matches.length - 1, page + (button.customId === 'next' ? 1 : -1)));
          await button.update({ embeds: [render()] });
        }
      } catch {
        await interaction.followUp({ content: 'Unable to complete the emoji action.', flags: MessageFlags.Ephemeral }).catch(console.error);
      }
    });
    collector.on('end', () => msg.edit({ components: [] }).catch(console.error));
  }, true),
};
