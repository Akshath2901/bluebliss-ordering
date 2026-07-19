// api/velora.ts
// Velora Management Agent — BlueBliss Ordering (v1: status/version, no Firebase)
// Vercel Serverless Function. Lives beside the Vite app; imports nothing from it.

import crypto from 'node:crypto';

const CONTRACT_VERSION = '1.0.0';

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    return res
      .status(405)
      .json({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET' } });
  }

  // --- Auth: shared secret via header ---
  const expected = process.env.VELORA_AGENT_SECRET;
  const provided = req.headers['x-velora-agent-secret'];

  if (!expected) {
    return res.status(500).json({
      ok: false,
      error: { code: 'AGENT_MISCONFIGURED', message: 'VELORA_AGENT_SECRET is not set.' },
    });
  }
  if (typeof provided !== 'string' || !safeEqual(provided, expected)) {
    return res.status(401).json({
      ok: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or invalid agent secret.' },
      agent: { contractVersion: CONTRACT_VERSION, product: 'BlueBliss' },
    });
  }

  // --- Truthful report, no credentials, no secret values ---
  const now = new Date().toISOString();
  const env = process.env.VERCEL_ENV ?? 'unknown';
  const commit = process.env.VERCEL_GIT_COMMIT_SHA ?? null;
  const deploymentUrl = process.env.VERCEL_URL ?? null;
  const region = process.env.VERCEL_REGION ?? null;

  const data = {
    info: {
      name: 'BlueBliss Ordering Agent',
      contractVersion: CONTRACT_VERSION,
      product: 'BlueBliss',
    },
    project: {
      name: 'BlueBliss Ordering',
      description: 'Customer ordering application for BlueBliss.',
      repository: 'https://github.com/Akshath2901/bluebliss-ordering',
      liveUrl: 'https://bluebliss-dev.vercel.app',
    },
    applications: [
      { name: 'BlueBliss Ordering', type: 'web', status: 'online', url: 'https://bluebliss-dev.vercel.app' },
    ],
    health: {
      status: 'healthy',
      checkedAt: now,
      components: [{ name: 'frontend', status: 'up' }],
    },
    version: { contractVersion: CONTRACT_VERSION, commit, environment: env },
    deployment: { platform: 'vercel', environment: env, url: deploymentUrl, region, commit },
    generatedAt: now,
  };

  return res.status(200).json({ ok: true, data });
}