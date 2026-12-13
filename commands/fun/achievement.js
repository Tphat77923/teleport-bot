const { ApplicationCommandOptionType } = require('discord.js');
const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'achievement',
  category: '😀fun',
  description: 'Get an achievement!',
  options: [{
    name: 'text',
    description: 'The text for the achievement',
    type: ApplicationCommandOptionType.String,
    required: true,
  }],
  callback: remoteCommand(async (api, interaction) => {
    const { createCanvas } = require('canvas');
    const canvas = createCanvas(720, 144);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#999';
    ctx.fillRect(0, 0, 720, 144);
    ctx.fillStyle = '#191919';
    ctx.fillRect(6, 6, 708, 132);
    // Pixel-art gold cup.
    ctx.fillStyle = '#ffbf23';
    for (const [x, y, w, h] of [[3,3,6,5],[2,4,1,3],[9,4,1,3],[4,8,4,1],[5,9,2,2],[3,11,6,1]]) {
      ctx.fillRect(x * 10, y * 10, w * 10, h * 10);
    }
    ctx.font = 'bold 36px monospace';
    ctx.fillText('Achievement Get!', 132, 60);
    ctx.fillStyle = '#fff';
    ctx.font = '32px sans-serif';
    ctx.fillText(interaction.options.getString('text').replace(/\\s+/g, ' '), 132, 108, 560);
    return { content: 'Congratulations, you have a Minecraft achievement!',
      files: [{ attachment: canvas.toBuffer('image/png'), name: 'achievement.png' }] };
  }),
};
