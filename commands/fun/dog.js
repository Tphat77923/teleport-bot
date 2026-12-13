const remoteCommand = require('../../utils/remoteCommand');

module.exports = {
  name: 'dog',
  category: '😀fun',
  description: 'Get a random dog image!',
  callback: remoteCommand(async (api) => {
    return { files: [await api.pet('dog')] };
  }),
};
