const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'advice',
  category: '😀fun',
  description: 'Get random advice!',
  callback: remoteCommand(async (api) => {
    return { content: await api.advice() };
  }),
};
