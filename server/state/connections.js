// In-memory map of active OCPP WebSocket connections, keyed by chargePointId.
// Kept separate from the database — this is transport state, not persisted state.
const connections = new Map();

function set(chargePointId, ws) {
  connections.set(chargePointId, ws);
}

function get(chargePointId) {
  return connections.get(chargePointId);
}

function remove(chargePointId) {
  connections.delete(chargePointId);
}

function isConnected(chargePointId) {
  const ws = connections.get(chargePointId);
  return !!ws && ws.readyState === ws.OPEN;
}

function listConnectedIds() {
  return Array.from(connections.keys());
}

module.exports = { set, get, remove, isConnected, listConnectedIds };
