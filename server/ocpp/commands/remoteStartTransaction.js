const sendCommand = require('./sendCommand');

module.exports = async function remoteStartTransaction(chargerId, { connectorId, idTag }) {
  return sendCommand(chargerId, 'RemoteStartTransaction', { connectorId, idTag });
};
