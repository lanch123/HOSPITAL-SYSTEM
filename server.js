require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TABLE = 'entries';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Request body too large'));
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname === '/api/entries' && req.method === 'GET') {
      const { data, error } = await supabase.from(TABLE).select('*').order('id', { ascending: false });
      if (error) throw error;
      return send(res, 200, data || []);
    }

    if (url.pathname === '/api/entries' && req.method === 'POST') {
      const body = await readBody(req);
      const entry = {
        ...(body.id ? { id: Number(body.id) } : {}),
        date: body.date || body.entry_date || null,
        entry_date: body.entry_date || body.date || null,
        type: body.type || '', name: body.name || '', address: body.address || '',
        amount: Number(body.amount || 0), remarks: body.remarks || '', pay: body.pay || ''
      };
      const { data, error } = await supabase.from(TABLE).insert(entry).select().single();
      if (error) throw error;
      return send(res, 201, data);
    }

    const match = url.pathname.match(/^\/api\/entries\/(\d+)$/);
    if (match && req.method === 'PUT') {
      const id = Number(match[1]);
      const body = await readBody(req);
      const updates = {
        date: body.date || body.entry_date || null,
        entry_date: body.entry_date || body.date || null,
        type: body.type || '', name: body.name || '', address: body.address || '',
        amount: Number(body.amount || 0), remarks: body.remarks || '', pay: body.pay || ''
      };
      const { data, error } = await supabase.from(TABLE).update(updates).eq('id', id).select().maybeSingle();
      if (error) throw error;
      if (!data) return send(res, 404, { error: 'Entry not found' });
      return send(res, 200, data);
    }

    if (match && req.method === 'DELETE') {
      const id = Number(match[1]);
      const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id').maybeSingle();
      if (error) throw error;
      if (!data) return send(res, 404, { error: 'Entry not found' });
      return send(res, 200, { success: true });
    }

    // Static files
    const requested = url.pathname === '/' ? 'hso.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const filePath = path.resolve(__dirname, requested);
    if (!filePath.startsWith(path.resolve(__dirname) + path.sep) && filePath !== path.resolve(__dirname, 'hso.html')) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.json':'application/json' };
    fs.readFile(filePath, (err, file) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      res.end(file);
    });
  } catch (error) {
    console.error('API error:', error.message || error);
    send(res, 500, { error: error.message || 'Server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`HSO server running on port ${PORT}`);
  console.log('Database: Supabase PostgreSQL');
});
