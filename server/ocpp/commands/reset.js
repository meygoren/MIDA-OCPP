const sendCommand = require('./sendCommand');

module.exports = async function reset(chargerId, { type } = {}) {
  return sendCommand(chargerId, 'Reset', { type: type === 'Hard' ? 'Hard' : 'Soft' });
};
