const sendCommand = require('./sendCommand');

module.exports = async function getDiagnostics(chargerId, { location }) {
  return sendCommand(chargerId, 'GetDiagnostics', { location });
};
