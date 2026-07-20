const sendCommand = require('./sendCommand');

module.exports = async function changeConfiguration(chargerId, { key, value }) {
  return sendCommand(chargerId, 'ChangeConfiguration', { key, value });
};
