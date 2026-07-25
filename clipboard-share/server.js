const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = 3000;
const MAX_HISTORY = 10;

const history = [];

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = app.listen(PORT, () => {
  const ip = getLocalIp();
  console.log(`http://${ip}:${PORT} でアクセスしてください`);
  console.log(`(ローカル: http://localhost:${PORT})`);
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'history', items: history }));

  ws.on('message', (data) => {
    let text;
    try {
      const parsed = JSON.parse(data);
      text = parsed.text;
    } catch {
      return;
    }

    if (typeof text !== 'string') return;
    text = text.trim();
    if (!text) return;

    const item = { id: Date.now() + '-' + Math.random().toString(36).slice(2), text, createdAt: new Date().toISOString() };
    history.unshift(item);
    history.length = Math.min(history.length, MAX_HISTORY);

    broadcast({ type: 'new', item });
  });
});

function broadcast(message) {
  const payload = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) {
      client.send(payload);
    }
  }
}

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}
