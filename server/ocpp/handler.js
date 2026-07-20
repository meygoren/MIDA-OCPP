const supabase = require('../db/supabase');
const pendingCalls = require('../state/pendingCalls');

const actionHandlers = {
  BootNotification: require('./messages/bootNotification'),
  Heartbeat: require('./messages/heartbeat'),
  StatusNotification: require('./messages/statusNotification'),
  StartTransaction: require('./messages/startTransaction'),
  StopTransaction: require('./messages/stopTransaction'),
  MeterValues: require('./messages/meterValues'),
  Authorize: require('./messages/authorize'),
  FirmwareStatusNotification: require('./messages/firmwareStatusNotification'),
  DataTransfer: require('./messages/dataTransfer'),
  // No dedicated file — just an acknowledgement, per the OCPP message map.
  DiagnosticsStatusNotification: async () => ({}),
};

async function logMessage(chargerId, direction, messageType, action, messageId, payload) {
  try {
    await supabase.from('ocpp_logs').insert({
      charger_id: chargerId,
      direction,
      message_type: messageType,
      action: action || null,
      message_id: messageId ?? null,
      payload: payload ?? {},
    });
  } catch (err) {
    console.error(`Failed to log OCPP message for ${chargerId}:`, err.message);
  }
}

async function handleMessage(ws, chargerId, raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    console.error(`Malformed OCPP frame from ${chargerId}:`, raw);
    return;
  }
  if (!Array.isArray(msg) || msg.length < 2) return;

  const [messageType, messageId] = msg;

  if (messageType === 2) {
    const action = msg[2];
    const payload = msg[3] || {};
    await logMessage(chargerId, 'incoming', 2, action, messageId, payload);

    const handlerFn = actionHandlers[action];
    if (!handlerFn) {
      const errorResponse = [4, messageId, 'NotImplemented', `No handler for action ${action}`, {}];
      ws.send(JSON.stringify(errorResponse));
      await logMessage(chargerId, 'outgoing', 4, action, messageId, {});
      return;
    }

    try {
      const responsePayload = await handlerFn(chargerId, payload);
      const response = [3, messageId, responsePayload];
      ws.send(JSON.stringify(response));
      await logMessage(chargerId, 'outgoing', 3, action, messageId, responsePayload);
    } catch (err) {
      console.error(`Handler error for ${action} from ${chargerId}:`, err);
      const errorResponse = [4, messageId, 'InternalError', err.message, {}];
      ws.send(JSON.stringify(errorResponse));
      await logMessage(chargerId, 'outgoing', 4, action, messageId, {});
    }
    return;
  }

  if (messageType === 3 || messageType === 4) {
    // CallResult / CallError sent in reply to a server-initiated Call (Phase 2 commands).
    await logMessage(chargerId, 'incoming', messageType, null, messageId, msg.slice(2));

    const pending = pendingCalls.get(messageId);
    if (pending) {
      pendingCalls.delete(messageId);
      if (messageType === 3) {
        pending.resolve(msg[2]);
      } else {
        const [, , errorCode, errorDescription] = msg;
        pending.reject(new Error(`${errorCode}: ${errorDescription}`));
      }
    }
  }
}

module.exports = { handleMessage };
