const areCommandsDifferent = require('../../utils/areCmdsDifferent');
const getApplicationCommands = require('../../utils/getApplicationCmds');
const getLocalCommands = require('../../utils/getLocalCommands');
const { deleteAllCommands, testServer} = require('../../config.json');
const { REST, Routes } = require('discord.js');

module.exports = async (client) => {
  try {

    require('dotenv').config();
    const token = process.env.TOKEN;
    if (deleteAllCommands === true) {
      const rest = new REST().setToken(token);
      await rest.put(Routes.applicationCommands(client.application.id), { body: [] });
    }
    const localCommands = getLocalCommands();
    const applicationCommands = await getApplicationCommands(
      client
    );

        // Delete commands that exist in the application but not in local
    for (const applicationCommand of applicationCommands.cache.values()) {
      const localCommand = localCommands.find((cmd) => cmd.name === applicationCommand.name);
      if (!localCommand) {
        await applicationCommands.delete(applicationCommand.id);
        console.log(`❌ Deleted command "${applicationCommand.name}".`);
      }
    }

    let testCommands;
    if (testServer && client.guilds.cache.has(testServer)) {
      try {
        const manager = client.guilds.cache.get(testServer).commands;
        const commands = await manager.fetch();
        testCommands = manager;
        for (const command of commands.values()) {
          if (!localCommands.some(local => local.name === command.name)) {
            await command.delete();
          }
        }
      } catch (error) {
        console.warn('Test server command sync failed:', error.message);
      }
    } else if (testServer) {
      console.warn('Test server unavailable. Check config.json testServer and bot membership. Syncing global commands only.');
    }

    for (const localCommand of localCommands) {
      const { name, description, options } = localCommand;
      const manager = localCommand.testOnly ? testCommands : applicationCommands;
      if (!manager) continue;
      const existing = manager.cache.find(command => command.name === name);
      if (existing) {
        if (areCommandsDifferent(existing, localCommand)) {
          await manager.edit(existing.id, { description, options });
          console.log('Updated command /' + name);
        }
      } else if (!localCommand.deleted) {
        await manager.create({ name, description, options });
        console.log('Registered command /' + name);
      }
    }
  } catch (error) {
    console.error('Command registration failed:', error);
  }
};
