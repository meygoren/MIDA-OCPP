const crypto = require('crypto');
const supabase = require('../../db/supabase');
const connections = require('../../state/connections');
const pendingCalls = require('../../state/pendingCalls');

const TIMEOUT_MS = 30 * 1000;

async function logMessage(chargerId, action, messageId, payload) {
  try {
    await supabase.from('ocpp_logs').insert({
      charger_id: chargerId,
      direction: 'outgoing',
      message_type: 2,
      action,
      message_id: messageId,
      payload: payload ?? {},
    });
  } catch (err) {
    console.error(`Failed to log outgoing command for ${chargerId}:`, err.message);
  }
}

// Sends a Call to a connected charger and resolves with its CallResult payload, or
// rejects on CallError / not-connected / a 30s timeout. Every command module in this
// directory is a thin wrapper around this.
async function sendCommand(chargerId, action, payload = {}) {
  const ws = connections.get(chargerId);
  if (!ws || ws.readyState !== ws.OPEN) {
    throw new Error(`${chargerId} is not currently connected`);
  }

  const messageId = crypto.randomUUID();
  await logMessage(chargerId, action, messageId, payload);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pendingCalls.delete(messageId);
      reject(new Error(`Timed out waiting for a response to ${action}`));
    }, TIMEOUT_MS);

    pendingCalls.set(messageId, {
      resolve: (result) => {
        clearTimeout(timeout);
        resolve(result);
      },
      reject: (err) => {
        clearTimeout(timeout);
        reject(err);
      },
    });

    ws.send(JSON.stringify([2, messageId, action, payload]), (err) => {
      if (err) {
        clearTimeout(timeout);
        pendingCalls.delete(messageId);
        reject(err);
      }
    });
  });
}

module.exports = sendCommand;
