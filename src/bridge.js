import { WebSocketServer, WebSocket } from 'ws';

const WS_PORT = 7878;
const REQUEST_TIMEOUT_MS = 30_000;

export class WsBridge {
  constructor() {
    this.wss = null;
    this.client = null;
    this.pending = new Map();
    this._readyResolve = null;
    this._readyPromise = new Promise(resolve => { this._readyResolve = resolve; });
  }

  listen() {
    const wss = new WebSocketServer({ port: WS_PORT });
    this.wss = wss;

    wss.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[pi-agent] Port ${WS_PORT} already in use. Close any other ChromeFlow process and retry.`);
        process.exit(1);
      }
      console.error('[pi-agent] WebSocket error:', err.message);
    });

    wss.on('listening', () => {
      console.log(`[pi-agent] WebSocket bridge listening on ws://localhost:${WS_PORT}`);
      console.log('[pi-agent] Waiting for Chrome extension to connect...');
    });

    wss.on('connection', (ws) => {
      if (this.client) this.client.terminate();
      this.client = ws;
      console.log('[pi-agent] Chrome extension connected\n');
      this._readyResolve?.();
      this._readyResolve = null;

      ws.on('message', (data) => {
        let msg;
        try { msg = JSON.parse(data.toString()); } catch { return; }
        if (msg.type === 'ready') return;

        const pending = this.pending.get(msg.requestId);
        if (pending) {
          clearTimeout(pending.timer);
          this.pending.delete(msg.requestId);
          if (msg.type === 'error') {
            pending.reject(new Error(msg.message));
          } else {
            pending.resolve(msg);
          }
        }
      });

      ws.on('close', () => {
        console.log('[pi-agent] Chrome extension disconnected');
        this.client = null;
        for (const [id, p] of this.pending) {
          clearTimeout(p.timer);
          p.reject(new Error('Chrome extension disconnected'));
          this.pending.delete(id);
        }
      });
    });

    return this._readyPromise;
  }

  isConnected() {
    return this.client !== null && this.client.readyState === WebSocket.OPEN;
  }

  request(message, timeoutMs = REQUEST_TIMEOUT_MS) {
    if (!this.isConnected()) {
      return Promise.reject(new Error('Chrome extension not connected'));
    }
    const requestId = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error(`Request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(requestId, { resolve, reject, timer });
      this.client.send(JSON.stringify({ ...message, requestId }));
    });
  }

  close() {
    this.wss?.close();
  }
}
