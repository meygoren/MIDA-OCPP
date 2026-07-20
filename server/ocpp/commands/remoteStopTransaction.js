const sendCommand = require('./sendCommand');

module.exports = async function remoteStopTransaction(chargerId, { transactionId }) {
  return sendCommand(chargerId, 'RemoteStopTransaction', { transactionId });
};
