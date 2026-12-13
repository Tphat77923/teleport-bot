const api = require('./api');

module.exports = function remoteCommand(run, guildOnly = false) {
  return async (client, interaction) => {
    if (guildOnly && !interaction.inGuild()) {
      return interaction.reply({ content: 'You can only run this command inside a server.', ephemeral: true });
    }
    await interaction.deferReply();
    try {
      const response = await run(api, interaction);
      if (response) return await interaction.editReply({ allowedMentions: { parse: [] }, ...response });
    } catch (error) {
      console.error(interaction.commandName, error.name, error.message);
      return interaction.editReply('This service is currently unavailable. Please try again later.');
    }
  };
};
