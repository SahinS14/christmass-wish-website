const { randomUUID } = require('node:crypto');
const { writeRecord, readRecord, listResponses, ownerKey } = require('../lib/responses');

function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' });
  res.end(JSON.stringify(body));
}

async function bodyOf(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > 16000) throw new Error('Request too large');
  }
  return JSON.parse(body);
}

module.exports = async function wishes(req, res) {
  try {
    if (req.method === 'GET') {
      const key = await ownerKey();
      if (!key || req.headers.authorization !== 'Bearer ' + key) return reply(res, 401, { error: 'Access key required.' });
      return reply(res, 200, { responses: await listResponses() });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Method not allowed.' });
    const body = await bodyOf(req);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length > 3000) return reply(res, 400, { error: 'Please use 3000 characters or fewer.' });
    const createdAt = new Date().toISOString();
    if (body.stage === 'wish') {
      if (!text) return reply(res, 400, { error: 'Please write a wish first.' });
      const id = randomUUID();
      await writeRecord(id, 'wish', { id, text, createdAt });
      return reply(res, 201, { id, saved: true });
    }
    if (body.stage === 'message' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.id || '')) {
      if (!await readRecord(body.id, 'wish')) return reply(res, 404, { error: 'Wish not found. Please start again.' });
      if (!await readRecord(body.id, 'message')) await writeRecord(body.id, 'message', { id: body.id, text, createdAt });
      return reply(res, 200, { saved: true });
    }
    return reply(res, 400, { error: 'Invalid response.' });
  } catch {
    return reply(res, 503, { error: 'Your response could not be saved right now. Please try again.' });
  }
};
