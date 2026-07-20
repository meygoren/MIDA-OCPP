const sendCommand = require('./sendCommand');

module.exports = async function unlockConnector(chargerId, { connectorId }) {
  return sendCommand(chargerId, 'UnlockConnector', { connectorId });
};
