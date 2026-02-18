const TELNYX_MCP_URL = 'https://api.telnyx.com/mcp/sse';

export default async function handler(req, res) {
  const apiKey = process.env.TELNYX_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'TELNYX_API_KEY not set' });
  }

  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': req.headers['content-type'] || 'application/json',
    'Accept': req.headers['accept'] || 'text/event-stream',
  };

  if (req.headers['mcp-session-id']) {
    headers['mcp-session-id'] = req.headers['mcp-session-id'];
  }

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, mcp-session-id');
    return res.status(204).end();
  }

  const upstream = await fetch(TELNYX_MCP_URL, {
    method: req.method,
    headers,
    body: req.method === 'POST' ? JSON.stringify(req.body) : undefined,
  });

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'text/event-stream');
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
  }

  res.status(upstream.status);
  upstream.body.pipeTo(new WritableStream({
    write(chunk) { res.write(chunk); },
    close() { res.end(); }
  }));
}

export const config = { api: { bodyParser: true } };
