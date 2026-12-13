const { EmbedBuilder } = require('discord.js');

module.exports = function exam(name, title, dates, color) {
  const schedule = dates.map(date => ({
    label: date.split('-').reverse().join('/'),
    start: Date.parse(date + 'T07:00:00+07:00'),
  }));
  return {
    name,
    category: '⏳Đếm ngược',
    description: 'Đếm ngược ' + title + ' 2027 (lịch dự kiến)',
    async callback(client, interaction) {
      const now = Date.now();
      const embed = new EmbedBuilder()
        .setTitle('⏳ ' + title + ' 2027')
        .setColor(now >= schedule.at(-1).start ? '#ff6b6b' : color)
        .setFooter({ text: 'Lịch dự kiến • Giờ Việt Nam (UTC+7)' })
        .setTimestamp(now);
      schedule.forEach(({ label, start }, index) => {
        const seconds = Math.ceil((start - now) / 1000);
        const phase = schedule.length > 1 ? 'Đợt ' + (index + 1) : 'Ngày thi';
        embed.addFields({
          name: phase + ' • ' + label + ' lúc 07:00',
          value: seconds <= 0 ? 'Đã đến giờ thi.' :
            `Còn ${Math.floor(seconds / 86400)} ngày ${Math.floor(seconds / 3600) % 24} giờ ${Math.floor(seconds / 60) % 60} phút ${seconds % 60} giây`,
        });
      });
      return interaction.reply({ embeds: [embed] });
    },
  };
};
