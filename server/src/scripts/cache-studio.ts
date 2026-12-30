import http from 'node:http';
import Redis from 'ioredis';

const port = Number(process.env.CACHE_STUDIO_PORT) || 5540;
const redisUrl = process.env.REDIS_URL?.trim() || 'redis://localhost:6379';
const redis = new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });

const json = (
    res: http.ServerResponse,
    status: number,
    data: unknown
): void => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
};

const readRedisValue = async (key: string, type: string): Promise<unknown> => {
    switch (type) {
        case 'string': {
            const raw = await redis.get(key);
            if (raw === null) return null;
            try {
                return JSON.parse(raw);
            } catch {
                return raw;
            }
        }
        case 'hash':
            return redis.hgetall(key);
        case 'list':
            return redis.lrange(key, 0, 99);
        case 'set':
            return redis.smembers(key);
        case 'zset':
            return redis.zrange(key, 0, 99, 'WITHSCORES');
        default:
            return null;
    }
};

const parseMemory = (info: string): string | null => {
    const match = info.match(/used_memory_human:([^\r\n]+)/);
    return match ? match[1].trim() : null;
};

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cache Studio | AutoWiki</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  ::selection { background: #292524; color: #fff; }
  body {
    margin: 0;
    min-height: 100vh;
    font-family: "Geist", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
    background: #f5f5f7;
    color: #1c1917;
    line-height: 1.5;
  }
  .apple-glass-bar {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(10, 10, 12, 0.78);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  .header-inner {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0.875rem 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .brand {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }
  .brand-title {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #fff;
  }
  .brand-sub {
    font-size: 0.75rem;
    color: #a3a3a3;
    letter-spacing: 0.01em;
  }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .btn {
    cursor: pointer;
    border: 0;
    border-radius: 0.75rem;
    background: #1c1917;
    padding: 0.375rem 0.875rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    color: #fff;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    transition: transform 100ms ease-out, background-color 100ms ease-out;
  }
  .btn:hover { background: #292524; }
  .btn-secondary {
    cursor: pointer;
    border: 1px solid #e7e5e4;
    border-radius: 0.75rem;
    background: #fff;
    padding: 0.375rem 0.875rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    color: #57534e;
    transition: transform 100ms ease-out, background-color 100ms ease-out, color 100ms ease-out;
  }
  .btn-secondary:hover {
    background: rgba(231, 229, 228, 0.6);
    color: #1c1917;
  }
  .btn-danger {
    background: #e11d48;
  }
  .btn-danger:hover { background: #be123c; }
  .btn:active, .btn-secondary:active, .key-row:active { transform: scale(0.97); }
  .container {
    max-width: 1280px;
    margin: 0 auto;
    padding: 1.5rem 1rem 2.5rem;
  }
  .page-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 0.75rem;
    padding-bottom: 1.25rem;
    margin-bottom: 1.5rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  }
  .page-title-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }
  .page-head h2 {
    margin: 0;
    font-size: 1.875rem;
    line-height: 1.15;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #0c0a09;
  }
  .page-sub {
    margin: 0.25rem 0 0;
    font-size: 0.875rem;
    color: #78716c;
  }
  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.1875rem 0.625rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
    letter-spacing: 0.01em;
    border: 1px solid transparent;
  }
  .status-pill.ok {
    background: #ecfdf5;
    color: #047857;
    border-color: rgba(167, 243, 208, 0.8);
  }
  .status-pill.err {
    background: #fff1f2;
    color: #be123c;
    border-color: rgba(254, 205, 211, 0.8);
  }
  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: currentColor;
  }
  .stats-line {
    font-size: 0.75rem;
    color: #78716c;
    font-variant-numeric: tabular-nums;
  }
  .stats-line strong {
    font-weight: 600;
    color: #44403c;
  }
  .grid {
    display: grid;
    grid-template-columns: 360px 1fr;
    gap: 1rem;
    align-items: start;
  }
  .card {
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 1rem;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  }
  .toolbar {
    padding: 0.75rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    background: rgba(250, 250, 249, 0.7);
  }
  .search-input {
    width: 100%;
    padding: 0.5rem 0.75rem;
    border: 1px solid #d6d3d1;
    border-radius: 0.75rem;
    font-size: 0.8125rem;
    background: #fff;
    color: #1c1917;
    outline: none;
    transition: border-color 120ms ease-out, box-shadow 120ms ease-out;
  }
  .search-input:focus {
    border-color: #0284c7;
    box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.14);
  }
  .keys {
    max-height: 68vh;
    overflow-y: auto;
    padding: 0.375rem;
  }
  .key-row {
    padding: 0.5625rem 0.6875rem;
    border-radius: 0.625rem;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.625rem;
    transition: transform 100ms ease-out, background-color 100ms ease-out;
  }
  .key-row:hover { background: rgba(0, 0, 0, 0.04); }
  .key-row.active {
    background: rgba(14, 165, 233, 0.12);
    color: #075985;
    font-weight: 500;
  }
  .key-name {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    word-break: break-all;
  }
  .badge {
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
    padding: 0.125rem 0.4375rem;
    border-radius: 0.375rem;
    background: #f5f5f4;
    color: #57534e;
    white-space: nowrap;
  }
  .key-row.active .badge {
    background: rgba(255, 255, 255, 0.85);
    color: #0369a1;
  }
  .inspector { padding: 1.25rem; }
  .inspector-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 1rem;
    padding-bottom: 0.875rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  }
  .inspector-meta {
    font-size: 0.75rem;
    color: #78716c;
    margin-top: 0.25rem;
    font-variant-numeric: tabular-nums;
  }
  pre {
    margin: 0;
    background: #fafaf9;
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 0.75rem;
    padding: 0.875rem 1rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    line-height: 1.55;
    overflow: auto;
    max-height: 60vh;
    animation: settle-in 180ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .empty {
    padding: 3rem 1.5rem;
    text-align: center;
    color: #78716c;
    font-size: 0.875rem;
  }
  @keyframes settle-in {
    from { opacity: 0; transform: scale(0.99); }
    to { opacity: 1; transform: scale(1); }
  }
  @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
  @media (prefers-reduced-motion: reduce) {
    .btn:active, .btn-secondary:active, .key-row:active { transform: none; }
    pre { animation: none; }
  }
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    .apple-glass-bar {
      background: #0a0a0c;
      color: #fff;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }
    .card { border-color: rgba(0, 0, 0, 0.2); }
  }
</style>
</head>
<body>
<header class="apple-glass-bar">
  <div class="header-inner">
    <div class="brand">
      <h1 class="brand-title">AutoWiki</h1>
      <span class="brand-sub">Cache Studio</span>
    </div>
    <div class="header-actions">
      <button class="btn-secondary" onclick="loadKeys()">Refresh</button>
      <button class="btn btn-danger" onclick="flushDb()">Flush DB</button>
    </div>
  </div>
</header>
<main class="container">
  <div class="page-head">
    <div>
      <div class="page-title-row">
        <h2>Redis Cache</h2>
        <span class="status-pill ok" id="conn-pill"><span class="status-dot"></span>Connecting</span>
      </div>
      <p class="page-sub" id="redis-url">Inspect keys, TTLs, and cached JSON payloads.</p>
    </div>
    <div class="stats-line" id="stats-line"></div>
  </div>
  <div class="grid">
    <section class="card">
      <div class="toolbar">
        <input class="search-input" id="search" placeholder="Filter keys..." oninput="loadKeys()" />
      </div>
      <div class="keys" id="keys"></div>
    </section>
    <section class="card inspector" id="inspector">
      <div class="empty">Select a key to inspect its value and TTL.</div>
    </section>
  </div>
</main>
<script>
let selectedKey = null;
const fmtTtl = (ms) => ms == null ? 'no expiry' : Math.ceil(ms / 1000) + 's';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

document.getElementById('keys').addEventListener('click', (e) => {
  const row = e.target.closest('.key-row');
  if (row && row.dataset.key) inspectKey(row.dataset.key);
});

async function loadKeys() {
  const q = document.getElementById('search').value.trim();
  const res = await fetch('/api/keys?q=' + encodeURIComponent(q));
  const data = await res.json();
  const pill = document.getElementById('conn-pill');
  pill.className = 'status-pill ' + (data.connected ? 'ok' : 'err');
  pill.innerHTML = '<span class="status-dot"></span>' + (data.connected ? 'Connected' : 'Disconnected');
  document.getElementById('redis-url').textContent = data.redisUrl;
  document.getElementById('stats-line').innerHTML =
    '<strong>' + data.dbSize + '</strong> ' + (data.dbSize === 1 ? 'key' : 'keys') +
    (data.usedMemory ? ' · <strong>' + esc(data.usedMemory) + '</strong> memory' : '');
  const list = document.getElementById('keys');
  if (!data.keys.length) {
    list.innerHTML = '<div class="empty">No keys found.</div>';
    return;
  }
  list.innerHTML = data.keys.map(k =>
    '<div class="key-row ' + (k.key === selectedKey ? 'active' : '') + '" data-key="' + esc(k.key) + '">' +
      '<span class="key-name">' + esc(k.key) + '</span>' +
      '<span class="badge">' + fmtTtl(k.ttlMs) + '</span>' +
    '</div>'
  ).join('');
}
async function inspectKey(key) {
  selectedKey = key;
  const res = await fetch('/api/key?name=' + encodeURIComponent(key));
  const data = await res.json();
  const inspector = document.getElementById('inspector');
  inspector.innerHTML =
    '<div class="inspector-head">' +
      '<div><div class="key-name" style="font-weight:600;font-size:0.875rem;">' + esc(data.key) + '</div>' +
      '<div class="inspector-meta">type: ' + esc(data.type) + ' · ttl: ' + fmtTtl(data.ttlMs) + '</div></div>' +
      '<button class="btn btn-danger" id="delete-btn">Delete</button>' +
    '</div>' +
    '<pre>' + esc(JSON.stringify(data.value, null, 2)) + '</pre>';
  document.getElementById('delete-btn').addEventListener('click', () => deleteKey(data.key));
  loadKeys();
}
async function deleteKey(key) {
  await fetch('/api/key?name=' + encodeURIComponent(key), { method: 'DELETE' });
  selectedKey = null;
  document.getElementById('inspector').innerHTML = '<div class="empty">Key deleted.</div>';
  loadKeys();
}
async function flushDb() {
  if (!confirm('Flush all keys from the current Redis database?')) return;
  await fetch('/api/flush', { method: 'DELETE' });
  selectedKey = null;
  document.getElementById('inspector').innerHTML = '<div class="empty">Database flushed.</div>';
  loadKeys();
}
loadKeys();
</script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://cache.localhost:${port}`);

    try {
        if (req.method === 'GET' && url.pathname === '/') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(HTML);
            return;
        }

        if (req.method === 'GET' && url.pathname === '/api/keys') {
            const q = url.searchParams.get('q')?.trim().toLowerCase() || '';
            const [allKeys, dbSize, info] = await Promise.all([
                redis.keys('*'),
                redis.dbsize(),
                redis.info('memory'),
            ]);
            const filtered = allKeys
                .filter((k) => !q || k.toLowerCase().includes(q))
                .sort()
                .slice(0, 200);
            const keys = await Promise.all(
                filtered.map(async (key) => {
                    const [type, pttl] = await Promise.all([
                        redis.type(key),
                        redis.pttl(key),
                    ]);
                    return { key, type, ttlMs: pttl > 0 ? pttl : null };
                })
            );
            json(res, 200, {
                connected: redis.status === 'ready',
                redisUrl,
                dbSize,
                usedMemory: parseMemory(info),
                keys,
            });
            return;
        }

        if (req.method === 'GET' && url.pathname === '/api/key') {
            const name = url.searchParams.get('name') || '';
            if (!name) {
                json(res, 400, { error: 'Missing key name' });
                return;
            }
            const [type, pttl] = await Promise.all([
                redis.type(name),
                redis.pttl(name),
            ]);
            const value = await readRedisValue(name, type);
            json(res, 200, {
                key: name,
                type,
                ttlMs: pttl > 0 ? pttl : null,
                value,
            });
            return;
        }

        if (req.method === 'DELETE' && url.pathname === '/api/key') {
            const name = url.searchParams.get('name') || '';
            if (name) await redis.del(name);
            json(res, 200, { deleted: Boolean(name) });
            return;
        }

        if (req.method === 'DELETE' && url.pathname === '/api/flush') {
            await redis.flushdb();
            json(res, 200, { cleared: true });
            return;
        }

        json(res, 404, { error: 'Not found' });
    } catch (err) {
        json(res, 500, {
            error: err instanceof Error ? err.message : 'Cache studio error',
            connected: false,
            redisUrl,
            dbSize: 0,
            keys: [],
        });
    }
});

const start = async () => {
    try {
        await redis.connect();
    } catch {
        // Studio still starts and shows disconnected state until Redis is up
    }
    server.listen(port, '127.0.0.1', () => {
        console.log(`Cache Studio running at http://cache.localhost:${port}`);
    });
};

void start();
