const sendCommand = require('./sendCommand');

module.exports = async function getConfiguration(chargerId, { key } = {}) {
  const payload = Array.isArray(key) && key.length > 0 ? { key } : {};
  return sendCommand(chargerId, 'GetConfiguration', payload);
};
