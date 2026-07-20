const sendCommand = require('./sendCommand');

module.exports = async function clearCache(chargerId) {
  return sendCommand(chargerId, 'ClearCache', {});
};
