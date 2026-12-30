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
<title>AutoWiki Cache Studio</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f5f5f7; color: #1c1917; }
  header { background: rgba(24,24,27,.9); color: #fff; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; }
  header h1 { margin: 0; font-size: 16px; font-weight: 600; }
  header .meta { font-size: 12px; color: #a1a1aa; }
  main { max-width: 1200px; margin: 20px auto; padding: 0 16px; display: grid; grid-template-columns: 360px 1fr; gap: 16px; }
  .card { background: #fff; border: 1px solid rgba(0,0,0,.08); border-radius: 14px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,.04); }
  .toolbar { padding: 12px; border-bottom: 1px solid #e7e5e4; display: flex; gap: 8px; }
  input { flex: 1; padding: 7px 10px; border: 1px solid #d6d3d1; border-radius: 8px; font-size: 13px; }
  button { cursor: pointer; border: 0; border-radius: 8px; padding: 7px 12px; font-size: 12px; font-weight: 500; background: #1c1917; color: #fff; }
  button.secondary { background: #f5f5f4; color: #44403c; border: 1px solid #e7e5e4; }
  button.danger { background: #dc2626; color: #fff; }
  .keys { max-height: 70vh; overflow-y: auto; }
  .key-row { padding: 10px 12px; border-bottom: 1px solid #f5f5f4; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .key-row:hover, .key-row.active { background: #f0f9ff; }
  .key-name { font-family: ui-monospace, monospace; font-size: 12px; word-break: break-all; }
  .badge { font-size: 11px; padding: 2px 6px; border-radius: 6px; background: #f5f5f4; color: #57534e; white-space: nowrap; }
  .inspector { padding: 16px; }
  pre { background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 10px; padding: 12px; font-size: 12px; overflow: auto; max-height: 62vh; }
  .empty { padding: 32px; text-align: center; color: #78716c; font-size: 13px; }
  @media (max-width: 820px) { main { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header>
  <div>
    <h1>AutoWiki Cache Studio</h1>
    <div class="meta" id="status">Connecting...</div>
  </div>
  <div style="display:flex;gap:8px;">
    <button class="secondary" onclick="loadKeys()">Refresh</button>
    <button class="danger" onclick="flushDb()">Flush DB</button>
  </div>
</header>
<main>
  <section class="card">
    <div class="toolbar">
      <input id="search" placeholder="Filter keys..." oninput="loadKeys()" />
    </div>
    <div class="keys" id="keys"></div>
  </section>
  <section class="card inspector" id="inspector">
    <div class="empty">Select a key to inspect its value and TTL.</div>
  </section>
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
  document.getElementById('status').textContent =
    (data.connected ? 'Connected' : 'Disconnected') + ' · ' + data.redisUrl + ' · ' + data.dbSize + ' keys' + (data.usedMemory ? ' · ' + data.usedMemory : '');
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
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">' +
      '<div><div class="key-name" style="font-weight:600">' + esc(data.key) + '</div>' +
      '<div style="font-size:12px;color:#78716c;margin-top:2px;">type: ' + esc(data.type) + ' · ttl: ' + fmtTtl(data.ttlMs) + '</div></div>' +
      '<button class="danger" id="delete-btn">Delete</button>' +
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
