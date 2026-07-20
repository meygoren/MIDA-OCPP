// In-memory map of server-initiated Calls awaiting a CallResult/CallError, keyed by
// message ID. Populated by ocpp/commands/sendCommand.js, drained by ocpp/handler.js
// when the matching reply arrives (or by the 30s timeout in sendCommand.js).
const pendingCalls = new Map();

module.exports = pendingCalls;
