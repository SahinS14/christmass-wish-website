const fs = require('node:fs/promises');
const path = require('node:path');

const localRoot = path.join(__dirname, '..', '.data', 'responses');
const cloud = Boolean(process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN);
const blob = () => import('@vercel/blob');

async function writeRecord(id, stage, record) {
  const pathname = `responses/${id}/${stage}.json`;
  const body = JSON.stringify(record);
  if (cloud) {
    const { put } = await blob();
    await put(pathname, body, {
      access: 'private', contentType: 'application/json', addRandomSuffix: false
    });
  } else {
    const dir = path.join(localRoot, id);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, stage + '.json'), body, { flag: 'wx', mode: 0o600 });
  }
}

async function readRecord(id, stage) {
  if (cloud) {
    const { get } = await blob();
    const result = await get(`responses/${id}/${stage}.json`, { access: 'private', useCache: false });
    return result && result.statusCode === 200 ? new Response(result.stream).json() : null;
  }
  try {
    return JSON.parse(await fs.readFile(path.join(localRoot, id, stage + '.json'), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function listResponses() {
  let ids = new Set();
  if (cloud) {
    const { list } = await blob();
    let cursor;
    do {
      const page = await list({ prefix: 'responses/', cursor, limit: 1000 });
      for (const item of page.blobs) {
        const match = /^responses\/([0-9a-f-]{36})\/(wish|message)\.json$/.exec(item.pathname);
        if (match) ids.add(match[1]);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } else {
    try {
      for (const name of await fs.readdir(localRoot)) {
        if (/^[0-9a-f-]{36}$/.test(name)) ids.add(name);
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
  const all = [];
  const pending = [...ids];
  for (let i = 0; i < pending.length; i += 10) {
    const batch = await Promise.all(pending.slice(i, i + 10).map(async id => {
      const [wish, message] = await Promise.all([readRecord(id, 'wish'), readRecord(id, 'message')]);
      return wish ? { id, wish: wish.text, message: message?.text ?? null, createdAt: wish.createdAt } : null;
    }));
    all.push(...batch.filter(Boolean));
  }
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function ownerKey() {
  if (process.env.OWNER_VIEW_KEY) return process.env.OWNER_VIEW_KEY;
  if (process.env.VERCEL) return '';
  try { return (await fs.readFile(path.join(__dirname, '..', '.owner-access'), 'utf8')).trim(); }
  catch { return ''; }
}

module.exports = { writeRecord, readRecord, listResponses, ownerKey };
