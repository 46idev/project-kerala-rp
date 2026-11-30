// File: server.js — Permanent 24/7 Web + WebSocket RP Server for PROJECT KERALA
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;

// Serve projectkeralarp.html directly when anyone visits your website link
const server = http.createServer((req, res) => {
  const filePath = path.join(__dirname, 'projectkeralarp.html');
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading projectkeralarp.html');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
  });
});

const wss = new WebSocket.Server({ server });
const players = new Map();

wss.on('connection', (ws) => {
  const id = 'PK_' + Math.random().toString(36).substring(2, 7).toUpperCase();
  players.set(id, {
    id,
    name: 'Malayali_' + id.slice(-3),
    role: 'Citizen',
    x: -150, y: 0, z: 12, rotY: 0,
    inVehicle: false, vehicleType: 'taxi'
  });

  ws.send(JSON.stringify({ type: 'init', id, players: Array.from(players.values()) }));
  broadcast({ type: 'chat', system: true, text: `${players.get(id).name} joined Kerala RP!` }, ws);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      const p = players.get(id);
      if (!p) return;

      if (msg.type === 'profile') {
        p.name = String(msg.name || p.name).slice(0, 18);
        p.role = String(msg.role || 'Citizen').slice(0, 20);
        broadcast({ type: 'chat', system: true, text: `${p.name} started roleplaying as [${p.role}]` });
      } else if (msg.type === 'state') {
        Object.assign(p, {
          x: msg.x, y: msg.y, z: msg.z, rotY: msg.rotY,
          inVehicle: msg.inVehicle, vehicleType: msg.vehicleType
        });
        broadcast({ type: 'playerUpdate', player: p }, ws);
      } else if (msg.type === 'chat') {
        const cleanText = String(msg.text || '').trim().slice(0, 140);
        if (cleanText) {
          broadcast({ type: 'chat', id, name: p.name, role: p.role, text: cleanText });
        }
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    const p = players.get(id);
    if (p) {
      broadcast({ type: 'chat', system: true, text: `${p.name} left the server.` });
      broadcast({ type: 'playerLeave', id });
      players.delete(id);
    }
  });
});

function broadcast(data, excludeWs = null) {
  const str = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(str);
    }
  });
}

server.listen(PORT, () => {
  console.log(`PROJECT KERALA RP running on port ${PORT}`);
});