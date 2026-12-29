import { parseArgs } from 'node:util';
import autocannon from 'autocannon';

const { values } = parseArgs({
    options: {
        url: { type: 'string', default: 'http://localhost:4000' },
        connections: { type: 'string', short: 'c', default: '20' },
        duration: { type: 'string', short: 'd', default: '15' },
    },
});

const baseUrl = values.url.replace(/\/$/, '');
const connections = Number(values.connections);
const duration = Number(values.duration);

if (!Number.isInteger(connections) || connections < 1) {
    console.error('--connections must be a positive integer');
    process.exit(1);
}
if (!Number.isInteger(duration) || duration < 1) {
    console.error('--duration must be a positive integer (seconds)');
    process.exit(1);
}

async function run() {
    const res = await fetch(`${baseUrl}/api/vehicles?limit=1`).catch(() => {
        console.error(`Cannot reach ${baseUrl}. Is the API running?`);
        process.exit(1);
    });
    const data = res.ok
        ? ((await res.json()) as { items?: Array<{ id?: string }> })
        : null;
    const vehicleId = data?.items?.[0]?.id;

    const result = await autocannon({
        url: baseUrl,
        connections,
        duration,
        requests: [
            { method: 'GET', path: '/api/health' },
            { method: 'GET', path: '/api/vehicles' },
            { method: 'GET', path: '/api/vehicles/stats' },
            { method: 'GET', path: '/api/captcha' },
            {
                method: 'GET',
                path: vehicleId
                    ? `/api/comments?entityType=generation&entityId=${vehicleId}`
                    : '/api/comments?entityType=global',
            },
        ],
    });

    console.log(autocannon.printResult(result));
    if (result.errors > 0 || result.non2xx > 0) {
        process.exitCode = 1;
    }
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
