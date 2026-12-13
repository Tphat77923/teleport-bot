const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'cat',
  category: '😀fun',
  description: 'Get a random cat image!',
  callback: remoteCommand(async (api) => {
    return { files: [await api.pet('cat')] };
  }),
};
