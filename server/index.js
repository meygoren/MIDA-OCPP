require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');

const supabase = require('./db/supabase');
const connections = require('./state/connections');
const { handleMessage } = require('./ocpp/handler');
const { sendOfflineAlert } = require('./services/alertService');

const chargersRouter = require('./routes/chargers');
const sessionsRouter = require('./routes/sessions');
const logsRouter = require('./routes/logs');
const rfidRouter = require('./routes/rfid');
const issuesRouter = require('./routes/issues');
const customersRouter = require('./routes/customers');
const adminRouter = require('./routes/admin');
const meRouter = require('./routes/me');
const exportRouter = require('./routes/export');
const notificationsRouter = require('./routes/notifications');
const commandsRouter = require('./routes/commands');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/chargers', chargersRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/logs', logsRouter);
app.use('/api/rfid', rfidRouter);
app.use('/api/issues', issuesRouter);
app.use('/api/customers', customersRouter);
app.use('/api/admin', adminRouter);
app.use('/api/me', meRouter);
app.use('/api/export', exportRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/commands', commandsRouter);

const server = http.createServer(app);
const wss = new WebSocketServer({
  noServer: true,
  // Echo back the ocpp1.6 subprotocol — several charger vendors reject the connection
  // if the server doesn't confirm it in the handshake response.
  handleProtocols: (protocols) => {
    if (protocols.has('ocpp1.6')) return 'ocpp1.6';
    const [first] = protocols;
    return first || false;
  },
});

server.on('upgrade', (req, socket, head) => {
  const match = req.url.match(/^\/ocpp\/([^/?]+)/);
  if (!match) {
    socket.destroy();
    return;
  }
  const chargePointId = decodeURIComponent(match[1]);

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req, chargePointId);
  });
});

wss.on('connection', (ws, req, chargePointId) => {
  console.log(`Charger connected: ${chargePointId}`);
  connections.set(chargePointId, ws);

  ws.on('message', (raw) => {
    handleMessage(ws, chargePointId, raw.toString());
  });

  ws.on('close', async () => {
    console.log(`Charger disconnected: ${chargePointId}`);
    connections.remove(chargePointId);
  });

  ws.on('error', (err) => {
    console.error(`WebSocket error for ${chargePointId}:`, err.message);
  });
});

// Chargers that haven't sent a heartbeat within this window are considered offline.
const HEARTBEAT_TIMEOUT_MS = 90 * 1000;
const SWEEP_INTERVAL_MS = 30 * 1000;

async function sweepOfflineChargers() {
  const cutoff = new Date(Date.now() - HEARTBEAT_TIMEOUT_MS).toISOString();
  const { data: staleChargers, error } = await supabase
    .from('chargers')
    .select('*')
    .neq('status', 'offline')
    .lt('last_heartbeat', cutoff);

  if (error) {
    console.error('Heartbeat sweep query failed:', error.message);
    return;
  }

  for (const charger of staleChargers || []) {
    await supabase.from('chargers').update({ status: 'offline' }).eq('charger_id', charger.charger_id);
    connections.remove(charger.charger_id);
    sendOfflineAlert(charger).catch((err) => console.error('Offline alert failed:', err.message));
  }
}

setInterval(sweepOfflineChargers, SWEEP_INTERVAL_MS);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Mida Power OCPP server listening on port ${PORT}`);
});
