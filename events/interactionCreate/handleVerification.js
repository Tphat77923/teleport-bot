const {
  MessageFlags, EmbedBuilder, ButtonBuilder, AttachmentBuilder, ModalBuilder,
  TextInputBuilder, ActionRowBuilder, ButtonStyle, TextInputStyle,
} = require('discord.js');
const { randomInt } = require('node:crypto');
const Verification = require('../../models/Verification');
const { CaptchaGenerator } = require('captcha-canvas');
const Dms = require('../../models/dms');

const retry = 'Please click Verify again in the server to get a new CAPTCHA.';

async function sendCaptcha(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { guild, member } = interaction;
  const config = await Verification.findOne({ guildId: guild.id });
  if (!config) return interaction.editReply('No verification system found in this server!');
  const role = await guild.roles.fetch(config.roleId);
  if (!role) return interaction.editReply('Verification role missing. Please contact an admin.');
  if (member.roles.cache.has(role.id) ||
      (config.removeRoleId && !member.roles.cache.has(config.removeRoleId))) {
    return interaction.editReply('You are already verified!');
  }

  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const captcha = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
  const buffer = await new CaptchaGenerator().setDimension(150, 450)
    .setCaptcha({ text: captcha, size: 40, color: '#8803fc' }).generate();
  const button = new ButtonBuilder().setStyle(ButtonStyle.Primary)
    .setLabel('Submit').setCustomId('capButton:' + interaction.id).setEmoji('✅');
  const embed = new EmbedBuilder().setTitle('Verification System')
    .setDescription(config.message || 'Enter the code using the Submit button below.')
    .setColor('#a205f7').setFooter({ text: guild.name })
    .setImage('attachment://captcha.png');

  // The schema allows one active challenge per user, across all servers.
  const userId = interaction.user.id;
  await Dms.updateOne({ userId }, {
    $set: { guildId: guild.id, captcha, challengeId: interaction.id },
  }, { upsert: true });
  try {
    await member.send({
      embeds: [embed], files: [new AttachmentBuilder(buffer, { name: 'captcha.png' })],
      components: [new ActionRowBuilder().addComponents(button)],
    });
  } catch (error) {
    await Dms.deleteOne({ userId, challengeId: interaction.id });
    if (error.code === 50007) return interaction.editReply('Please enable DMs and try again.');
    throw error;
  }
  return interaction.editReply('Check your DMs for the CAPTCHA.');
}

function showCaptcha(interaction, id) {
  const answer = new TextInputBuilder().setCustomId('answer').setLabel('Captcha Answer')
    .setStyle(TextInputStyle.Short).setRequired(true).setMinLength(6).setMaxLength(6);
  const modal = new ModalBuilder().setTitle('Submit CAPTCHA').setCustomId('capModalverify:' + id)
    .addComponents(new ActionRowBuilder().addComponents(answer));
  return interaction.showModal(modal);
}

async function submitCaptcha(client, interaction, challengeId) {
  await interaction.deferReply();
  const userId = interaction.user.id;
  const query = { userId, challengeId };
  const session = await Dms.findOne(query);
  if (!session) return interaction.editReply(retry);
  if (interaction.fields.getTextInputValue('answer').trim().toLowerCase() !== session.captcha) {
    return interaction.editReply('Incorrect CAPTCHA. Click Submit to try again.');
  }
  const { guildId } = session;
  const config = await Verification.findOne({ guildId });
  if (!config) return interaction.editReply(retry);
  const guild = client.guilds.cache.get(guildId) ?? await client.guilds.fetch(guildId);
  if (!guild) return interaction.editReply('Server unavailable. ' + retry);
  const member = await guild.members.fetch(userId);
  const role = await guild.roles.fetch(config.roleId);
  if (!member || !role) return interaction.editReply('Member or role missing. Please contact an admin.');
  if (!member.roles.cache.has(role.id)) {
    if (config.removeRoleId && !member.roles.cache.has(config.removeRoleId)) {
      return interaction.editReply('You are no longer eligible for this role.');
    }
    await member.roles.add(role);
  }
  await Dms.deleteOne(query);
  return interaction.editReply('You have been verified!');
}

module.exports = async (client, interaction) => {
  try {
    if (interaction.isButton()) {
      if (interaction.customId === 'subverify') return await sendCaptcha(interaction);
      if (interaction.customId === 'capButton') return await interaction.reply(retry);
      if (interaction.customId.startsWith('capButton:')) {
        return await showCaptcha(interaction, interaction.customId.split(':')[1]);
      }
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId === 'capModalverify') return await interaction.reply(retry);
      if (interaction.customId.startsWith('capModalverify:')) {
        return await submitCaptcha(client, interaction, interaction.customId.split(':')[1]);
      }
    }
  } catch (error) {
    console.error('Verification failed:', error.code ?? error.name);
    const message = error.code === 50013
      ? 'The bot cannot assign this role. Please ask an admin to check role permissions.'
      : 'Verification unavailable. ' + retry;
    if (interaction.deferred) await interaction.editReply(message).catch(console.error);
    else if (!interaction.replied) await interaction.reply({ content: message, flags: MessageFlags.Ephemeral }).catch(console.error);
  }
};