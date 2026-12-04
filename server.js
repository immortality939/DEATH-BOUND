'use strict';
/* Death Bound ONLINE server - runs on Render. No npm packages needed (Node 18+).
   Guest accounts: the player gets a long recovery code, we keep only its hash.
   Storage: Supabase (set SUPABASE_URL + SUPABASE_SERVICE_KEY) or, for local testing, a JSON file. */
const http = require('http'), https = require('https'), crypto = require('crypto'), fs = require('fs');

const PORT = +process.env.PORT || 3000;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || 'https://immortality939.github.io').split(',').map(s => s.trim());
const PEPPER = process.env.CODE_PEPPER || 'change-me-in-render-environment';
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), SB_KEY = process.env.SUPABASE_SERVICE_KEY || '';
const SESSION_DAYS = 30, ROBOTS = 10;

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';           // no 0/O/1/I/L
const newCode = () => 'RW-' + Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ALPHA[crypto.randomInt(ALPHA.length)]).join('')).join('-');
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeHash = c => sha(PEPPER + '|' + normCode(c));

/* ---------------- storage ---------------- */
function memoryStore() {
  const file = process.env.DATA_FILE || '';
  let db = { players: [], sessions: [] };
  if (file) { try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { } }
  const save = () => { if (file) try { fs.writeFileSync(file, JSON.stringify(db)); } catch (e) { } };
  return {
    kind: 'file/memory',
    async createPlayer(p) { const r = { id: crypto.randomUUID(), robot: -1, power: 0, created_at: new Date().toISOString(), last_seen: new Date().toISOString(), ...p }; db.players.push(r); save(); return r; },
    async playerByCode(h) { return db.players.find(x => x.code_hash === h) || null; },
    async createSession(s) { db.sessions.push(s); save(); },
    async playerBySession(th) { const s = db.sessions.find(x => x.token_hash === th && new Date(x.expires_at) > new Date()); return s ? db.players.find(x => x.id === s.player_id) || null : null; },
    async updatePlayer(id, f) { const p = db.players.find(x => x.id === id); if (p) { Object.assign(p, f); save(); } return p; },
    async charAt(acc, sv) { return (db.characters || []).find(c => c.account_id === acc && c.server === sv) || null; },
    async createChar(c) {
      const l = db.characters || (db.characters = []);
      if (l.some(x => x.account_id === c.account_id && x.server === c.server)) throw Object.assign(new Error('has'), { code: 'HAS_CHAR' });
      if (l.some(x => x.server === c.server && x.name.toLowerCase() === c.name.toLowerCase())) throw Object.assign(new Error('taken'), { code: 'NAME_TAKEN' });
      const r = { power: 0, ...c }; l.push(r); save(); return r;
    },
    async serverCounts() { const o = {}; for (const c of db.characters || []) o[c.server] = (o[c.server] || 0) + 1; return o; },
    async friendIds(acc, sv) { return (db.friends || []).filter(f => f.account_id === acc && f.server === sv).map(f => f.friend_id); },
    async addFriend(a, b, sv) {
      const l = db.friends || (db.friends = []);
      for (const [x, y] of [[a, b], [b, a]]) if (!l.some(f => f.account_id === x && f.friend_id === y && f.server === sv)) l.push({ account_id: x, friend_id: y, server: sv });
      save();
    },
    async removeFriend(a, b, sv) { db.friends = (db.friends || []).filter(f => !(f.server === sv && ((f.account_id === a && f.friend_id === b) || (f.account_id === b && f.friend_id === a)))); save(); },
    async getSave(acc, sv) { const r = (db.saves || []).find(x => x.account_id === acc && x.server === sv); return r ? { save: r.save, save_t: r.save_t } : null; },
    async putSave(acc, sv, text, t) { const L = db.saves || (db.saves = []); let r = L.find(x => x.account_id === acc && x.server === sv); if (!r) { r = { account_id: acc, server: sv }; L.push(r); } r.save = text; r.save_t = t; save(); },
    async saveChar(acc, sv, f) { const c = (db.characters || []).find(x => x.account_id === acc && x.server === sv); if (c) { Object.assign(c, f); save(); } },
    async topChars(sv, n) { return (db.characters || []).filter(c => c.server === sv).sort((a, b) => (b.power || 0) - (a.power || 0)).slice(0, n); },
    /* leagues */
    async leaguesOf(sv) { return (db.leagues || []).filter(l => l.server === sv); },
    async leagueById(id) { return (db.leagues || []).find(l => l.id === id) || null; },
    async createLeague(l) { const L = db.leagues || (db.leagues = []); if (L.some(x => x.server === l.server && x.name.toLowerCase() === l.name.toLowerCase())) throw Object.assign(new Error('taken'), { code: 'NAME_TAKEN' }); const r = { id: crypto.randomUUID(), notice: '', level: 0, donated: 0, created_at: new Date().toISOString(), ...l }; L.push(r); save(); return r; },
    async setLeague(id, f) { const l = (db.leagues || []).find(x => x.id === id); if (l) { Object.assign(l, f); save(); } },
    async delLeague(id) { db.leagues = (db.leagues || []).filter(l => l.id !== id); db.lmembers = (db.lmembers || []).filter(m => m.league_id !== id); db.lreqs = (db.lreqs || []).filter(m => m.league_id !== id); save(); },
    async lmembers(lid) { return (db.lmembers || []).filter(m => m.league_id === lid).sort((a, b) => String(a.joined_at).localeCompare(String(b.joined_at))); },
    async allLMembers(sv) { return (db.lmembers || []).filter(m => m.server === sv); },
    async lmemberOf(acc, sv) { return (db.lmembers || []).find(m => m.account_id === acc && m.server === sv) || null; },
    async addLMember(m) { db.lmembers = (db.lmembers || []).filter(x => !(x.account_id === m.account_id && x.server === m.server)); db.lmembers.push({ contrib: 0, joined_at: new Date().toISOString(), ...m }); save(); },
    async delLMember(acc, sv) { db.lmembers = (db.lmembers || []).filter(x => !(x.account_id === acc && x.server === sv)); save(); },
    async setLMember(acc, sv, f) { const m = (db.lmembers || []).find(x => x.account_id === acc && x.server === sv); if (m) { Object.assign(m, f); save(); } },
    async lreqsOf(lid) { return (db.lreqs || []).filter(r => r.league_id === lid).map(r => r.account_id); },
    async lreqsFor(acc, sv) { return (db.lreqs || []).filter(r => r.account_id === acc && r.server === sv).map(r => r.league_id); },
    async addLReq(acc, sv, lid) { const l = db.lreqs || (db.lreqs = []); if (!l.some(r => r.account_id === acc && r.league_id === lid)) l.push({ account_id: acc, server: sv, league_id: lid }); save(); },
    async delLReq(acc, sv, lid) { db.lreqs = (db.lreqs || []).filter(r => !(r.account_id === acc && r.server === sv && (!lid || r.league_id === lid))); save(); },
    async charsByIds(sv, ids) { return (db.characters || []).filter(c => c.server === sv && ids.includes(c.account_id)); },
    async allPowers(sv) { return (db.characters || []).filter(c => c.server === sv).map(c => ({ account_id: c.account_id, power: c.power || 0 })); },
    async reqsFor(to, sv) { return (db.freqs || []).filter(r => r.to_id === to && r.server === sv).map(r => r.from_id); },
    async addReq(from, to, sv) { const l = db.freqs || (db.freqs = []); if (!l.some(r => r.from_id === from && r.to_id === to && r.server === sv)) l.push({ from_id: from, to_id: to, server: sv }); save(); },
    async delReq(from, to, sv) { db.freqs = (db.freqs || []).filter(r => !(r.from_id === from && r.to_id === to && r.server === sv)); save(); },
    /* auction house + mail (envelope) */
    async aucList(sv) { return (db.auction || []).filter(l => l.server === sv).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 300); },
    async aucGet(id, sv) { return (db.auction || []).find(l => l.id === id && l.server === sv) || null; },
    async aucAdd(l) { const L = db.auction || (db.auction = []); const r = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...l }; L.push(r); save(); return r; },
    async aucTake(id, sv, seller) { const L = db.auction || []; const i = L.findIndex(l => l.id === id && l.server === sv && (!seller || l.seller_id === seller)); if (i < 0) return null; const r = L.splice(i, 1)[0]; save(); return r; },   // removes AND returns the listing: only one caller can get it
    async payAdd(o) { const L = db.pay || (db.pay = []); const r = { created_at: new Date().toISOString(), paid_at: null, status: 'pending', session_id: null, ...o }; L.push(r); save(); return r; },
    async payGet(id) { return (db.pay || []).find(o => o.id === id) || null; },
    async payBySession(sid) { return (db.pay || []).find(o => o.session_id === sid) || null; },
    async payUpdate(id, f, from) { const o = (db.pay || []).find(x => x.id === id); if (!o || (from && o.status !== from)) return null; Object.assign(o, f); save(); return o; },   // from = only when the order still has this status (one winner)
    async mailAdd(m) { const L = db.mail || (db.mail = []); const r = { id: crypto.randomUUID(), created_at: new Date().toISOString(), qty: 1, chips: 0, ...m }; L.push(r); save(); return r; },
    async mailList(acc, sv) { return (db.mail || []).filter(m => m.account_id === acc && m.server === sv).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 100); },
    async mailCount(acc, sv) { return (db.mail || []).filter(m => m.account_id === acc && m.server === sv).length; },
    async mailAddMany(rows) { const L = db.mail || (db.mail = []); const now = new Date().toISOString(); const out = rows.map(m => ({ id: crypto.randomUUID(), created_at: now, qty: 1, chips: 0, ...m })); L.push(...out); save(); return out; },
    async mailTakeMany(ids, acc, sv) { const L = db.mail || [], got = []; for (const id of ids) { const i = L.findIndex(m => m.id === id && m.account_id === acc && m.server === sv); if (i >= 0) got.push(L.splice(i, 1)[0]); } if (got.length) save(); return got; },
    async mailTake(id, acc, sv) { const L = db.mail || []; const i = L.findIndex(m => m.id === id && m.account_id === acc && m.server === sv); if (i < 0) return null; const r = L.splice(i, 1)[0]; save(); return r; },
  };
}
function supabaseStore() {
  const H = { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };
  const q = async (path, opt = {}) => { const r = await fetch(SB_URL + '/rest/v1/' + path, { ...opt, headers: { ...H, Prefer: 'return=representation', ...(opt.headers || {}) } }); if (!r.ok) throw new Error('supabase ' + r.status + ' ' + (await r.text()).slice(0, 200)); const t = await r.text(); return t ? JSON.parse(t) : []; };
  return {
    kind: 'supabase',
    async createPlayer(p) { return (await q('players', { method: 'POST', body: JSON.stringify(p) }))[0]; },
    async playerByCode(h) { return (await q('players?code_hash=eq.' + encodeURIComponent(h) + '&select=*'))[0] || null; },
    async createSession(s) { await q('sessions', { method: 'POST', body: JSON.stringify(s) }); },
    async playerBySession(th) { const s = (await q('sessions?token_hash=eq.' + encodeURIComponent(th) + '&expires_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=player_id'))[0]; if (!s) return null; return (await q('players?id=eq.' + s.player_id + '&select=*'))[0] || null; },
    async updatePlayer(id, f) { return (await q('players?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(f) }))[0]; },
    async charAt(acc, sv) { return (await q('characters?account_id=eq.' + acc + '&server=eq.' + sv + '&select=*'))[0] || null; },
    async createChar(c) {
      try { return (await q('characters', { method: 'POST', body: JSON.stringify(c) }))[0]; }
      catch (e) { if (/23505|duplicate key/.test(e.message)) throw Object.assign(e, { code: /account_id/.test(e.message) ? 'HAS_CHAR' : 'NAME_TAKEN' }); throw e; }
    },
    async serverCounts() { const o = {}; for (const r of await q('characters?select=server&limit=100000')) o[r.server] = (o[r.server] || 0) + 1; return o; },
    async friendIds(acc, sv) { return (await q('friends?account_id=eq.' + acc + '&server=eq.' + sv + '&select=friend_id')).map(r => r.friend_id); },   // needs supabase_friends.sql
    async addFriend(a, b, sv) { await q('friends', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify([{ account_id: a, friend_id: b, server: sv }, { account_id: b, friend_id: a, server: sv }]) }); },
    async getSave(acc, sv) { const r = (await q('character_saves?account_id=eq.' + acc + '&server=eq.' + sv + '&select=save,save_t'))[0]; return r ? { save: r.save, save_t: r.save_t } : null; },   // needs supabase_save.sql
    async putSave(acc, sv, text, t) { await q('character_saves?on_conflict=account_id,server', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ account_id: acc, server: sv, save: text, save_t: t }) }); },
    async saveChar(acc, sv, f) { await q('characters?account_id=eq.' + acc + '&server=eq.' + sv, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(f) }); },   // lv + eq need supabase_hall.sql
    async topChars(sv, n) {
      const base = 'characters?server=eq.' + sv + '&order=power.desc,id.asc&limit=' + n + '&select=account_id,name,robot,power';
      try { return await q(base + ',lv'); } catch (e) { return await q(base); }
    },
    /* leagues (needs supabase_league.sql) */
    async leaguesOf(sv) { return q('leagues?server=eq.' + sv + '&select=*&limit=1000'); },
    async leagueById(id) { return (await q('leagues?id=eq.' + id + '&select=*'))[0] || null; },
    async createLeague(l) { try { return (await q('leagues', { method: 'POST', body: JSON.stringify(l) }))[0]; } catch (e) { if (/23505|duplicate key/.test(e.message)) throw Object.assign(e, { code: 'NAME_TAKEN' }); throw e; } },
    async setLeague(id, f) { await q('leagues?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(f) }); },
    async delLeague(id) { await q('leagues?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },   // members + requests go with it (on delete cascade)
    async lmembers(lid) { return q('league_members?league_id=eq.' + lid + '&order=joined_at.asc&select=*'); },
    async allLMembers(sv) { return q('league_members?server=eq.' + sv + '&select=account_id,league_id,contrib&limit=20000'); },
    async lmemberOf(acc, sv) { return (await q('league_members?account_id=eq.' + acc + '&server=eq.' + sv + '&select=*'))[0] || null; },
    async addLMember(m) { await q('league_members', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(m) }); },
    async delLMember(acc, sv) { await q('league_members?account_id=eq.' + acc + '&server=eq.' + sv, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },
    async setLMember(acc, sv, f) { await q('league_members?account_id=eq.' + acc + '&server=eq.' + sv, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(f) }); },
    async lreqsOf(lid) { return (await q('league_requests?league_id=eq.' + lid + '&select=account_id')).map(r => r.account_id); },
    async lreqsFor(acc, sv) { return (await q('league_requests?account_id=eq.' + acc + '&server=eq.' + sv + '&select=league_id')).map(r => r.league_id); },
    async addLReq(acc, sv, lid) { await q('league_requests', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ account_id: acc, server: sv, league_id: lid }) }); },
    async delLReq(acc, sv, lid) { await q('league_requests?account_id=eq.' + acc + '&server=eq.' + sv + (lid ? '&league_id=eq.' + lid : ''), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },
    async charsByIds(sv, ids) { if (!ids.length) return []; const base = 'characters?server=eq.' + sv + '&account_id=in.(' + ids.join(',') + ')&select=account_id,name,robot,power'; try { return await q(base + ',lv'); } catch (e) { return await q(base); } },
    async allPowers(sv) { return q('characters?server=eq.' + sv + '&select=account_id,power&limit=20000'); },
    async reqsFor(to, sv) { return (await q('friend_requests?to_id=eq.' + to + '&server=eq.' + sv + '&select=from_id')).map(r => r.from_id); },
    async addReq(from, to, sv) { await q('friend_requests', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ from_id: from, to_id: to, server: sv }) }); },
    async delReq(from, to, sv) { await q('friend_requests?from_id=eq.' + from + '&to_id=eq.' + to + '&server=eq.' + sv, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },
    async removeFriend(a, b, sv) { for (const [x, y] of [[a, b], [b, a]]) await q('friends?account_id=eq.' + x + '&friend_id=eq.' + y + '&server=eq.' + sv, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },
    /* auction house + mail (needs supabase_auction.sql) */
    async aucList(sv) { return q('auction_listings?server=eq.' + sv + '&order=created_at.desc&limit=300&select=*'); },
    async aucGet(id, sv) { return (await q('auction_listings?id=eq.' + id + '&server=eq.' + sv + '&select=*'))[0] || null; },
    async aucAdd(l) { return (await q('auction_listings', { method: 'POST', body: JSON.stringify(l) }))[0]; },
    async aucTake(id, sv, seller) { return (await q('auction_listings?id=eq.' + id + '&server=eq.' + sv + (seller ? '&seller_id=eq.' + seller : ''), { method: 'DELETE' }))[0] || null; },   // DELETE ... returning the row: only one caller can get it
    async payAdd(o) { return (await q('pay_orders', { method: 'POST', body: JSON.stringify(o) }))[0]; },
    async payGet(id) { return (await q('pay_orders?id=eq.' + id + '&select=*'))[0] || null; },
    async payBySession(sid) { return (await q('pay_orders?session_id=eq.' + encodeURIComponent(sid) + '&select=*'))[0] || null; },
    async payUpdate(id, f, from) { return (await q('pay_orders?id=eq.' + id + (from ? '&status=eq.' + from : ''), { method: 'PATCH', body: JSON.stringify(f) }))[0] || null; },   // one atomic update: only one caller gets the row back
    async mailAdd(m) { return (await q('mail', { method: 'POST', body: JSON.stringify(m) }))[0]; },
    async mailList(acc, sv) { return q('mail?account_id=eq.' + acc + '&server=eq.' + sv + '&order=created_at.desc&limit=100&select=*'); },
    async mailCount(acc, sv) { return (await q('mail?account_id=eq.' + acc + '&server=eq.' + sv + '&select=id&limit=1000')).length; },
    async mailAddMany(rows) { return rows.length ? q('mail', { method: 'POST', body: JSON.stringify(rows) }) : []; },   // ONE request for many envelopes
    async mailTakeMany(ids, acc, sv) { return ids.length ? q('mail?id=in.(' + ids.join(',') + ')&account_id=eq.' + acc + '&server=eq.' + sv, { method: 'DELETE' }) : []; },   // ONE request: deletes them and returns the rows (each can only be taken once)
    async mailTake(id, acc, sv) { return (await q('mail?id=eq.' + id + '&account_id=eq.' + acc + '&server=eq.' + sv, { method: 'DELETE' }))[0] || null; },
  };
}
const store = SB_URL && SB_KEY ? supabaseStore() : memoryStore();

/* ---------------- helpers ---------------- */
const hits = new Map();   // simple per-IP rate limit
function limited(ip, key, max, windowMs) {
  const k = key + '|' + ip, now = Date.now(); const a = (hits.get(k) || []).filter(t => now - t < windowMs); a.push(now); hits.set(k, a); return a.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.some(t => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

const SAVE_MAX = 400000;   // biggest cloud save in characters (bytes of text)
const pub = p => ({ id: p.id, name: p.name, robot: p.robot, power: p.power });
function readBody(req, max = 8192) { return new Promise((res, rej) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > max) { rej(new Error('too big')); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { res(ch.length ? JSON.parse(Buffer.concat(ch).toString()) : {}); } catch (e) { rej(new Error('bad json')); } }); }); }
/* ---------------- PLAY INTEGRITY: only the real game installed from Google Play may use the online server ----------------
   INTEGRITY_MODE (Render environment):  off = nothing happens | log = checks and writes the result in the log + /health, blocks NOBODY (use this first) | enforce = phones that did not pass get 403.
   GOOGLE_SERVICE_ACCOUNT_JSON = the service account key (whole JSON text, or the same text in base64).  PLAY_PACKAGE = package name (default below).
   INTEGRITY_DEVICE = 'device' (default: real, normal phone) or 'basic' (also accepts phones with a custom ROM / unlocked bootloader).
   Flow: phone asks /api/integrity/nonce -> the app asks Google for a token with that nonce -> phone sends the token to /api/integrity/verify -> we ask Google to decode it. */
const INTEGRITY_MODE = (process.env.INTEGRITY_MODE || 'log').toLowerCase(), PLAY_PACKAGE = process.env.PLAY_PACKAGE || 'com.ironnova.deathbound';
const INTEGRITY_DEVICE = (process.env.INTEGRITY_DEVICE || 'device').toLowerCase();
const INTEG = { ok: new Map(), nonces: new Map(), stat: { ok: 0, fail: 0, last: '' } };   // ok: session hash -> valid until | nonces: player id -> [{ n, exp }]
const integOk = h => (INTEG.ok.get(h) || 0) > Date.now();
setInterval(() => { const now = Date.now(); for (const [k, v] of INTEG.ok) if (v < now) INTEG.ok.delete(k); for (const [k, a] of INTEG.nonces) { const b = a.filter(x => x.exp > now); if (b.length) INTEG.nonces.set(k, b); else INTEG.nonces.delete(k); } }, 600e3).unref();
let SA = null; try { const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || ''; if (raw) SA = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')); } catch (e) { console.error('GOOGLE_SERVICE_ACCOUNT_JSON is not valid'); }
function httpsJson(method, url, headers, body) {
  return new Promise((res, rej) => {
    const u = new URL(url), r = https.request({ method, hostname: u.hostname, path: u.pathname + u.search, headers, timeout: 15000 }, resp => { const ch = []; resp.on('data', c => ch.push(c)); resp.on('end', () => { let j = {}; try { j = JSON.parse(Buffer.concat(ch).toString() || '{}'); } catch (e) { } res({ status: resp.statusCode, json: j }); }); });
    r.on('timeout', () => r.destroy(new Error('google timeout'))); r.on('error', rej); if (body) r.write(body); r.end();
  });
}
let gTok = { v: '', exp: 0 };
async function googleToken() {   // service account -> OAuth access token (scope playintegrity), kept for ~50 minutes
  if (gTok.v && gTok.exp > Date.now() + 60e3) return gTok.v;
  if (!SA || !SA.client_email || !SA.private_key) throw new Error('no service account');
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), iat = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/playintegrity', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(head).sign(SA.private_key, 'base64url');
  const body = 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + sig;
  const r = await httpsJson('POST', 'https://oauth2.googleapis.com/token', { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) }, body);
  if (!r.json.access_token) throw new Error('google login failed: ' + (r.json.error_description || r.json.error || r.status));
  gTok = { v: r.json.access_token, exp: Date.now() + (r.json.expires_in | 0 || 3000) * 1000 }; return gTok.v;
}
async function integrityDecode(token) {
  const body = JSON.stringify({ integrity_token: token }), at = await googleToken();
  const r = await httpsJson('POST', 'https://playintegrity.googleapis.com/v1/' + encodeURIComponent(PLAY_PACKAGE) + ':decodeIntegrityToken', { 'Content-Type': 'application/json', Authorization: 'Bearer ' + at, 'Content-Length': Buffer.byteLength(body) }, body);
  if (r.status !== 200 || !r.json.tokenPayloadExternal) throw new Error('decode failed: ' + r.status + ' ' + ((r.json.error && r.json.error.message) || '').slice(0, 120));
  return r.json.tokenPayloadExternal;
}
function integrityJudge(pl, nonce) {   // -> '' when this is the real game on a normal phone, otherwise the reason
  const rd = pl.requestDetails || {}, ai = pl.appIntegrity || {}, di = pl.deviceIntegrity || {}, age = Date.now() - (+rd.timestampMillis || 0);
  if (rd.requestPackageName !== PLAY_PACKAGE) return 'wrong package';
  if (rd.nonce !== nonce) return 'wrong nonce';
  if (!(age < 10 * 60e3 && age > -60e3)) return 'old token';
  if (ai.appRecognitionVerdict !== 'PLAY_RECOGNIZED') return 'app not recognized: ' + ai.appRecognitionVerdict;
  const dv = di.deviceRecognitionVerdict || [];
  if (!dv.includes('MEETS_DEVICE_INTEGRITY') && !(INTEGRITY_DEVICE === 'basic' && dv.includes('MEETS_BASIC_INTEGRITY'))) return 'device not trusted: ' + dv.join(',');
  return '';
}
const authBase = async (req) => { const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || ''); if (!m) return null; const h = sha(m[1]), p = await store.playerBySession(h); return p ? Object.assign({}, p, { _sh: h }) : null; };
async function auth(req) {
  const p = await authBase(req);
  if (p && INTEGRITY_MODE === 'enforce' && !integOk(p._sh)) throw Object.assign(new Error('Please play the game installed from Google Play.'), { http: 403, code: 'INTEGRITY' });
  return p;
}
async function openSession(p) { const token = crypto.randomBytes(32).toString('hex'); await store.createSession({ token_hash: sha(token), player_id: p.id, expires_at: new Date(Date.now() + SESSION_DAYS * 864e5).toISOString() }); return token; }

/* ---------------- routes ---------------- */
const routes = {
  'POST /api/guest': async (req, ip) => {
    if (limited(ip, 'guest', 30, 3600e3)) return [429, { error: 'Too many new accounts from this connection. Try again later.' }];
    const code = newCode(); const p = await store.createPlayer({ code_hash: codeHash(code), name: 'Guest' + (1000 + crypto.randomInt(9000)) });
    return [200, { code, token: await openSession(p), player: pub(p) }];
  },
  'POST /api/login': async (req, ip, body) => {
    if (limited(ip, 'login', 10, 600e3)) return [429, { error: 'Too many tries. Wait 10 minutes.' }];
    const n = normCode(body.code); if (n.length !== 27 || !n.startsWith('RW')) return [400, { error: 'That code is not valid.' }];
    const p = await store.playerByCode(codeHash(body.code)); if (!p) return [404, { error: 'Code not found.' }];
    await store.updatePlayer(p.id, { last_seen: new Date().toISOString() });
    return [200, { token: await openSession(p), player: pub(p) }];
  },
  'POST /api/integrity/nonce': async (req, ip) => {
    const p = await authBase(req); if (!p) return [401, { error: 'Please log in again.' }];
    if (INTEGRITY_MODE === 'off') return [200, { verified: true }];
    if (integOk(p._sh)) return [200, { verified: true }];
    if (limited(ip, 'integnonce', 120, 3600e3)) return [429, { error: 'Too many tries. Wait a little.' }];
    const n = crypto.randomBytes(32).toString('base64url'), a = (INTEG.nonces.get(p.id) || []).filter(x => x.exp > Date.now()).slice(-4); a.push({ n, exp: Date.now() + 10 * 60e3 }); INTEG.nonces.set(p.id, a);
    return [200, { nonce: n }];
  },
  'POST /api/integrity/verify': async (req, ip, body) => {
    const p = await authBase(req); if (!p) return [401, { error: 'Please log in again.' }];
    if (INTEGRITY_MODE === 'off') return [200, { ok: true }];
    if (limited(ip, 'integverify', 120, 3600e3)) return [429, { error: 'Too many tries. Wait a little.' }];
    const tok = String(body.token || ''); if (tok.length < 50 || tok.length > 6000) return [400, { error: 'Bad token.' }];
    const mine = INTEG.nonces.get(p.id) || []; let reason = '', pl = null;
    try { pl = await integrityDecode(tok); } catch (e) { reason = 'error: ' + e.message; }
    if (pl) { const n = (pl.requestDetails || {}).nonce, i = mine.findIndex(x => x.n === n && x.exp > Date.now()); if (i < 0) reason = 'unknown nonce'; else { mine.splice(i, 1); INTEG.nonces.set(p.id, mine); reason = integrityJudge(pl, n); } }
    if (!reason) { INTEG.ok.set(p._sh, Date.now() + 24 * 3600e3); INTEG.stat.ok++; INTEG.stat.last = 'ok'; console.log('INTEGRITY ok ' + p.id); return [200, { ok: true }]; }
    INTEG.stat.fail++; INTEG.stat.last = reason.slice(0, 160); console.log('INTEGRITY FAIL ' + p.id + ': ' + reason);
    if (INTEGRITY_MODE === 'enforce') return [403, { error: 'This copy of the game could not be verified. Please install Death Bound from Google Play.', code: 'INTEGRITY' }];
    return [200, { ok: false, logged: true }];   // log mode: nobody is blocked
  },
  'POST /api/me': async (req) => { const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }]; return [200, { player: pub(p) }]; },
  'POST /api/robot': async (req, ip, body) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    const r = body.robot; if (!Number.isInteger(r) || r < 0 || r >= ROBOTS) return [400, { error: 'Bad robot.' }];
    return [200, { player: pub(await store.updatePlayer(p.id, { robot: r })) }];
  },
};

/* ---------------- characters (one per account per server) ---------------- */
const SERVERS = 5, NAME_OK = /^[\p{L}\p{N} _-]{3,14}$/u;
const chPub = (p, c) => ({ id: p.id, name: c.name, robot: c.robot, server: c.server, power: c.power || 0 });

/* ---------------- ARENA: everything lives in memory (rooms, who is online, chat, matchmaking) ----------------
   Players poll POST /api/arena/poll every ~1.5 s. That call is also the heartbeat: no call for 25 s = the player is gone.
   Rooms are per server (1..5). Matchmaking: two rooms with the same mode and the same number of players, both "searching", become a match. */
const FREQ_TTL = 120e3, MAX_FRIENDS = 50;
const ONLINE_TTL = 25e3, INVITE_TTL = 60e3, VS_RESET = 180e3;
const loadingNow = (e, ar) => !!(ar && ar.run && ar.state === 'running' && (ar.run.lp.get(e.id) | 0) < 100);   // this player is still loading the current stage
const ttlOf = (e, ar) => {
  if (!ar) return ONLINE_TTL;
  if (ar.state !== 'starting' && ar.state !== 'running') return ONLINE_TTL;
  if (!socks.has(e.id)) return GONE_TTL;   // his websocket is closed too: he closed the game or lost the signal, do not keep the others waiting for him
  return ar.state === 'starting' || loadingNow(e, ar) ? LOAD_TTL : RUN_TTL;   // websocket still open but silent: a phone that is busy loading gets a bit more time
};
const clampI = (v, a, b) => Math.max(a, Math.min(b, v | 0));
const LV_CAP = 50;   // the highest level in the game (LVL_MAX in profile.js). A phone that says more is lying.
const W = Array.from({ length: SERVERS + 1 }, () => ({ pres: new Map(), rooms: new Map(), adv: new Map(), fights: new Map(), chat: [], seq: 0 }));
const where = new Map();           // account id -> server number it is on right now
let roomSeq = 100, matchSeq = 0, pmSeq = 0;

const EQ_KEYS = ['weapon', 'helmet', 'ring1', 'ring2', 'armor', 'shoes', 'heal', 'wings', 'neck', 'glove'];
const cleanEq = x => {   // what a player wears: { slot: [itemId, upgradeLevel] }, shown in the Hall of Fame profile
  const o = {}; if (x && typeof x === 'object') for (const k of EQ_KEYS) { const v = x[k]; if (Array.isArray(v) && typeof v[0] === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(v[0])) o[k] = [v[0], clampI(v[1], 0, 12)]; }
  return o;
};
async function flushChar(e) {   // save power / level / equipment of this character (the Hall of Fame reads it, also for players who are offline)
  if (!e.dirty) return; e.dirty = false; e.savedAt = Date.now();
  try { await store.saveChar(e.id, e.sv, { power: e.power, lv: e.lv, eq: e.eq }); }
  catch (err) { try { await store.saveChar(e.id, e.sv, { power: e.power }); } catch (err2) { console.error('save char: ' + err2.message); } }   // supabase_hall.sql not run yet: at least keep the power
}
const cleanWeapon = w => {
  const name = String((w && w.name) || 'Standard cannon').replace(/[<>]/g, '').slice(0, 28);
  const img = w && typeof w.img === 'string' && /^assets\/[A-Za-z0-9_\/.-]{1,120}$/.test(w.img) && !w.img.includes('..') ? w.img : '';
  return { name, img, lv: clampI(w && w.lv, 0, 12) };   // lv = weapon upgrade level (+9..+12 shows the aura in Arena / Adventure rooms)
};
async function loadLg(e) {   // which league am I in? { id, name } or null
  try { const m = await store.lmemberOf(e.id, e.sv); const L = m && await store.leagueById(m.league_id); e.lg = L ? { id: L.id, name: L.name, bonus: m.bonus | 0 } : null; }
  catch (err) { e.lg = null; }   // supabase_league.sql not run yet: the game still works without leagues
}
const presLoading = new Map();   // sv:id -> promise: two calls that arrive while the first one is still loading the player must share ONE presence entry (two entries = a room made under the first one that the player is no longer 'in')
async function touch(p, body) {
  const sv = body.server | 0; if (sv < 1 || sv > SERVERS) throw Object.assign(new Error('bad server'), { http: 400 });
  const old = where.get(p.id); if (old && old !== sv) dropPlayer(p.id);
  let e = W[sv].pres.get(p.id);
  if (!e) {
    const key = sv + ':' + p.id; let pr = presLoading.get(key);
    if (!pr) { pr = loadPres(p, sv).finally(() => presLoading.delete(key)); presLoading.set(key, pr); }
    e = await pr; const cur = W[sv].pres.get(p.id); if (cur) e = cur;
  }
  return touchApply(e, sv, body);
}
async function loadPres(p, sv) {
  {
    const c = await store.charAt(p.id, sv); if (!c) throw Object.assign(new Error('You have no character on this server.'), { http: 404 });
    const e = { id: p.id, name: c.name, robot: c.robot, lv: clampI(c.lv || 1, 1, LV_CAP), power: clampI(c.power || 0, 0, 9999999), eq: cleanEq(c.eq), dirty: false, savedAt: 0, weapon: cleanWeapon(), room: null, adv: null, invites: [], advInvites: [], last: 0, lastChat: 0, fr: new Set(), fReq: [], pms: [], pmSince: 0, notes: [] };
    try { for (const id of await store.friendIds(p.id, sv)) e.fr.add(id); } catch (err) { console.error('friends load: ' + err.message); }   // no friends table yet (run supabase_friends.sql): the game still works
    try { for (const fid of await store.reqsFor(p.id, sv)) { const fc = await store.charAt(fid, sv); if (fc) e.fReq.push({ from: { id: fid, name: fc.name }, at: Date.now() }); } } catch (err) { }   // friend requests that came while I was offline
    e.sv = sv; e.lg = null; await loadLg(e);   // sv must be set BEFORE loading the league, or the league (and its bonus) is missing after a server restart / reconnect
    try { e.mailN = await store.mailCount(p.id, sv); } catch (err) { e.mailN = 0; }   // envelope badge (needs supabase_auction.sql; the game still works without it)
    if (W[sv].pres.has(p.id)) return W[sv].pres.get(p.id);   // (safety) somebody else already made it: never replace a live entry
    W[sv].pres.set(p.id, e); where.set(p.id, sv);
    return e;
  }
}
function touchApply(e, sv, body) {
  e.last = Date.now(); e.sv = sv; e.lsince = body.lsince | 0; if (e.away) e.away = 0;   // any call from his phone = he is back
  if (body.lv != null) { const v = clampI(body.lv, 1, LV_CAP); if (v !== e.lv) { e.lv = v; e.dirty = true; } }
  if (body.power != null) { const v = clampI(body.power, 0, 9999999); if (v !== e.power) { e.power = v; e.dirty = true; } }
  if (body.eq && typeof body.eq === 'object') { const v = cleanEq(body.eq); if (JSON.stringify(v) !== JSON.stringify(e.eq)) { e.eq = v; e.dirty = true; } }
  if (body.weapon) e.weapon = cleanWeapon(body.weapon);
  if (body.pmSince != null) e.pmSince = body.pmSince | 0;
  return e;
}
function dropPlayer(id) {
  const sv = where.get(id); if (!sv) return; const e = W[sv].pres.get(id);
  if (e) { leaveRoom(e); leaveAdv(e); dropGhosts(e); flushChar(e); } W[sv].pres.delete(id); where.delete(id);
}
const mem = (w, r, id) => { const e = w.pres.get(id); return e ? { id, name: e.name, robot: e.robot, lv: e.lv, power: e.power || 0, weapon: e.weapon, ready: r.ready.has(id), host: r.hostId === id, ws: socks.has(id), away: !!e.away, league: e.lg ? e.lg.id : null } : null; };
const OUT_MS = 8e3;   // ARENA FIGHT: a player whose phone says nothing for this long (game closed, signal lost, app in the background) is OUT of the fight for good
const fightLive = m => !!(m && m.fight && m.fight.go && !m.fight.over);
/* A player LEAVES a running fight (pressed Leave, left the room, closed the game, lost the signal): he is out for good. He cannot come back, his robot dies on every phone
   (one 'out' event: "from turn tc on he is dead", the same on every phone), and the fight goes on while his side still has somebody (2 vs 2). When a whole side is out, the other side wins. */
function markOut(m, id) {
  const F = m && m.fight; if (!F || !F.go || F.over || F.out[id]) return;
  const ti = m.teams.findIndex(t => t.some(x => x.id === id)); if (ti < 0) return;
  F.out[id] = Date.now();
  F.log.push({ k: 'out', of: id, tc: Math.max(0, ...Object.values(F.tcs)) + 2, from: 'srv' });   // far enough ahead that no phone has reached that turn yet
  const left = m.teams.map(t => t.filter(x => !F.out[x.id]).length);
  if (!left[ti]) { const win = left.findIndex((n, i) => i !== ti && n > 0); F.over = { winner: win, reason: 'forfeit', by: id }; }   // his whole side is gone
  const e = W[where.get(id)] && W[where.get(id)].pres.get(id); if (e && e.room != null) leaveRoom(e);   // out of the room too
}   // a fight that started and is not finished
const roomOut = (w, r) => ({ id: r.id, mode: r.mode, slots: r.slots, state: r.state, since: r.since, hostId: r.hostId, members: r.members.map(id => mem(w, r, id)).filter(Boolean), match: r.match || null, fight: r.state === 'vs' && fightLive(r.match) ? 1 : 0 });   // fight = 1: the battle of this match is running (a player who closed the game rejoins it)
/* A player may only sit in the ONE room his presence points at (e.room / e.adv). Any other seat with his id is a ghost (made by a call that lost a race, or left by an old bug):
   it shows him twice in the room and the second copy never moves in the game. Remove such seats. */
function ghostOut(map, r, id) {
  r.members = r.members.filter(x => x !== id); r.ready.delete(id); if (r.back) r.back.delete(id);
  if (!r.members.length) return void map.delete(r.id);
  if (r.hostId === id) { r.hostId = r.members[0]; r.ready.delete(r.hostId); }
  if (r.state === 'starting' || r.state === 'searching') { r.state = 'room'; r.ready.clear(); }
}
function dropGhosts(e) {
  const w = W[e.sv]; if (!w) return;
  for (const r of [...w.rooms.values()]) if (r.id !== e.room && r.state !== 'vs' && r.members.includes(e.id)) ghostOut(w.rooms, r, e.id);
  for (const r of [...w.adv.values()]) if (r.id !== e.adv && r.state !== 'running' && r.members.includes(e.id)) ghostOut(w.adv, r, e.id);
}
function leaveRoom(e) {
  const w = W[e.sv], r = e.room != null && w.rooms.get(e.room); e.room = null; if (!r) return;
  if (r.state === 'vs' && r.match) markOut(r.match, e.id);   // leaving the room in the middle of a fight = out of the fight
  r.members = r.members.filter(x => x !== e.id); r.ready.delete(e.id); r.back.delete(e.id);
  if (!r.members.length) return void w.rooms.delete(r.id);
  if (r.hostId === e.id) { r.hostId = r.members[0]; r.ready.delete(r.hostId); }
  if (r.state === 'searching') r.state = 'room';
  if (r.state === 'vs' && r.back.size >= r.members.length) { r.state = 'room'; r.match = null; r.ready.clear(); }
  r.slots = Math.max(r.slots, r.members.length);
}
/* ---------------- ADVENTURE ROOMS (co-op, max 4 players) - same presence / chat / poll as the Arena ----------------
   A room: { id, map (adventure map id or null), diff (0 normal, 1 hard, 2 heroic), hostId, members, ready, state: 'room' | 'starting' }.
   The host picks the map + difficulty, the others press Ready, the host presses Start. After Start the room counts down ('starting', 3 s) and becomes 'running': a co-op RUN through the map's stages.
   Every phone plays the stage on its own copy of the game engine; the server only keeps the party together: run = { id, stage, total, st: Map(playerId -> 'fight' | 'won' | 'dead') }.
   When every member has 'won' the current stage, the whole party moves to the next stage together. After the last stage the room goes back to 'room' (the players choose another map or leave). */
const ADV_SLOTS = 4, MAP_ID_OK = /^[a-z0-9_]{1,24}$/;
const START_DELAY = 3e3, RUN_TTL = 12e3, LOAD_TTL = 40e3, GONE_TTL = 6e3, WS_GRACE = 1.2e3, WS_GRACE_LOAD = 15e3, AWAY_MAX = 20 * 60e3;   // RECONNECT: in a RUNNING adventure a silent player is only marked AWAY after GONE_TTL / RUN_TTL (he stays in the party, the others carry on and his turn is skipped quickly); he can come back until the stage is over (or AWAY_MAX)
   // GONE_TTL: no poll AND no websocket (app closed / signal gone) = AWAY after 6 s   // LOAD_TTL / WS_GRACE_LOAD: a phone that is still loading the stage (heavy work, slow network) gets much more time before it counts as disconnected.    // countdown before the run starts; a player in a running adventure may be silent this long before he counts as disconnected (the phone reports every 1.5 s) - the others then carry on without him
let runSeq = 0;
const runOut = r => r.run ? { id: r.run.id, stage: r.run.stage, total: r.run.total, m: Object.fromEntries(r.members.map(id => [id, r.run.st.get(id) || 'fight'])), lp: Object.fromEntries(r.members.map(id => [id, (r.run.lp && r.run.lp.get(id)) | 0])) } : null;
const advOut = (w, r) => ({ id: r.id, map: r.map, diff: r.diff, slots: ADV_SLOTS, state: r.state, since: r.since, hostId: r.hostId, members: r.members.map(id => mem(w, r, id)).filter(Boolean), run: runOut(r), next: r.next ? { stage: r.next.stage, total: r.next.total } : null });
const isAway = (r, id) => { const x = W[r.sv] && W[r.sv].pres.get(id); return !x || !!x.away; };
function pruneAway(r) {   // take the players who are still away out of the party (the stage they missed is over)
  for (const id of r.members.slice()) if (isAway(r, id)) { const x = W[r.sv] && W[r.sv].pres.get(id); if (x) { x.adv = null; x.away = 0; } r.members = r.members.filter(m => m !== id); r.ready.delete(id); if (r.run) r.run.st.delete(id); }
  if (r.members.length && !r.members.includes(r.hostId)) r.hostId = r.members[0];
}
function markAway(e, r) {   // a player of a RUNNING adventure went silent (closed the game, lost signal, lags): he STAYS in the party so he can come back, the others do not wait for him
  if (e.away) return; e.away = Date.now();
  if (r.hostId === e.id) { const nh = r.members.find(id => id !== e.id && !isAway(r, id)); if (nh) { r.hostId = nh; r.ready.delete(nh); } }   // somebody who is still here becomes host (he numbers the frames of the enemy turns)
  pushPres(r);   // tell the others RIGHT NOW over the websocket (new host + who is away) instead of waiting for their next poll
  advanceRun(r);
}
function pushPres(r) {
  if (!r || !r.members) return;
  const away = r.members.filter(id => isAway(r, id)), out = JSON.stringify({ from: 'srv', d: { k: 'pres', host: r.hostId, away } });
  for (const id of r.members) if (!isAway(r, id)) wsDeliver(id, r.sv, out, false);
}
function endRun(r) { r.state = 'room'; r.run = null; r.next = null; r.ready.clear(); r.since = Date.now(); }   // the party finished the last stage (or everybody left the run): back to the room
function advanceRun(r) {   // everybody 'won' this stage -> next stage for all, or the adventure is complete
  if (r.state !== 'running' || !r.run || !r.members.length) return;
  const run = r.run, live = r.members.filter(id => !isAway(r, id)); if (!live.length) return;   // everybody is away: the sweeper ends the run
  if (!live.every(id => run.st.get(id) === 'won')) return;   // an AWAY player never holds the others back
  pruneAway(r);   // the stage is over: a player who was away cannot come back to it any more
  if (run.stage + 1 >= run.total) return endRun(r);
  /* stage cleared (loot taken): the party goes back to the ROOM, which now shows the next stage (2 / 5 ...). Everybody still here stays Ready, the host can invite
     players for the free slots (they join, press Ready) and presses Start when he wants: r.next = the stage the party plays next. */
  r.next = { stage: run.stage + 1, total: run.total }; r.state = 'room'; r.run = null; r.since = Date.now();
  r.ready = new Set(r.members.filter(id => id !== r.hostId));
}
function advStep(r) {   // 'starting' -> 'running' after the countdown
  if (r.state === 'starting' && Date.now() - r.since >= START_DELAY) {
    r.state = 'running'; r.since = Date.now();
    const nx = r.next; r.next = null;   // continuing an adventure (stage 2, 3 ...) or a fresh one (stage 1)
    r.run = { id: ++runSeq, stage: nx ? nx.stage : 0, total: nx ? nx.total : (r.total || 1), st: new Map(r.members.map(id => [id, 'fight'])), lp: new Map() };
  }
}
function leaveAdv(e) {
  const w = W[e.sv], r = e.adv != null && w.adv.get(e.adv); e.adv = null; e.away = 0; pendWs.delete(e.id); if (!r) return;
  r.members = r.members.filter(x => x !== e.id); r.ready.delete(e.id);
  if (!r.members.length) return void w.adv.delete(r.id);
  if (r.hostId === e.id) { r.hostId = r.members[0]; r.ready.delete(r.hostId); }
  if (r.state === 'starting') { r.state = 'room'; r.ready.clear(); }
  if (r.state === 'running' && r.run) { r.run.st.delete(e.id); advanceRun(r); }   // the others do not wait for a player who left
}
const BOARD_CAP = 45e3, BOARD_STALE = 6e3;
function boardOp(e, b, kind) {
  const w = W[e.sv], now = Date.now(); let holder, ids, bid = String(b.bid || '').slice(0, 40);
  if (kind === 'adv') { const r = e.adv != null && w.adv.get(e.adv); if (!r) return { gone: true }; holder = r; ids = r.members.slice(); }
  else { const rm = e.room != null && w.rooms.get(e.room), m = rm && rm.match; if (!m) return { gone: true }; holder = m; ids = m.teams.flat().map(x => x.id); if (!ids.includes(e.id)) return { gone: true }; }
  const boards = holder.boards || (holder.boards = {});
  let B = boards[bid];
  if (!B) {
    if (b.op !== 'open' || !bid) return { gone: true };
    for (const k of Object.keys(boards)) if (Object.keys(boards).length >= 3) delete boards[k];   // keep only the latest few
    const n = b.n === 30 ? 30 : 9, per = b.per === 2 ? 2 : 1;
    B = boards[bid] = { seed: crypto.randomInt(1, 2 ** 31 - 1), n, per, picks: new Array(n).fill(null), used: {}, seen: {}, at: now, done: false };
  }
  B.seen[e.id] = now;
  if (b.op === 'pick' && !B.done) {
    const i = b.i | 0;
    if (i >= 0 && i < B.n && !B.picks[i] && (B.used[e.id] || 0) < B.per) { B.picks[i] = { id: e.id, name: e.name }; B.used[e.id] = (B.used[e.id] || 0) + 1; }
  }
  if (!B.done) {   // finished when everybody present used all their flips (a player that went silent or left does not hold the others back)
    const need = ids.filter(id => now - (B.seen[id] || B.at) < BOARD_STALE || id === e.id);
    if (!need.length || need.every(id => (B.used[id] || 0) >= B.per) || now - B.at > BOARD_CAP) B.done = true;
  }
  return { seed: B.seed, n: B.n, per: B.per, picks: B.picks, done: B.done, mine: B.used[e.id] || 0, left: Math.max(0, Math.round((BOARD_CAP - (now - B.at)) / 1000)) };
}
const needAdv = (e, host) => { const r = e.adv != null && W[e.sv].adv.get(e.adv); if (!r) throw Object.assign(new Error('You are not in an adventure room.'), { http: 409 }); if (host && r.hostId !== e.id) throw Object.assign(new Error('Only the host can do that.'), { http: 403 }); return r; };
function tryMatch(w, r) {
  const lgOf = x => { const hh = w.pres.get(x.hostId); return hh && hh.lg ? hh.lg.id : null; };   // League Fight: only against ANOTHER league
  const other = [...w.rooms.values()].filter(o => o !== r && o.state === 'searching' && o.mode === r.mode && o.members.length === r.members.length && (r.mode !== 'league' || (lgOf(o) && lgOf(o) !== lgOf(r)))).sort((a, b) => a.since - b.since)[0];
  if (!other) return false;
  const snap = x => x.members.map(id => mem(w, x, id)).filter(Boolean);
  const match = { id: ++matchSeq, mapSeed: crypto.randomInt(1e6), teams: [snap(other), snap(r)], at: Date.now(), mode: r.mode };
  w.fights.set(match.id, match);   // a fight stays findable by its id even when a player's room is gone (he closed the game): that is how he REJOINS
  for (const x of [other, r]) { x.state = 'vs'; x.match = match; x.back = new Set(); x.since = Date.now(); }
  return true;
}
setInterval(() => {   // remove players that stopped polling, reset finished VS screens
  const now = Date.now();
  for (let sv = 1; sv <= SERVERS; sv++) {
    const w = W[sv];
    for (const e of [...w.pres.values()]) {
      dropGhosts(e);
      const ar = e.adv != null && w.adv.get(e.adv);
      const fr = e.room != null && w.rooms.get(e.room), fm = fr && fr.state === 'vs' && fightLive(fr.match) ? fr.match : null;   // ARENA FIGHT: he is in a battle that is still running
      if (now - e.last > ttlOf(e, ar)) { if (ar && ar.state === 'running' && ar.run && !loadingNow(e, ar)) markAway(e, ar); else dropPlayer(e.id); }   // running stage: AWAY (can come back); anything else: gone
      else if (e.dirty && now - e.savedAt > 15000) flushChar(e);
    }
    for (const r of w.rooms.values()) if (r.state === 'vs' && now - r.since > VS_RESET) { r.state = 'room'; r.match = null; r.ready.clear(); }
    for (const m of w.fights.values()) { const F = m.fight; if (F && F.go && !F.over) for (const x of m.teams.flat()) if (!F.out[x.id] && now - (F.seen[x.id] || F.at) > OUT_MS) markOut(m, x.id); }   // closed the game / lost the signal in a fight: out for good
    for (const [id, m] of w.fights) { const F = m.fight; if (now - m.at > 45 * 60e3 || (F && F.over && now - (F.overAt || now) > 180e3) || (!F && now - m.at > 5 * 60e3)) w.fights.delete(id); }   // old / finished fights
    for (const r of [...w.adv.values()]) {
      advStep(r);
      if (r.state === 'running' && r.run) {
        const ids = r.members.slice();
        if (ids.every(id => isAway(r, id))) { for (const id of ids) dropPlayer(id); continue; }   // everybody is gone: the run is over
        for (const id of ids) { const x = w.pres.get(id); if (x && x.away && now - x.away > AWAY_MAX) dropPlayer(id); }
        if (w.adv.has(r.id)) advanceRun(r);
      }
    }
  }
}, 2500).unref();

async function makeFriends(a, id, name) {   // a = the player who is online here, id / name = the other one (online or not)
  const sv = a.sv, o = W[sv].pres.get(id);
  await store.addFriend(a.id, id, sv); a.fr.add(id); if (o) o.fr.add(a.id);
  a.fReq = a.fReq.filter(i => i.from.id !== id); if (o) o.fReq = o.fReq.filter(i => i.from.id !== a.id);
  try { await store.delReq(id, a.id, sv); await store.delReq(a.id, id, sv); } catch (err) { }
  a.notes.push('You and ' + name + ' are now friends.'); if (o) o.notes.push('You and ' + a.name + ' are now friends.');
}
const needRoom = (e, host) => { const r = e.room != null && W[e.sv].rooms.get(e.room); if (!r) throw Object.assign(new Error('You are not in a room.'), { http: 409 }); if (host && r.hostId !== e.id) throw Object.assign(new Error('Only the host can do that.'), { http: 403 }); return r; };
const arenaRoute = fn => async (req, ip, body) => { const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }]; try { return [200, await fn(await touch(p, body), body, p)]; } catch (e) { if (e.http) return [e.http, { error: e.message }]; throw e; } };
const liveFightOf = (w, id) => {
  return null;   // a player who left a fight (or lost the connection) is OUT for good: there is no way back into it
  for (const m of w.fights.values()) { const F = m.fight; if (F && F.go && !F.over && m.teams.some(t => t.some(x => x.id === id))) return { id: m.id, mode: m.mode, mapSeed: m.mapSeed, teams: m.teams }; }
  return null;
};
const snapshot = (e, sinceSeq) => {
  const w = W[e.sv], now = Date.now(); for (const ar of w.adv.values()) advStep(ar); e.invites = e.invites.filter(i => now - i.at < INVITE_TTL && w.pres.has(i.from.id)); e.advInvites = e.advInvites.filter(i => now - i.at < INVITE_TTL && w.pres.has(i.from.id));
  let since = sinceSeq | 0; if (since > w.seq) since = 0;
  const msgs = w.chat.filter(m => m.seq > since).slice(-40);
  return {
    online: [...w.pres.values()].map(x => ({ id: x.id, name: x.name, robot: x.robot, lv: x.lv })).slice(0, 200),
    rooms: [...w.rooms.values()].sort((a, b) => b.id - a.id).slice(0, 30).map(r => roomOut(w, r)),
    myRoom: e.room != null && w.rooms.get(e.room) ? roomOut(w, w.rooms.get(e.room)) : null,
    myFight: liveFightOf(w, e.id),   // a fight of mine that is still going on (I closed the game / lost the signal, even if my room is gone): the phone takes me back into it
    invites: e.invites, chat: msgs, seq: w.seq, me: e.id, mail: e.mailN | 0,
    advRooms: [...w.adv.values()].sort((a, b) => b.id - a.id).slice(0, 30).map(r => advOut(w, r)),
    myAdv: e.adv != null && w.adv.get(e.adv) ? advOut(w, w.adv.get(e.adv)) : null, advInvites: e.advInvites,
    lg: e.lg, lchat: e.lg ? lchatOf(e.lg.id).log.filter(m => m.seq > (e.lsince > lchatOf(e.lg.id).seq ? 0 : e.lsince)).slice(-40) : [], lseq: e.lg ? lchatOf(e.lg.id).seq : 0,
    fReq: e.fReq, pm: e.pms.filter(m => m.id > (e.pmSince > pmSeq ? 0 : e.pmSince)).slice(-30), pmSeq, notes: e.notes.splice(0),   // friend requests, private messages, one-time notices
  };
};
Object.assign(routes, {
  'POST /api/servers': async (req) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    const list = [];   // 'players' = who is inside that server right now (live presence), not how many characters were ever created there
    for (let i = 1; i <= SERVERS; i++) { const c = await store.charAt(p.id, i); list.push({ id: i, players: W[i].pres.size, mine: c ? { name: c.name, robot: c.robot } : null }); }
    return [200, { servers: list }];
  },
  'POST /api/enter': async (req, ip, body) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    const sv = body.server | 0; if (sv < 1 || sv > SERVERS) return [400, { error: 'Bad server.' }];
    const c = await store.charAt(p.id, sv); if (!c) return [404, { error: 'No character on this server.' }];
    return [200, { player: chPub(p, c) }];
  },
  // ---- CLOUD SAVE: the phone sends a copy of the character's progress (items, chips, stones, level, adventure) and gets it back after a re-install ----
  'POST /api/save/get': async (req, ip, body) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    const sv = body.server | 0; if (sv < 1 || sv > SERVERS) return [400, { error: 'Bad server.' }];
    const c = await store.charAt(p.id, sv); if (!c) return [404, { error: 'No character on this server.' }];
    const r = await store.getSave(p.id, sv); return [200, { save: r && typeof r.save === 'string' && r.save ? r.save : null, t: r ? +r.save_t || 0 : 0 }];
  },
  'POST /api/save/put': async (req, ip, body) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    if (limited(ip, 'saveput', 90, 600e3)) return [429, { error: 'Saving too fast. Wait a moment.' }];
    const sv = body.server | 0; if (sv < 1 || sv > SERVERS) return [400, { error: 'Bad server.' }];
    const v = body.save, t = Math.min(+body.t || 0, Date.now() + 864e5);
    if (typeof v !== 'string' || v.length < 2 || v.length > SAVE_MAX) return [400, { error: 'Bad save.' }];
    let o; try { o = JSON.parse(v); } catch (e) { return [400, { error: 'Bad save.' }]; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || !o.profile || typeof o.profile !== 'object') return [400, { error: 'Bad save.' }];
    if (Number(o.profile.lvl) > LV_CAP) return [400, { error: 'Bad save.' }];   // impossible level: refuse the copy (the real one stays on the server)
    const c = await store.charAt(p.id, sv); if (!c) return [404, { error: 'No character on this server.' }];
    const old = await store.getSave(p.id, sv); if (old && (+old.save_t || 0) > t) return [409, { error: 'A newer save is already on the server.', t: +old.save_t }];   // an older phone copy never overwrites a newer one
    await store.putSave(p.id, sv, v, t);
    return [200, { ok: true }];
  },
  'POST /api/character': async (req, ip, body) => {
    const p = await auth(req); if (!p) return [401, { error: 'Please log in again.' }];
    const sv = body.server | 0, robot = body.robot, name = String(body.name || '').replace(/\s+/g, ' ').trim();
    if (sv < 1 || sv > SERVERS) return [400, { error: 'Bad server.' }];
    if (!Number.isInteger(robot) || robot < 0 || robot >= ROBOTS) return [400, { error: 'Bad robot.' }];
    if (!NAME_OK.test(name)) return [400, { error: 'Name must be 3 to 14 letters or numbers.' }];
    try { return [200, { player: chPub(p, await store.createChar({ account_id: p.id, server: sv, robot, name })) }]; }
    catch (e) { if (e.code === 'NAME_TAKEN') return [409, { error: 'Name already taken' }]; if (e.code === 'HAS_CHAR') return [409, { error: 'You already have a character on this server.' }]; throw e; }
  },

  'POST /api/arena/poll': arenaRoute(async (e, b) => snapshot(e, b.since)),
  'POST /api/arena/chat': arenaRoute(async (e, b) => {
    const w = W[e.sv], t = String(b.text || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!t) return { ok: true }; if (Date.now() - e.lastChat < 700) throw Object.assign(new Error('Slow down.'), { http: 429 });
    e.lastChat = Date.now(); w.chat.push({ seq: ++w.seq, who: e.name, text: t }); if (w.chat.length > 60) w.chat.shift(); return { ok: true };
  }),
  'POST /api/arena/create': arenaRoute(async (e, b) => {
    const w = W[e.sv]; leaveRoom(e); leaveAdv(e); dropGhosts(e);
    const mode = b.mode === 'league' ? 'league' : 'free'; if (mode === 'league' && !e.lg) throw Object.assign(new Error('League Fight needs a league. Join or create one in the League House.'), { http: 400 });
    const r = { id: ++roomSeq, mode, slots: clampI(b.slots || 2, 1, 4), hostId: e.id, members: [e.id], ready: new Set(), back: new Set(), state: 'room', since: Date.now(), match: null };
    w.rooms.set(r.id, r); e.room = r.id; return snapshot(e, b.since);
  }),
  'POST /api/arena/join': arenaRoute(async (e, b) => {
    const w = W[e.sv], r = w.rooms.get(b.room | 0); if (!r) throw Object.assign(new Error('That room is gone.'), { http: 404 });
    if (e.room === r.id) return snapshot(e, b.since);
    if (r.members.includes(e.id)) { leaveAdv(e); e.room = r.id; return snapshot(e, b.since); }   // already seated here (his presence lost the link): re-attach, never a 2nd seat
    if (r.state !== 'room') throw Object.assign(new Error('That room is already fighting.'), { http: 409 });
    if (r.members.length >= r.slots) throw Object.assign(new Error('That room is full.'), { http: 409 });
    if (r.mode === 'league') { const hh = W[e.sv].pres.get(r.hostId); if (!e.lg || !hh || !hh.lg || hh.lg.id !== e.lg.id) throw Object.assign(new Error('League Fight: only members of the same league can join.'), { http: 403 }); }
    leaveRoom(e); leaveAdv(e); dropGhosts(e); r.members.push(e.id); e.room = r.id; e.invites = e.invites.filter(i => i.room !== r.id); return snapshot(e, b.since);
  }),
  'POST /api/arena/leave': arenaRoute(async (e, b) => { leaveRoom(e); return snapshot(e, b.since); }),
  'POST /api/arena/config': arenaRoute(async (e, b) => {
    const r = needRoom(e, true); if (r.state !== 'room') throw Object.assign(new Error('Busy.'), { http: 409 });
    if (b.slots != null) r.slots = clampI(b.slots, r.members.length, 4);
    if (b.mode === 'league') {
      const w = W[e.sv]; if (!e.lg || r.members.some(id => { const x = w.pres.get(id); return !x || !x.lg || x.lg.id !== e.lg.id; })) throw Object.assign(new Error('Everyone in the room must be from your league.'), { http: 400 });
      r.mode = 'league';
    }
    if (b.mode === 'free') r.mode = 'free'; return snapshot(e, b.since);
  }),
  'POST /api/arena/ready': arenaRoute(async (e, b) => {
    const r = needRoom(e); if (r.state !== 'room' || r.hostId === e.id) return snapshot(e, b.since);
    b.ready ? r.ready.add(e.id) : r.ready.delete(e.id); return snapshot(e, b.since);
  }),
  'POST /api/arena/start': arenaRoute(async (e, b) => {
    const r = needRoom(e, true), w = W[e.sv]; if (r.state !== 'room') return snapshot(e, b.since);
    if (r.members.some(id => id !== r.hostId && !r.ready.has(id))) throw Object.assign(new Error('Everyone must press Ready first.'), { http: 409 });
    r.state = 'searching'; r.since = Date.now(); tryMatch(w, r); return snapshot(e, b.since);
  }),
  'POST /api/arena/cancel': arenaRoute(async (e, b) => { const r = needRoom(e, true); if (r.state === 'searching') { r.state = 'room'; r.ready.clear(); } return snapshot(e, b.since); }),
  'POST /api/arena/back': arenaRoute(async (e, b) => {
    const r = e.room != null && W[e.sv].rooms.get(e.room); if (!r) return snapshot(e, b.since);   // (he came back to a fight without a room: nothing to leave)
    if (r.state === 'vs') { r.back.add(e.id); if (r.back.size >= r.members.length) { r.state = 'room'; r.match = null; r.ready.clear(); } } return snapshot(e, b.since);
  }),
  /* ---- adventure rooms ---- */
  /* ARENA FIGHT relay (rebuilt to match arena_fight.js). Both phones play the same battle (lockstep); the server only
     - holds the loading barrier: every player sends his robot + gear (body.ready), then everybody gets "go" + all loadouts at once,
     - carries the events of the player whose turn it is to the others (body.out -> events, with "thr" = how far his input is complete),
     - decides "over" from the first result (body.done) and reports players that went silent ("gone"). It never looks at the battle itself. */
  'POST /api/arena/fight': arenaRoute(async (e, b) => {
    const rm = e.room != null && W[e.sv].rooms.get(e.room), m = (rm && rm.match && rm.match.id === (b.match | 0)) ? rm.match : W[e.sv].fights.get(b.match | 0);   // (a player that came back after closing the game may have no room any more: the fight is found by its id)
    if (!m) throw Object.assign(new Error('That fight is over.'), { http: 404 });
    const now = Date.now(), ids = m.teams.flat().map(x => x.id), teamOf = {}; m.teams.forEach((t, i) => t.forEach(x => { teamOf[x.id] = i; }));
    if (teamOf[e.id] == null) throw Object.assign(new Error('You are not in this match.'), { http: 403 });
    const F = m.fight || (m.fight = { loads: {}, log: [], thr: {}, seen: {}, sk: {}, out: {}, tcs: {}, go: false, over: null, at: now });
    if (F.out[e.id]) return { kicked: true, over: F.over || undefined, events: [], thr: {}, gone: [], lost: [] };   // he left (or was silent too long): there is no way back
    F.seen[e.id] = now; if (typeof b.tc === 'number') F.tcs[e.id] = b.tc | 0; for (const x of W[e.sv].rooms.values()) if (x.match === m && x.state === 'vs') x.since = now;   // a fight in progress must not be reset by the VS timer
    if (b.ready && !F.loads[e.id] && JSON.stringify(b.ready).length < 24e3) F.loads[e.id] = { robot: b.ready.robot | 0, lv: b.ready.lv | 0, bonus: b.ready.bonus && typeof b.ready.bonus === 'object' ? b.ready.bonus : {}, name: e.name };   // (a player who comes back keeps the loadout he started with: every phone must build the same battle)
    if (!F.go && ids.every(id => F.loads[id])) F.go = true;
    if (!F.go && !F.over && now - F.at > 60e3) F.over = { winner: -1, reason: 'timeout' };
    /* SKIPPED TURNS (one decision for everybody): when the player whose turn it is goes silent, the phones that wait for him report it (b.stall). The server writes ONE 'sk' event into the log:
       "his turn is skipped, his input ends at frame f". Every phone (and a phone that rebuilds the fight from the log later) then plays that turn the same way. His late events of that turn are thrown away. */
    if (F.go && !F.over && b.stall && typeof b.stall === 'object' && typeof b.stall.of === 'string' && b.stall.of !== e.id && ids.includes(b.stall.of)) {
      const O = b.stall.of, tc = b.stall.tc | 0, sc = socks.get(O), lastO = Math.max(F.seen[O] || F.at, sc ? sc.last : 0);
      if (tc > 0 && !F.sk[tc] && (now - lastO > 3e3 || (b.stall.ms | 0) > 9e3)) { F.sk[tc] = { of: O, f: F.thr[O] | 0 }; F.log.push({ k: 'sk', tc, of: O, f: F.thr[O] | 0, from: 'srv' }); }
    }
    if (F.go && Array.isArray(b.out)) for (const ev of b.out.slice(0, 40)) {
      if (!ev || typeof ev !== 'object' || JSON.stringify(ev).length > 700) continue;
      if (ev.t != null && F.sk[ev.t | 0] && F.sk[ev.t | 0].of === e.id) continue;   // this turn of his was skipped already: his late events do not count
      F.log.push(Object.assign({}, ev, { from: e.id }));
    }
    if (F.go && typeof b.thr === 'number' && b.thr > (F.thr[e.id] || 0)) F.thr[e.id] = b.thr;
    if (b.done && !F.over) {
      if (b.done.forfeit) markOut(m, e.id);   // he left: out of the fight, his side plays on if somebody is still there
      else if (typeof b.done.w === 'number' && F.go) F.over = { winner: b.done.w | 0, reason: 'end' };
    }
    if (F.over && !F.overAt) F.overAt = now;
    if (F.over && !F.paid) { F.paid = true; payFight(m, F, m.mode || (rm && rm.mode), e.sv, now).catch(err => console.error('contribution: ' + err.message)); }
    const gone = F.go ? ids.filter(id => id !== e.id && now - (F.seen[id] || F.at) > 3e3) : [], lost = ids.filter(id => id !== e.id && F.out[id]);   // gone (3 s of silence; phones post every 0.1 s): his turns are skipped. lost (45 s): he really left, a 1 vs 1 is won (he can still come back before that)
    const all = !!b.all, cap = all ? 600 : 200;   // all = a phone that REBUILDS the fight from the start (it also needs its own old events)
    const since = Math.max(0, Math.min(b.since | 0, F.log.length)), events = F.log.slice(since, since + cap).filter(ev => all || ev.from !== e.id), thr = {};
    for (const id of ids) if (id !== e.id && F.thr[id]) thr[id] = F.thr[id];
    const out = { go: F.go, loads: F.go ? F.loads : undefined, events, upto: Math.min(F.log.length, since + cap), tail: F.log.length, thr, gone, lost, over: F.over || undefined };
    if (all) { let myN = 0; for (let i = F.log.length - 1; i >= 0; i--) if (F.log[i].from === e.id && F.log[i].n != null) { myN = F.log[i].n | 0; break; } out.myN = myN; out.myThr = F.thr[e.id] | 0; }
    return out;
  }),
  /* LOOT BOARD (shared flip cards, Adventure + Arena): ONE board for the whole party / both fighters. The server only keeps a seed (every phone builds the same cards from it),
     who flipped which card, and when the board is finished. A card can only be flipped once, each player has 'per' flips (1, boss stage 2). Everybody sees every flip live.
     body: { op: 'open' | 'poll' | 'pick', bid, n (9 or 30), per (1 or 2), i (card) } */
  'POST /api/adv/board': arenaRoute(async (e, b) => Object.assign(snapshot(e, b.since), boardOp(e, b, 'adv'))),   // + the normal room snapshot: the phone's live poll applies every answer, a bare board answer looked like "you were dropped"
  'POST /api/arena/board': arenaRoute(async (e, b) => Object.assign(snapshot(e, b.since), boardOp(e, b, 'arena'))),
  'POST /api/adv/poll': arenaRoute(async (e, b) => snapshot(e, b.since)),
  'POST /api/adv/create': arenaRoute(async (e, b) => {
    const w = W[e.sv]; leaveRoom(e); leaveAdv(e); dropGhosts(e);
    const r = { id: ++roomSeq, map: MAP_ID_OK.test(String(b.map || '')) ? String(b.map) : null, diff: clampI(b.diff, 0, 2), hostId: e.id, members: [e.id], ready: new Set(), state: 'room', since: Date.now(), sv: e.sv };
    w.adv.set(r.id, r); e.adv = r.id; return snapshot(e, b.since);
  }),
  'POST /api/adv/join': arenaRoute(async (e, b) => {
    const w = W[e.sv], r = w.adv.get(b.room | 0); if (!r) throw Object.assign(new Error('That room is gone.'), { http: 404 });
    if (e.adv === r.id) return snapshot(e, b.since);
    if (r.members.includes(e.id)) { leaveRoom(e); e.adv = r.id; return snapshot(e, b.since); }   // already seated here (his presence lost the link): re-attach, never a 2nd seat
    if (r.state !== 'room') throw Object.assign(new Error('That adventure already started.'), { http: 409 });
    if (r.members.length >= ADV_SLOTS) throw Object.assign(new Error('That room is full.'), { http: 409 });
    leaveRoom(e); leaveAdv(e); dropGhosts(e); r.members.push(e.id); e.adv = r.id; e.advInvites = e.advInvites.filter(i => i.room !== r.id); return snapshot(e, b.since);
  }),
  'POST /api/adv/leave': arenaRoute(async (e, b) => { leaveAdv(e); return snapshot(e, b.since); }),
  'POST /api/adv/config': arenaRoute(async (e, b) => {
    const r = needAdv(e, true); if (r.state !== 'room') throw Object.assign(new Error('Busy.'), { http: 409 });
    if (r.next) throw Object.assign(new Error('The adventure goes on: the map cannot be changed now.'), { http: 409 });
    if (b.map !== undefined) { if (b.map !== null && !MAP_ID_OK.test(String(b.map))) throw Object.assign(new Error('Bad map.'), { http: 400 }); r.map = b.map === null ? null : String(b.map); }
    if (b.diff != null) r.diff = clampI(b.diff, 0, 2);
    r.ready.clear(); return snapshot(e, b.since);   // a changed map / difficulty: everybody has to press Ready again
  }),
  'POST /api/adv/ready': arenaRoute(async (e, b) => {
    const r = needAdv(e); if (r.state !== 'room' || r.hostId === e.id) return snapshot(e, b.since);
    b.ready ? r.ready.add(e.id) : r.ready.delete(e.id); return snapshot(e, b.since);
  }),
  'POST /api/adv/start': arenaRoute(async (e, b) => {
    const r = needAdv(e, true); if (r.state !== 'room') return snapshot(e, b.since);
    if (!r.map) throw Object.assign(new Error('Select an adventure map first.'), { http: 409 });
    if (r.members.some(id => id !== r.hostId && !r.ready.has(id))) throw Object.assign(new Error('Everyone must press Ready first.'), { http: 409 });
    r.state = 'starting'; r.since = Date.now(); if (!r.next) r.total = clampI(b.total, 1, 30); r.run = null; return snapshot(e, b.since);
  }),
  /* a phone says how it is doing in the current stage of the run: 'fight' (playing / retrying), 'won' (cleared + loot taken) or 'dead' (squad wiped out).
     It is sent every ~1.5 s, so it is also the heartbeat. A stale stage number or a late 'fight' after 'won' is ignored. */
  'POST /api/adv/report': arenaRoute(async (e, b) => {
    const r = e.adv != null && W[e.sv].adv.get(e.adv);
    if (r && r.state === 'running' && r.run && (b.stage | 0) === r.run.stage && r.members.includes(e.id)) {
      const st = b.st === 'won' || b.st === 'dead' || b.st === 'fight' ? b.st : null;
      if (typeof b.lp === 'number' && r.run.lp) r.run.lp.set(e.id, clampI(b.lp, 0, 100));   // loading progress of this phone (0..100), shown to everybody on the loading screen
      if (st && r.run.st.get(e.id) !== 'won') { r.run.st.set(e.id, st); advanceRun(r); }
    }
    return snapshot(e, b.since);
  }),
  'POST /api/adv/back': arenaRoute(async (e, b) => { const r = needAdv(e); if (r.state === 'starting') { r.state = 'room'; r.ready.clear(); } return snapshot(e, b.since); }),
  'POST /api/adv/invite': arenaRoute(async (e, b) => {
    const w = W[e.sv], r = needAdv(e), t = w.pres.get(String(b.to));
    if (!t || t.id === e.id) throw Object.assign(new Error('That player is not online.'), { http: 404 });
    if (r.state !== 'room' || r.members.length >= ADV_SLOTS) throw Object.assign(new Error('Your room is full.'), { http: 409 });
    t.advInvites = t.advInvites.filter(i => i.from.id !== e.id); t.advInvites.push({ from: { id: e.id, name: e.name }, room: r.id, at: Date.now() }); return { ok: true };
  }),
  /* ---- private messages (PM) + friends. Friends are stored per server (Supabase table `friends`, see supabase_friends.sql) ---- */
  'POST /api/arena/pm': arenaRoute(async (e, b) => {
    const w = W[e.sv], t = w.pres.get(String(b.to)), text = String(b.text || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!t || t.id === e.id) throw Object.assign(new Error('That player is not online.'), { http: 404 });
    if (!text) return { ok: true }; if (Date.now() - e.lastChat < 700) throw Object.assign(new Error('Slow down.'), { http: 429 });
    e.lastChat = Date.now(); const m = { id: ++pmSeq, from: { id: e.id, name: e.name }, to: { id: t.id, name: t.name }, text };
    for (const x of [e, t]) { x.pms.push(m); if (x.pms.length > 60) x.pms.shift(); }
    return { ok: true };
  }),
  /* ---- HALL OF FAME: top 100 players by power (saved characters, so offline players are listed too), top leagues (by league level), a player's profile ---- */
  'POST /api/hall/players': arenaRoute(async (e) => {
    const w = W[e.sv]; let rows = []; try { rows = await store.topChars(e.sv, 100); } catch (err) { console.error('hall: ' + err.message); }
    const m = new Map(); for (const c of rows) m.set(c.account_id, { id: c.account_id, name: c.name, robot: c.robot, power: c.power || 0, lv: c.lv || 1 });
    for (const o of w.pres.values()) { const x = m.get(o.id); if (x) { x.power = o.power || 0; x.lv = o.lv; } }   // players online right now: live numbers
    const list = [...m.values()].sort((a, b) => b.power - a.power || a.name.localeCompare(b.name)).slice(0, 100); list.forEach((x, i) => { x.rank = i + 1; });
    return { players: list };
  }),
  'POST /api/hall/leagues': arenaRoute(async (e) => {
    let ls = [], ms = [], pw = []; try { ls = await store.leaguesOf(e.sv); ms = await store.allLMembers(e.sv); pw = await store.allPowers(e.sv); } catch (err) { console.error('hall leagues: ' + err.message); }
    const pm = new Map(pw.map(c => [c.account_id, c.power || 0])); for (const o of W[e.sv].pres.values()) pm.set(o.id, o.power || 0);
    const agg = new Map(ls.map(l => [l.id, { name: l.name, level: lvOf(l), members: 0, power: 0 }]));
    for (const m of ms) { const a = agg.get(m.league_id); if (a) { a.members++; a.power += pm.get(m.account_id) || 0; } }
    const list = [...agg.values()].sort((a, b) => b.level - a.level || b.power - a.power || a.name.localeCompare(b.name)).slice(0, 100); list.forEach((x, i) => { x.rank = i + 1; });   // highest LEAGUE LEVEL first; power only decides between equal levels
    return { leagues: list };
  }),   // [{ name, level, power (sum of all members), members, rank }], max 100
  'POST /api/hall/profile': arenaRoute(async (e, b) => {
    const id = String(b.id); if (!/^[0-9a-f-]{36}$/i.test(id)) throw Object.assign(new Error('Player not found.'), { http: 404 });
    const c = await store.charAt(id, e.sv); if (!c) throw Object.assign(new Error('Player not found.'), { http: 404 });
    const o = W[e.sv].pres.get(id); let pending = !!(o && o.fReq.some(i => i.from.id === e.id));
    if (!pending && id !== e.id) { try { pending = (await store.reqsFor(id, e.sv)).includes(e.id); } catch (err) { } }
    return { player: { id, name: c.name, robot: c.robot, lv: o ? o.lv : (c.lv || 1), power: o ? o.power : (c.power || 0), eq: o ? o.eq : cleanEq(c.eq), online: !!o, friend: e.fr.has(id), me: id === e.id, pending } };
  }),
  'POST /api/friends/list': arenaRoute(async (e) => {
    const w = W[e.sv], out = [];
    for (const id of e.fr) {
      const on = w.pres.get(id);
      if (on) { out.push({ id, name: on.name, robot: on.robot, lv: on.lv, online: true }); continue; }
      const c = await store.charAt(id, e.sv); if (c) out.push({ id, name: c.name, robot: c.robot, lv: 0, online: false });
    }
    out.sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name));
    return { friends: out };
  }),
  'POST /api/friends/request': arenaRoute(async (e, b) => {   // to any player of this server, online or not (a request for an offline player waits for him)
    const id = String(b.to), UUID = /^[0-9a-f-]{36}$/i; if (!UUID.test(id) || id === e.id) throw Object.assign(new Error('Player not found.'), { http: 404 });
    const c = await store.charAt(id, e.sv); if (!c) throw Object.assign(new Error('Player not found.'), { http: 404 });
    const t = W[e.sv].pres.get(id);
    if (e.fr.has(id)) throw Object.assign(new Error(c.name + ' is already your friend.'), { http: 409 });
    if (e.fr.size >= MAX_FRIENDS) throw Object.assign(new Error('Your friend list is full.'), { http: 409 });
    if (t && t.fr.size >= MAX_FRIENDS) throw Object.assign(new Error(c.name + "'s friend list is full."), { http: 409 });
    const back = e.fReq.find(i => i.from.id === id);   // he already asked me: asking him back = accept
    if (back) { await makeFriends(e, id, c.name); return { ok: true, friends: true }; }
    try { await store.addReq(e.id, id, e.sv); } catch (err) { console.error('friend request not saved (run supabase_hall.sql): ' + err.message); }
    if (t) { t.fReq = t.fReq.filter(i => i.from.id !== e.id); t.fReq.push({ from: { id: e.id, name: e.name }, at: Date.now() }); }
    return { ok: true, offline: !t };
  }),
  'POST /api/friends/accept': arenaRoute(async (e, b) => {
    const i = e.fReq.find(x => x.from.id === String(b.from));
    if (!i) throw Object.assign(new Error('That request is gone.'), { http: 404 });
    if (e.fr.size >= MAX_FRIENDS) throw Object.assign(new Error('Your friend list is full.'), { http: 409 });
    await makeFriends(e, i.from.id, i.from.name); return { ok: true };
  }),
  'POST /api/friends/decline': arenaRoute(async (e, b) => { const id = String(b.from); e.fReq = e.fReq.filter(x => x.from.id !== id); try { await store.delReq(id, e.id, e.sv); } catch (err) { } return { ok: true }; }),
  'POST /api/friends/remove': arenaRoute(async (e, b) => {
    const id = String(b.id); if (!e.fr.has(id)) return { ok: true };
    await store.removeFriend(e.id, id, e.sv); e.fr.delete(id); const t = W[e.sv].pres.get(id); if (t) t.fr.delete(e.id); return { ok: true };
  }),
  'POST /api/arena/invite': arenaRoute(async (e, b) => {
    const w = W[e.sv], r = needRoom(e), t = w.pres.get(String(b.to));
    if (!t || t.id === e.id) throw Object.assign(new Error('That player is not online.'), { http: 404 });
    if (r.state !== 'room' || r.members.length >= r.slots) throw Object.assign(new Error('Your room is full.'), { http: 409 });
    t.invites = t.invites.filter(i => i.from.id !== e.id); t.invites.push({ from: { id: e.id, name: e.name }, room: r.id, at: Date.now() }); return { ok: true };
  }),
});

/* ---------------- LEAGUES ----------------
   A league belongs to one server. Max 30 members. The owner accepts / declines applications, edits the message board and can kick.
   Contribution: a member earns it by WINNING a Free Fight (+5) or a League Fight (+10). It is a balance he spends in the League Shop (necklaces). Tables: supabase_league.sql */
const LG_MAX = 30, LG_NAME_OK = /^[\p{L}\p{N} _-]{3,16}$/u, LG_SHOP = {   // League Shop: item -> [contribution price, League Level needed]. Necklaces, the Guardian Scroll (Level 1) and Wings (Level 2-5). Keep the same numbers in online_game.js (LG_SHOP).
  neck_1: [300, 1], neck_2: [500, 2], neck_3: [900, 3], neck_4: [1400, 4], neck_5: [2000, 5],
  mat_sup1: [1000, 1],
  wings_common: [250, 2], wings_rare: [500, 3], wings_epic: [750, 4], wings_legend: [1000, 5] };
const CONTRIB_FREE = 5, CONTRIB_LEAGUE = 10, CONTRIB_DAILY_WINS = 40;
// LEAGUE LEVEL 0..5: members donate coins (1 coin = LG_COIN donation). LG_NEED[n] = donation needed to go from level n to n+1 (it starts again at 0 after every level up).
// The league level unlocks the same level of the LEAGUE BONUS (+10% per level in the Forge, bought one by one with contribution) and of the League Shop necklaces.
const LG_LV_MAX = 5, LG_COIN = 10, LG_NEED = [2000, 4000, 6000, 8000, 10000], LG_BONUS_COST = [500, 1000, 1500, 2000, 2500];
const lvOf = L => Math.max(0, Math.min(LG_LV_MAX, (L && L.level) | 0));
const lgLocks = new Map();   // one money action at a time per league, so two members tapping together cannot overwrite each other
const lgLock = (id, fn) => { const run = (lgLocks.get(id) || Promise.resolve()).then(fn, fn); const tail = run.then(() => { }, () => { }); lgLocks.set(id, tail); tail.then(() => { if (lgLocks.get(id) === tail) lgLocks.delete(id); }); return run; };
const needSql = () => Object.assign(new Error('League levels are not set up on the server yet (run supabase_league.sql again).'), { http: 503 });
const LCHAT = new Map(), wonToday = new Map();
const lchatOf = id => { let c = LCHAT.get(id); if (!c) LCHAT.set(id, c = { seq: 0, log: [] }); return c; };
const noLeague = () => Object.assign(new Error('You are not in a league.'), { http: 409 });
const cleanTxt = (t, n) => String(t || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
async function payFight(m, F, mode, sv, now) {   // the winners of a fight that really took place get contribution (only players that are in a league)
  if (!F.over || F.over.winner == null || F.over.winner < 0 || (F.over.reason !== 'end' && F.over.reason !== 'forfeit') || now - F.at < 15e3) return;
  const team = m.teams[F.over.winner]; if (!team) return; const day = Math.floor(now / 864e5), n = mode === 'league' ? CONTRIB_LEAGUE : CONTRIB_FREE;
  for (const x of team) {
    if (F.out && F.out[x.id]) continue;   // he left the fight: no reward
    const w = wonToday.get(x.id); if (w && w.day === day && w.n >= CONTRIB_DAILY_WINS) continue;   // anti farming
    const first = await store.lmemberOf(x.id, sv); if (!first) continue;
    const got = await lgLock(first.league_id, async () => { const mb = await store.lmemberOf(x.id, sv); if (!mb) return false; await store.setLMember(x.id, sv, { contrib: (mb.contrib | 0) + n }); return true; });
    if (!got) continue; wonToday.set(x.id, { day, n: (w && w.day === day ? w.n : 0) + 1 });
    const o = W[sv].pres.get(x.id); if (o) o.notes.push('League contribution +' + n);
  }
}
const leaveRoomLeague = e => { const r = e.room != null && W[e.sv].rooms.get(e.room); if (r && r.mode === 'league') { r.mode = 'free'; if (r.state === 'searching') r.state = 'room'; } };
async function myLeague(e) {
  const L = await store.leagueById(e.lg.id); if (!L) { e.lg = null; throw noLeague(); }
  const ms = await store.lmembers(L.id), ch = await store.charsByIds(e.sv, ms.map(m => m.account_id)), cm = new Map(ch.map(c => [c.account_id, c]));
  const members = ms.map(m => { const c = cm.get(m.account_id) || {}, o = W[e.sv].pres.get(m.account_id); return { id: m.account_id, name: c.name || '?', robot: c.robot | 0, lv: o ? o.lv : (c.lv || 1), power: o ? o.power : (c.power || 0), online: !!o, contrib: m.contrib | 0, owner: m.account_id === L.owner_id }; })
    .sort((a, b) => (b.owner - a.owner) || (b.power - a.power));
  const me = ms.find(m => m.account_id === e.id), isOwner = L.owner_id === e.id, out = { id: L.id, name: L.name, notice: L.notice || '', owner: isOwner, max: LG_MAX, power: members.reduce((t, x) => t + x.power, 0), contrib: me ? me.contrib | 0 : 0, members, level: lvOf(L), donated: L.donated | 0, need: LG_NEED[lvOf(L)] || 0, bonus: me ? me.bonus | 0 : 0 };
  e.lg = { id: L.id, name: L.name, bonus: out.bonus };
  if (isOwner) { const ids = await store.lreqsOf(L.id), ac = await store.charsByIds(e.sv, ids.slice(0, 40)); out.applicants = ac.map(c => ({ id: c.account_id, name: c.name, robot: c.robot | 0, lv: c.lv || 1, power: c.power || 0 })); }
  return out;
}
const ownerOf = async e => { if (!e.lg) throw noLeague(); const L = await store.leagueById(e.lg.id); if (!L) { e.lg = null; throw noLeague(); } if (L.owner_id !== e.id) throw Object.assign(new Error('Only the league owner can do that.'), { http: 403 }); return L; };
Object.assign(routes, {
  'POST /api/league/info': arenaRoute(async (e) => {
    await loadLg(e); if (e.lg) return { mine: await myLeague(e) };
    const ls = await store.leaguesOf(e.sv), ms = await store.allLMembers(e.sv), pw = await store.allPowers(e.sv), applied = await store.lreqsFor(e.id, e.sv);
    const pm = new Map(pw.map(c => [c.account_id, c.power || 0])), agg = new Map(ls.map(l => [l.id, { id: l.id, name: l.name, level: lvOf(l), notice: l.notice || '', members: 0, power: 0, applied: applied.includes(l.id) }]));
    for (const m of ms) { const a = agg.get(m.league_id); if (a) { a.members++; a.power += pm.get(m.account_id) || 0; } }
    const list = [...agg.values()].sort((a, b) => b.power - a.power || a.name.localeCompare(b.name)).slice(0, 100); list.forEach(x => { x.full = x.members >= LG_MAX; });
    return { leagues: list };
  }),
  'POST /api/league/create': arenaRoute(async (e, b) => {
    await loadLg(e); if (e.lg) throw Object.assign(new Error('You are already in a league.'), { http: 409 });
    const name = String(b.name || '').replace(/\s+/g, ' ').trim(); if (!LG_NAME_OK.test(name)) throw Object.assign(new Error('League name must be 3 to 16 letters or numbers.'), { http: 400 });
    let L; try { L = await store.createLeague({ server: e.sv, name, owner_id: e.id }); } catch (err) { if (err.code === 'NAME_TAKEN') throw Object.assign(new Error('This name is already in use.'), { http: 409 }); throw err; }
    await store.addLMember({ account_id: e.id, server: e.sv, league_id: L.id }); try { await store.delLReq(e.id, e.sv, null); } catch (err) { }
    e.lg = { id: L.id, name: L.name, bonus: 0 }; return { ok: true };
  }),
  'POST /api/league/apply': arenaRoute(async (e, b) => {
    await loadLg(e); if (e.lg) throw Object.assign(new Error('You are already in a league.'), { http: 409 });
    const L = await store.leagueById(String(b.id)); if (!L || L.server !== e.sv) throw Object.assign(new Error('That league is gone.'), { http: 404 });
    if ((await store.lmembers(L.id)).length >= LG_MAX) throw Object.assign(new Error('That league is full.'), { http: 409 });
    if ((await store.lreqsFor(e.id, e.sv)).length >= 5) throw Object.assign(new Error('You can only apply to 5 leagues at once.'), { http: 409 });
    await store.addLReq(e.id, e.sv, L.id); const o = W[e.sv].pres.get(L.owner_id); if (o) o.notes.push(e.name + ' applied to your league.'); return { ok: true };
  }),
  'POST /api/league/unapply': arenaRoute(async (e, b) => { await store.delLReq(e.id, e.sv, String(b.id)); return { ok: true }; }),
  'POST /api/league/accept': arenaRoute(async (e, b) => {
    const L = await ownerOf(e), id = String(b.id); if (!(await store.lreqsOf(L.id)).includes(id)) throw Object.assign(new Error('That application is gone.'), { http: 404 });
    if (await store.lmemberOf(id, e.sv)) { await store.delLReq(id, e.sv, null); throw Object.assign(new Error('That player already joined a league.'), { http: 409 }); }
    if ((await store.lmembers(L.id)).length >= LG_MAX) throw Object.assign(new Error('Your league is full.'), { http: 409 });
    await store.addLMember({ account_id: id, server: e.sv, league_id: L.id }); await store.delLReq(id, e.sv, null);
    const o = W[e.sv].pres.get(id); if (o) { o.lg = { id: L.id, name: L.name, bonus: 0 }; o.notes.push('You joined the league ' + L.name + '!'); } return { ok: true };
  }),
  'POST /api/league/decline': arenaRoute(async (e, b) => { const L = await ownerOf(e); await store.delLReq(String(b.id), e.sv, L.id); return { ok: true }; }),
  'POST /api/league/notice': arenaRoute(async (e, b) => { const L = await ownerOf(e); await store.setLeague(L.id, { notice: String(b.text || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 600) }); return { ok: true }; }),
  'POST /api/league/kick': arenaRoute(async (e, b) => {
    const L = await ownerOf(e), id = String(b.id); if (id === e.id) throw Object.assign(new Error('Use Quit League.'), { http: 400 });
    const mb = await store.lmemberOf(id, e.sv); if (!mb || mb.league_id !== L.id) throw Object.assign(new Error('Not in your league.'), { http: 404 });
    await store.delLMember(id, e.sv); const o = W[e.sv].pres.get(id); if (o) { leaveRoomLeague(o); o.lg = null; o.notes.push('You were removed from the league ' + L.name + '.'); } return { ok: true };
  }),
  'POST /api/league/leave': arenaRoute(async (e) => {
    if (!e.lg) throw noLeague(); const L = await store.leagueById(e.lg.id);
    if (L) {
      const ms = await store.lmembers(L.id), rest = ms.filter(m => m.account_id !== e.id);
      if (!rest.length) await store.delLeague(L.id); else { await store.delLMember(e.id, e.sv); if (L.owner_id === e.id) await store.setLeague(L.id, { owner_id: rest[0].account_id }); }   // the owner leaves: the member who joined first becomes the owner
    } else await store.delLMember(e.id, e.sv);
    leaveRoomLeague(e); e.lg = null; return { ok: true };
  }),
  'POST /api/league/chat': arenaRoute(async (e, b) => {
    if (!e.lg) throw noLeague(); const t = cleanTxt(b.text, 120); if (!t) return { ok: true };
    if (Date.now() - e.lastChat < 700) throw Object.assign(new Error('Slow down.'), { http: 429 });
    e.lastChat = Date.now(); const c = lchatOf(e.lg.id); c.log.push({ seq: ++c.seq, who: e.name, text: t }); if (c.log.length > 60) c.log.shift(); return { ok: true };
  }),
  'POST /api/league/buy': arenaRoute(async (e, b) => {   // League Shop: an item costs contribution AND the league must be at the item's level (see LG_SHOP). The phone puts the item in the bag when this answers ok.
    if (!e.lg) throw noLeague(); const id = String(b.item), row = Object.prototype.hasOwnProperty.call(LG_SHOP, id) ? LG_SHOP[id] : null; if (!row) throw Object.assign(new Error('Unknown item.'), { http: 400 }); const cost = row[0];
    return lgLock(e.lg.id, async () => {
      const mb = await store.lmemberOf(e.id, e.sv); if (!mb) throw noLeague(); const have = mb.contrib | 0, req = row[1];
      if (lvOf(await store.leagueById(mb.league_id)) < req) throw Object.assign(new Error('Your league must be Level ' + req + ' for this item.'), { http: 409 });
      if (have < cost) throw Object.assign(new Error('You need ' + (cost - have) + ' more contribution.'), { http: 409 });
      await store.setLMember(e.id, e.sv, { contrib: have - cost }); return { ok: true, item: id, contrib: have - cost };
    });
  }),
  'POST /api/league/bonus': arenaRoute(async (e, b) => {   // activate the next League Bonus level with contribution (lost when you leave the league: the member row is deleted)
    if (!e.lg) throw noLeague(); const lv = b.level | 0, cost = LG_BONUS_COST[lv - 1]; if (!cost) throw Object.assign(new Error('Unknown bonus level.'), { http: 400 });
    return lgLock(e.lg.id, async () => {
      const mb = await store.lmemberOf(e.id, e.sv); if (!mb) throw noLeague(); const have = mb.contrib | 0, mine = mb.bonus | 0;
      if (mine >= lv) throw Object.assign(new Error('You already have this bonus.'), { http: 409 });
      if (lv !== mine + 1) throw Object.assign(new Error('Activate Level ' + (mine + 1) + ' first.'), { http: 409 });
      if (lvOf(await store.leagueById(mb.league_id)) < lv) throw Object.assign(new Error('Your league must be Level ' + lv + ' for this bonus.'), { http: 409 });
      if (have < cost) throw Object.assign(new Error('You need ' + (cost - have) + ' more contribution.'), { http: 409 });
      try { await store.setLMember(e.id, e.sv, { contrib: have - cost, bonus: lv }); } catch (err) { console.error('league bonus: ' + err.message); throw needSql(); }
      e.lg.bonus = lv; return { ok: true, bonus: lv, contrib: have - cost };
    });
  }),
  'POST /api/league/donate': arenaRoute(async (e, b) => {   // coins -> league donation. Extra donation carries over to the next level(s). Only what goes past the MAX level is not taken; the answer says how many were taken, the phone keeps the rest.
    if (!e.lg) throw noLeague(); const coins = Math.floor(Number(b.coins)); if (!(coins >= 1 && coins <= 1e6)) throw Object.assign(new Error('Type how many coins to donate.'), { http: 400 });
    return lgLock(e.lg.id, async () => {
      const mb = await store.lmemberOf(e.id, e.sv); if (!mb) throw noLeague(); const L = await store.leagueById(mb.league_id); if (!L) throw noLeague();
      let level = lvOf(L), donated = L.donated | 0; if (level >= LG_LV_MAX) throw Object.assign(new Error('Your league is already at the max level.'), { http: 409 });
      const toMax = LG_NEED.slice(level).reduce((a, n) => a + n, 0) - donated;   // donation still missing until the max level
      const take = Math.min(coins, Math.ceil(toMax / LG_COIN)), was = level; donated += take * LG_COIN;
      while (level < LG_LV_MAX && donated >= LG_NEED[level]) { donated -= LG_NEED[level]; level++; }   // the excess goes on to the next level
      if (level >= LG_LV_MAX) donated = 0;
      const up = level > was;
      try { await store.setLeague(L.id, { level, donated }); } catch (err) { console.error('league donate: ' + err.message); throw needSql(); }
      if (up) for (const m of await store.lmembers(L.id)) { const o = W[e.sv].pres.get(m.account_id); if (o) o.notes.push('Your league reached Level ' + level + '!'); }
      return { ok: true, coins: take, level, donated, need: LG_NEED[level] || 0, up };
    });
  }),
});

/* ---------------- AUCTION HOUSE + MAIL (the envelope icon) ----------------
   Every player of a server can post any item for chips; everybody on that server sees it and can buy it. Nothing goes straight into a bag:
   a bought item goes to the buyer's envelope, the chips of a sale go to the seller's envelope, a cancelled listing comes back to the seller's envelope.
   The envelope is the `mail` table: the player taps Claim and only then does the phone put the item / chips into the bag (the row is deleted on the server first, so it can never be claimed twice).
   cur = 'chips' or 'coins'. A coin sale is sent to the seller as a mail of kind 'chips' with item '__coins' (the amount is in the chips field), so the database needs no change. Tables: supabase_auction.sql */
const QUEST_DONE = new Set(), QUEST_DAY_OFFSET_H = 8, QUEST_MAX_CHIPS = 20000, QUEST_MAX_QTY = 20, qDay = () => new Date(Date.now() + QUEST_DAY_OFFSET_H * 36e5).toISOString().slice(0, 10);   // quests (see /api/quest/claim)
/* QUEST_DEF: every real quest of quests_server.js:  id: [daily 0/1, max chips, [reward items 'itemId:qty' (fixed) or '*:qty' (the player's pick, any item id)]].
   The server refuses a quest id that is not listed, and never gives more chips / items / quantity than listed.
   !! When you ADD or CHANGE a quest in quests_server.js, add or change its line here too (or that quest cannot be claimed). */
const QUEST_DEF = {"lv2":[0,300,["*:1","*:1"]],"lv5":[0,600,["*:1","*:1"]],"lv10":[0,1200,["*:1","*:1"]],"lv20":[0,2500,["*:1","*:1"]],"lv30":[0,4500,["*:1","*:1"]],"lv40":[0,7000,["*:1","*:1"]],"lv50":[0,12000,["*:1","*:1"]],"ar_first":[0,150,[]],"ar_f2":[1,150,[]],"ar_f5":[1,300,[]],"ar_f8":[1,500,[]],"ar_f10":[1,800,[]],"ar_w1":[1,250,[]],"ar_w3":[1,500,[]],"ar_w5":[1,900,[]],"ad_first":[0,0,["*:1"]],"ad_boss1":[0,200,["mat_stone1:1"]],"ad_d1":[1,120,[]],"ad_d2":[1,250,[]],"ad_rust":[1,0,["mat_stone1:1"]],"ad_d3":[1,200,["mat_stone1:1"]],"ad_cryo":[1,250,["mat_stone1:2"]],"ad_d4":[1,400,[]],"ad_h1":[1,300,["mat_stone1:2"]],"ad_volt":[1,350,["mat_stone2:1"]],"ad_d6":[1,300,["mat_stone2:1"]],"ad_ember":[1,400,["mat_stone2:2"]],"ad_h3":[1,0,["*:1"]],"ad_ruins":[1,500,["mat_stone2:2"]],"ad_d9":[1,700,[]],"ad_hb":[1,500,["*:1"]],"ad_d12":[1,800,["mat_stone2:2"]],"ad_he1":[1,0,["*:1"]],"ad_heb":[1,1500,["*:1","*:1"]],"up_1":[0,0,["mat_stone1:2"]],"up_2":[0,0,["mat_stone1:2"]],"up_3":[0,0,["mat_stone1:3"]],"up_4":[0,0,["mat_stone1:3"]],"up_5":[0,0,["mat_stone1:4"]],"up_6":[0,0,["mat_stone2:2"]],"up_7":[0,0,["mat_stone2:2"]],"up_8":[0,0,["mat_stone2:3"]],"up_9":[0,0,["mat_stone2:4"]],"up_10":[0,0,["mat_stone2:4"]],"up_11":[0,0,["mat_stone3:2"]],"up_12":[0,0,["mat_stone3:3"]],"up_13":[0,0,["mat_stone3:4"]],"up_14":[0,0,["mat_stone4:2"]],"lg_first":[0,500,["mat_stone1:2"]],"lg_a1":[1,200,[]],"lg_c1":[1,300,[]],"lg_w1":[1,250,[]],"lg_a3":[1,450,[]],"lg_c3":[1,0,["*:1","*:1"]],"lg_w3":[1,400,["*:1"]],"lg_sh":[1,0,["*:1"]],"lg_a5":[1,700,["*:1"]],"wl_first":[0,250,[]],"wl_s1":[1,200,[]],"wl_p1":[1,250,[]],"wl_a1":[1,300,[]],"wl_s2":[1,400,[]],"wl_s3":[1,0,["*:1"]],"wl_a3":[1,600,[]],"wl_s4":[1,0,["*:1"]],"wl_as":[1,0,["*:1"]],"wl_s5":[1,0,["*:1"]],"wl_s6":[1,0,["*:1","*:1"]]};
function questCheck(qid, daily, chips, items) {   // -> { chips, list } cleaned to the listed reward, or null when this claim is not a real quest
  const d = QUEST_DEF[qid]; if (!d || (daily ? 1 : 0) !== d[0]) return null;
  const want = d[2], list = [];
  if (items.length > want.length) return null;
  for (let i = 0; i < items.length; i++) {
    const [wid, wq] = want[i].split(':'), x = items[i], q = clampI(x.qty, 1, +wq);
    if (wid !== '*' && x.item !== wid) return null; if (wid === '*' && !ITEM_OK.test(x.item)) return null;
    list.push({ item: x.item, qty: q });
  }
  return { chips: Math.min(chips, d[1]), list };
}
const rate = (e, k, max, ms) => { const n = Date.now(), r = e.rl || (e.rl = {}), a = (r[k] || []).filter(t => n - t < ms); if (a.length >= max) throw bad('Too many tries. Wait a little.', 429); a.push(n); r[k] = a; };   // per player: at most max calls of kind k per ms
const AUC_MAX_MINE = 100, AUC_MAX_PRICE = 9999999, AUC_MAX_QTY = 9999, ITEM_OK = /^[A-Za-z0-9_]{1,40}$/, UUID_OK = /^[0-9a-f-]{36}$/i;
const bumpMail = (sv, id, d) => { const x = W[sv].pres.get(id); if (x && x.mailN != null) x.mailN = Math.max(0, x.mailN + d); };
const bad = (m, c) => Object.assign(new Error(m), { http: c || 400 });
async function sendMail(sv, acc, m) { const r = await store.mailAdd({ account_id: acc, server: sv, kind: m.kind, item: m.item || null, qty: m.qty | 0 || 1, chips: m.chips | 0, ...((m.lvl | 0) > 0 ? { lvl: clampI(m.lvl, 0, 12) } : {}), title: cleanTxt(m.title, 60), note: cleanTxt(m.note, 120) }); bumpMail(sv, acc, 1); return r; }
const aucOut = (l, me) => ({ id: l.id, seller: l.seller_name, mine: l.seller_id === me, item: l.item, qty: l.qty, price: l.price, cur: l.cur, lvl: l.lvl | 0, at: l.created_at });
const mailOut = m => ({ id: m.id, kind: m.kind, item: m.item, qty: m.qty, lvl: m.lvl | 0, chips: m.chips, title: m.title, note: m.note, at: m.created_at });
Object.assign(routes, {
  'POST /api/auction/list': arenaRoute(async (e) => { const rows = await store.aucList(e.sv); return { listings: rows.map(l => aucOut(l, e.id)), max: AUC_MAX_MINE }; }),
  'POST /api/auction/post': arenaRoute(async (e, b) => {   // the phone takes the item out of the bag only after this answers ok
    rate(e, 'aucpost', 60, 3600e3);   // at most 60 new listings per hour
    const item = String(b.item || ''), qty = clampI(b.qty, 1, AUC_MAX_QTY), price = b.price | 0, cur = String(b.cur || 'chips'), lvl = clampI(b.lvl, 0, 12);   // lvl = the upgrade (+8) the item already has: it travels with the item
    if (!ITEM_OK.test(item)) throw bad('Unknown item.'); if (cur !== 'chips' && cur !== 'coins') throw bad('Unknown currency.');
    if (price < 1 || price > AUC_MAX_PRICE) throw bad('The price must be 1 to ' + AUC_MAX_PRICE.toLocaleString() + ' ' + cur + '.');
    const mine = (await store.aucList(e.sv)).filter(l => l.seller_id === e.id).length; if (mine >= AUC_MAX_MINE) throw bad('You can only have ' + AUC_MAX_MINE + ' items on sale at the same time.', 409);
    const l = await store.aucAdd({ server: e.sv, seller_id: e.id, seller_name: e.name, item, qty: lvl ? 1 : qty, price, cur, ...(lvl ? { lvl } : {}) }); return { ok: true, listing: aucOut(l, e.id) };
  }),
  'POST /api/auction/buy': arenaRoute(async (e, b) => {   // the phone takes the chips only after this answers ok
    const id = String(b.id || ''); if (!UUID_OK.test(id)) throw bad('Unknown listing.');
    const l = await store.aucGet(id, e.sv); if (!l) throw bad('Too late: this item is already gone.', 409); if (l.seller_id === e.id) throw bad('This is your own item. Use Cancel to take it back.', 409);
    const got = await store.aucTake(id, e.sv); if (!got) throw bad('Too late: somebody else just bought it.', 409);
    await sendMail(e.sv, e.id, { kind: 'item', item: got.item, qty: got.qty, lvl: got.lvl, title: 'Bought at the Auction House', note: 'From ' + got.seller_name + ' for ' + got.price.toLocaleString() + (got.cur === 'coins' ? ' coins.' : ' chips.') });
    if (got.cur === 'coins') await sendMail(e.sv, got.seller_id, { kind: 'chips', item: '__coins', qty: got.qty, chips: got.price, title: 'Your item was sold', note: e.name + ' bought ' + got.item + ' for coins.' });
    else await sendMail(e.sv, got.seller_id, { kind: 'chips', item: got.item, qty: got.qty, chips: got.price, title: 'Your item was sold', note: e.name + ' bought it.' });
    return { ok: true, price: got.price, cur: got.cur, item: got.item, qty: got.qty };
  }),
  'POST /api/auction/cancel': arenaRoute(async (e, b) => {
    const id = String(b.id || ''); if (!UUID_OK.test(id)) throw bad('Unknown listing.');
    const got = await store.aucTake(id, e.sv, e.id); if (!got) throw bad('This listing is already gone.', 409);
    await sendMail(e.sv, e.id, { kind: 'item', item: got.item, qty: got.qty, lvl: got.lvl, title: 'Returned from the Auction House', note: 'You took it off sale.' }); return { ok: true };
  }),
  'POST /api/mail/list': arenaRoute(async (e) => { const rows = await store.mailList(e.id, e.sv); e.mailN = rows.length; return { mail: rows.map(mailOut) }; }),
  'POST /api/mail/shop': arenaRoute(async (e, b) => {   // the phone already took the chips: the Shop item waits in the envelope
    rate(e, 'shopmail', 400, 3600e3);   // a real player buys a few times an hour, not hundreds
    const item = String(b.item || ''), qty = clampI(b.qty, 1, 999); if (!ITEM_OK.test(item)) throw bad('Unknown item.');
    if (Date.now() - (e.lastShopMail || 0) < 150) throw bad('Slow down.', 429); e.lastShopMail = Date.now();
    await sendMail(e.sv, e.id, { kind: 'item', item, qty, title: 'Bought in the Shop', note: 'Claim it to put it in your Bag.' }); return { ok: true };
  }),
  'POST /api/mail/coinshop': arenaRoute(async (e, b) => {   // the phone already took the coins: what it bought in the COIN SHOP (stones, scrolls, legendary gear...) waits in the envelope. All envelopes are written in one go (a bundle is all or nothing).
    rate(e, 'shopmail', 400, 3600e3);
    const list = (Array.isArray(b.items) ? b.items : []).slice(0, 12).map(x => ({ item: String((x && x.item) || ''), qty: clampI(x && x.qty, 1, 999) }));
    if (!list.length || list.some(x => !ITEM_OK.test(x.item))) throw bad('Unknown item.');
    if (Date.now() - (e.lastShopMail || 0) < 150) throw bad('Slow down.', 429); e.lastShopMail = Date.now();
    const rows = list.map(x => ({ account_id: e.id, server: e.sv, kind: 'item', item: x.item, qty: x.qty, chips: 0, title: 'Bought in the Coin Shop', note: 'Claim it to put it in your Bag.' }));
    await store.mailAddMany(rows); bumpMail(e.sv, e.id, rows.length); return { ok: true };
  }),
  'POST /api/mail/claim': arenaRoute(async (e, b) => {   // deletes the envelope on the server FIRST, then answers with what is inside: the phone puts it in the bag
    const id = String(b.id || ''); if (!UUID_OK.test(id)) throw bad('Unknown mail.');
    const m = await store.mailTake(id, e.id, e.sv); if (!m) throw bad('This mail is already claimed.', 409); bumpMail(e.sv, e.id, -1); return { ok: true, mail: mailOut(m) };
  }),
  /* QUESTS (the scroll icon): the phone tracks the progress, this route sends the reward of a finished quest to the envelope (one mail per item + one for the chips).
     A quest can be claimed once (daily quests: once per day). Daily quests use the same day as the phone: it changes at midnight UTC+8 (change QUEST_DAY_OFFSET_H here AND DAY_OFFSET_H in quests_server.js).
     Like the rest of the game's save, the progress itself is kept on the phone; this route only limits what one claim can contain. */
  /* CLAIM ALL (envelope): the phone sends every envelope id it wants to claim in ONE request; the server deletes them all and answers with what was inside. */
  'POST /api/mail/claim_all': arenaRoute(async (e, b) => {
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(String).filter(x => UUID_OK.test(x)))].slice(0, 100); if (!ids.length) throw bad('Nothing to claim.');
    const rows = await store.mailTakeMany(ids, e.id, e.sv); if (rows.length) bumpMail(e.sv, e.id, -rows.length);
    return { ok: true, mails: rows.map(mailOut) };
  }),
  /* CLAIM ALL (quests): up to 40 quests in ONE request, all the envelopes are written in one go. Answers with the ids that are done (also the ones that were already claimed). */
  'POST /api/quest/claim_all': arenaRoute(async (e, b) => {
    const day = qDay(), reqs = (Array.isArray(b.quests) ? b.quests : []).slice(0, 40); if (!reqs.length) throw bad('Nothing to claim.');
    if (Date.now() - (e.lastQuest || 0) < 300) throw bad('Slow down.', 429); e.lastQuest = Date.now();
    const done = [], rows = [], keys = [];
    for (const r of reqs) {
      if (!r) continue; const qid = String(r.qid || ''); if (!/^[a-z0-9_]{1,40}$/.test(qid)) continue;
      const daily = !!(r.daily | 0); if (daily && String(r.day) !== day) continue;
      const chk = questCheck(qid, daily, clampI(r.chips, 0, QUEST_MAX_CHIPS), (Array.isArray(r.items) ? r.items : []).slice(0, 4).map(x => ({ item: String((x && x.item) || ''), qty: x && x.qty })));
      if (!chk || (!chk.chips && !chk.list.length)) continue;   // not a real quest, or more than the quest gives
      const chips = chk.chips, list = chk.list;
      const key = e.id + '|' + e.sv + '|' + qid + '|' + (daily ? day : 'once'); if (QUEST_DONE.has(key)) { done.push(qid); continue; }
      QUEST_DONE.add(key); keys.push(key); done.push(qid);
      const title = 'Quest: ' + cleanTxt(r.title, 40), note = 'Claim it to put it in your Bag.';
      for (const x of list) rows.push({ account_id: e.id, server: e.sv, kind: 'item', item: x.item, qty: x.qty, chips: 0, title, note });
      if (chips) rows.push({ account_id: e.id, server: e.sv, kind: 'chips', item: null, qty: 1, chips, title, note: 'Quest reward.' });
    }
    if (QUEST_DONE.size > 40000) for (const k of QUEST_DONE) if (!k.endsWith('|once') && !k.endsWith('|' + day)) QUEST_DONE.delete(k);
    try { if (rows.length) { await store.mailAddMany(rows); bumpMail(e.sv, e.id, rows.length); } } catch (err) { for (const k of keys) QUEST_DONE.delete(k); throw err; }
    return { ok: true, done };
  }),
  'POST /api/quest/claim': arenaRoute(async (e, b) => {
    const qid = String(b.qid || ''); if (!/^[a-z0-9_]{1,40}$/.test(qid)) throw bad('Unknown quest.');
    const daily = !!(b.daily | 0), day = qDay(); if (daily && String(b.day) !== day) throw bad('The quests just refreshed, or the date on your phone is wrong. Close the Quests and open them again.', 409);
    const chk = questCheck(qid, daily, clampI(b.chips, 0, QUEST_MAX_CHIPS), (Array.isArray(b.items) ? b.items : []).slice(0, 4).map(x => ({ item: String((x && x.item) || ''), qty: x && x.qty })));
    if (!chk) throw bad('Unknown quest.');
    const chips = chk.chips, list = chk.list;
    if (!chips && !list.length) throw bad('Nothing to claim.');
    const key = e.id + '|' + e.sv + '|' + qid + '|' + (daily ? day : 'once'); if (QUEST_DONE.has(key)) throw bad('You already claimed this quest.', 409);
    if (Date.now() - (e.lastQuest || 0) < 300) throw bad('Slow down.', 429); e.lastQuest = Date.now();
    QUEST_DONE.add(key); if (QUEST_DONE.size > 40000) for (const k of QUEST_DONE) if (!k.endsWith('|once') && !k.endsWith('|' + day)) QUEST_DONE.delete(k);
    try {
      const title = 'Quest: ' + cleanTxt(b.title, 40), note = 'Claim it to put it in your Bag.';
      for (const x of list) await sendMail(e.sv, e.id, { kind: 'item', item: x.item, qty: x.qty, title, note });
      if (chips) await sendMail(e.sv, e.id, { kind: 'chips', chips, title, note: 'Quest reward.' });
    } catch (err) { QUEST_DONE.delete(key); throw err; }
    return { ok: true };
  }),
});


/* ======================= REAL MONEY: PAYMONGO (Coin packs + Mythical items) =======================
   Flow: the phone asks /api/pay/create  ->  the server makes a PayMongo Checkout Session (price comes from THIS file, never from the phone)  ->  the phone opens the payment page.
   When it is paid the server puts the coins / items in the player's ENVELOPE (mail). It confirms the payment itself by asking PayMongo for the session (secret key), so nobody can fake it.
   Two ways it finds out: the PayMongo webhook (POST /webhook/paymongo) and the phone's /api/pay/check (when the player comes back to the game). Each order is delivered ONCE.
   Render environment: PAYMONGO_SECRET (sk_test_... while testing, sk_live_... later). Optional: PAY_BASE_URL (this server's public https address), PAYMONGO_METHODS (default gcash,paymaya,card,qrph). */
const PAY_SECRET = process.env.PAYMONGO_SECRET || '';
const PAY_BASE_URL = (process.env.PAY_BASE_URL || 'https://death-bound-server.onrender.com').replace(/\/$/, '');
const PAY_METHODS = (process.env.PAYMONGO_METHODS || 'gcash,paymaya,card,qrph').split(',').map(x => x.trim()).filter(Boolean);
const PHP_PER_USD = +process.env.PHP_PER_USD || 63.61;   // same rate as the game's Coin Shop (dollar prices there are shown with this rate)
const PAY_CATALOG = (() => {
  const C = {};
  for (const n of [300, 500, 1000, 1500, 2000, 3000, 4000, 6000]) { const bonus = Math.floor(n * 10 / 100); C['pack' + n] = { name: n.toLocaleString('en-US') + ' Coins (+' + bonus + ' bonus)', php: n, give: [{ kind: 'chips', item: '__coins', qty: 1, chips: n + bonus, title: 'Coin pack', note: n + ' coins + ' + bonus + ' bonus. Thank you!' }] }; }
  const one = (id, name, php) => { C[id] = { name, php, give: [{ kind: 'item', item: id, qty: 1, title: 'Your purchase', note: name + '. Thank you!' }] }; };
  one('m_helmet', 'Inferno Crown Helm', 2500); one('m_armor', 'Inferno Plate Armor', 2500); one('m_shoes', 'Inferno Winged Greaves', 2500); one('m_ring', 'Inferno Ruby Ring', 2500); one('m_gloves', 'Inferno Claw Gauntlets', 2500);
  one('heal_divine_myth', 'Mythical Divine Heal', 3000);
  one('w_mythic_spear', 'Mythic Spear', 3000); one('w_mythic_boomerang', 'Mythic Boomerang', 3200); one('w_mythic_bazooka', 'Mythic Bazooka', 3300); one('w_mythic_hammer', 'Mythic Hammer', 3350); one('w_mythic_ball', 'Mythic Soccer Ball', 3500);
  one('wings_myth_void', 'Mythic Void Wings', Math.round(35 * PHP_PER_USD * 100) / 100); one('wings_myth_blade', 'Mythic Blade Wings', Math.round(35 * PHP_PER_USD * 100) / 100);   // $35 each
  one('m_necklace', 'Inferno Ruby Collar', Math.round(33 * PHP_PER_USD * 100) / 100);   // $33
  C.deal_myth = { name: 'Mythical Equipment Bundle', php: 10000, give: ['m_helmet', 'm_armor', 'm_gloves', 'm_shoes', 'm_ring', 'm_necklace'].map(id => ({ kind: 'item', item: id, qty: 1, title: 'Mythical Equipment Bundle', note: 'Best deal. Thank you!' })) };
  for (const k of Object.keys(C)) if (!(C[k].usd > 0)) C[k].usd = Math.round(C[k].php / PHP_PER_USD * 100) / 100;
  return C;
})();
async function pmCall(method, path, body) {
  const r = await fetch('https://api.paymongo.com' + path, { method, headers: { Authorization: 'Basic ' + Buffer.from(PAY_SECRET + ':').toString('base64'), 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) { }
  if (!r.ok) { const er = (j.errors && j.errors[0]) || {}; throw Object.assign(new Error('paymongo ' + r.status + ' ' + (er.detail || er.code || t.slice(0, 120))), { pmStatus: r.status }); }
  return j;
}

/* ======================= PAYPAL (worldwide, charged in US dollars) =======================
   Same Envelope delivery as PayMongo. The dollar price is the one the Coin Shop shows (peso price / 63.61; wings $35, necklace $33).
   Render environment: PAYPAL_CLIENT_ID, PAYPAL_SECRET, and PAYPAL_ENV = sandbox (testing, default) or live. */
const PP_ID = process.env.PAYPAL_CLIENT_ID || '', PP_SECRET = process.env.PAYPAL_SECRET || '';
const PP_BASE = process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
let ppTok = { t: '', exp: 0 };
async function ppToken() {
  if (ppTok.t && Date.now() < ppTok.exp) return ppTok.t;
  const r = await fetch(PP_BASE + '/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(PP_ID + ':' + PP_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw new Error('paypal login failed ' + r.status);
  ppTok = { t: j.access_token, exp: Date.now() + Math.max(60, (j.expires_in | 0) - 120) * 1000 }; return ppTok.t;
}
async function ppCall(method, path, body, reqId) {
  const r = await fetch(PP_BASE + path, { method, headers: { Authorization: 'Bearer ' + await ppToken(), 'Content-Type': 'application/json', ...(reqId ? { 'PayPal-Request-Id': reqId } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) { }
  if (!r.ok) throw Object.assign(new Error('paypal ' + r.status + ' ' + (j.name || '') + ' ' + (j.message || t.slice(0, 100))), { ppStatus: r.status, body: j });
  return j;
}
async function ppConfirmed(o) {   // true when PayPal says this order is really paid (captures it first when the player approved it)
  const ppId = encodeURIComponent(o.session_id.slice(3));
  let od = await ppCall('GET', '/v2/checkout/orders/' + ppId);
  if (od.status === 'APPROVED') {
    try { od = await ppCall('POST', '/v2/checkout/orders/' + ppId + '/capture', {}, 'cap-' + o.id); }
    catch (e) { if (e.body && Array.isArray(e.body.details) && e.body.details.some(d => d.issue === 'ORDER_ALREADY_CAPTURED')) od = await ppCall('GET', '/v2/checkout/orders/' + ppId); else throw e; }
  }
  const pu = od.purchase_units && od.purchase_units[0], cap = pu && pu.payments && pu.payments.captures && pu.payments.captures[0];
  if (od.status !== 'COMPLETED' || !cap || cap.status !== 'COMPLETED') return false;
  if (!cap.amount || cap.amount.currency_code !== 'USD' || Math.round(parseFloat(cap.amount.value) * 100) < o.amount) { console.error('PAYPAL amount mismatch for order ' + o.id); return false; }
  return true;
}
async function paySettle(o) {   // asks PayMongo if the order is paid; if yes delivers it ONCE. Returns 'pending' | 'delivered'
  if (o.status === 'delivered') return 'delivered';
  if (o.status === 'pending') {
    if (!o.session_id) return 'pending';
    if (o.session_id.startsWith('pp_')) { if (!await ppConfirmed(o)) return 'pending'; }
    else {
    const s = await pmCall('GET', '/v1/checkout_sessions/' + encodeURIComponent(o.session_id)), a = (s.data && s.data.attributes) || {};
    const pays = Array.isArray(a.payments) ? a.payments : [], okPay = pays.find(p => p && p.attributes && p.attributes.status === 'paid');
    const intentOk = a.payment_intent && a.payment_intent.attributes && a.payment_intent.attributes.status === 'succeeded';
    if (!okPay && !intentOk) return 'pending';
    if (okPay && +okPay.attributes.amount < o.amount) { console.error('PAY amount too low for order ' + o.id + ': paid ' + okPay.attributes.amount + ' < ' + o.amount); return 'pending'; }
    }
    await store.payUpdate(o.id, { status: 'paid', paid_at: new Date().toISOString() }, 'pending');
  }
  const got = await store.payUpdate(o.id, { status: 'delivering' }, 'paid');   // only ONE caller gets past this line
  if (!got) { const cur = await store.payGet(o.id); return cur && cur.status === 'delivered' ? 'delivered' : 'pending'; }
  try {
    for (const m of (PAY_CATALOG[o.item] || { give: [] }).give) await sendMail(o.server, o.account_id, m);
    await store.payUpdate(o.id, { status: 'delivered' });
    return 'delivered';
  } catch (e) { await store.payUpdate(o.id, { status: 'paid' }); throw e; }   // paid but not delivered yet: the next check delivers it
}
async function payWebhook(b) {
  const d = b && b.data && b.data.attributes; if (!d || d.type !== 'checkout_session.payment.paid') return;
  const sid = d.data && d.data.id; if (typeof sid !== 'string' || !/^cs_[A-Za-z0-9_]+$/.test(sid)) return;
  const o = await store.payBySession(sid); if (o) await paySettle(o);
}
const payPage = ok => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Death Bound</title><body style="font-family:sans-serif;background:#2b1b10;color:#f4e2c0;text-align:center;padding:40px 20px"><h2>' + (ok ? 'Thank you!' : 'Payment cancelled') + '</h2><p>' + (ok ? 'Go back to Death Bound. Your purchase arrives in the <b>Envelope (mail)</b> in a moment. If it is not there, open the Coin Shop and tap <b>I paid - check</b>.' : 'Nothing was charged. Go back to Death Bound.') + '</p></body>';
Object.assign(routes, {
  'POST /api/pay/create': arenaRoute(async (e, b) => {
    const viaPP = b.provider === 'paypal';
    if (viaPP ? !(PP_ID && PP_SECRET) : !PAY_SECRET) throw bad('Payments are not available yet.', 503);
    const item = String(b.item || ''), cat = PAY_CATALOG[item]; if (!cat) throw bad('Unknown item.');
    if (Date.now() - (e.lastPay || 0) < 2000) throw bad('Slow down.', 429); e.lastPay = Date.now();
    if (viaPP) {
      const id = crypto.randomUUID(), cents = Math.round(cat.usd * 100);
      await store.payAdd({ id, account_id: e.id, server: e.sv, item, amount: cents, status: 'pending' });
      let od; try {
        od = await ppCall('POST', '/v2/checkout/orders', { intent: 'CAPTURE', purchase_units: [{ reference_id: id, custom_id: id, description: ('Death Bound: ' + cat.name).slice(0, 120), amount: { currency_code: 'USD', value: (cents / 100).toFixed(2) } }],
          payment_source: { paypal: { experience_context: { brand_name: 'Death Bound', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', return_url: PAY_BASE_URL + '/pay/paypal?o=' + id, cancel_url: PAY_BASE_URL + '/pay/cancel' } } } }, id);
      } catch (err) { console.error('PAYPAL create failed: ' + err.message); await store.payUpdate(id, { status: 'delivered', item: 'FAILED:' + item }); throw bad('The PayPal page could not be opened. Try again later.', 502); }
      const lk = (od.links || []).find(l => l.rel === 'payer-action') || (od.links || []).find(l => l.rel === 'approve');
      if (!od.id || !lk || !lk.href) throw bad('The PayPal page could not be opened.', 502);
      await store.payUpdate(id, { session_id: 'pp_' + od.id });
      return { ok: true, order: id, url: lk.href, usd: cents / 100, name: cat.name };
    }
    const id = crypto.randomUUID(), amount = Math.round(cat.php * 100);
    const o = await store.payAdd({ id, account_id: e.id, server: e.sv, item, amount, status: 'pending' });
    const attrs = { line_items: [{ currency: 'PHP', amount, name: ('Death Bound - ' + cat.name).slice(0, 100), quantity: 1 }], success_url: PAY_BASE_URL + '/pay/done?o=' + id, cancel_url: PAY_BASE_URL + '/pay/cancel', reference_number: id, description: 'Death Bound: ' + cat.name, metadata: { order: id } };
    let s = null, lastErr = null;
    for (const types of [PAY_METHODS, ['qrph'], ['gcash']]) {   // if one of the methods is not enabled in the PayMongo account, try a smaller list
      try { s = await pmCall('POST', '/v1/checkout_sessions', { data: { attributes: { ...attrs, payment_method_types: types } } }); break; } catch (err) { lastErr = err; if (!(err.pmStatus >= 400 && err.pmStatus < 500)) break; }
    }
    if (!s) { console.error('PAY create failed: ' + (lastErr && lastErr.message)); await store.payUpdate(id, { status: 'delivered', item: 'FAILED:' + item }); throw bad('The payment page could not be opened. Try again later.', 502); }
    const sid = s.data && s.data.id, url = s.data && s.data.attributes && s.data.attributes.checkout_url;
    if (!sid || !url) throw bad('The payment page could not be opened.', 502);
    await store.payUpdate(id, { session_id: sid });
    return { ok: true, order: id, url, php: cat.php, name: cat.name };
  }),
  'POST /api/pay/check': arenaRoute(async (e, b) => {
    const id = String(b.order || ''); if (!UUID_OK.test(id)) throw bad('Unknown order.');
    const o = await store.payGet(id); if (!o || o.account_id !== e.id) throw bad('Unknown order.', 404);
    if (!(o.session_id || '').startsWith('pp_') && !PAY_SECRET) throw bad('Payments are not available yet.', 503);
    let st; try { st = await paySettle(o); } catch (err) { console.error('PAY check: ' + err.message); throw bad('Could not check the payment right now. Try again in a minute.', 502); }
    return { ok: true, status: st };
  }),
});

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin, okOrigin = origin && ALLOWED_ORIGINS.includes(origin);
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(okOrigin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) }); res.end(JSON.stringify(obj)); };
  if (req.method === 'OPTIONS') { res.writeHead(okOrigin ? 204 : 403, okOrigin ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {}); return res.end(); }
  const path = req.url.split('?')[0];
  if (req.method === 'GET' && (path === '/' || path === '/health')) return send(200, { ok: true, game: 'Death Bound', arena: true, adventure: true, coop: true, integrity: { mode: INTEGRITY_MODE, ok: INTEG.stat.ok, fail: INTEG.stat.fail, last: INTEG.stat.last, key: !!SA } });
  if (req.method === 'GET' && path === '/pay/paypal') {   // the player comes back from PayPal: confirm and deliver right now
    try { const oid = new URL(req.url, 'http://x').searchParams.get('o') || ''; if (UUID_OK.test(oid)) { const po = await store.payGet(oid); if (po && (po.session_id || '').startsWith('pp_')) await paySettle(po); } } catch (err) { console.error('PAYPAL return: ' + err.message); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); return res.end(payPage(true));
  }
  if (req.method === 'GET' && (path === '/pay/done' || path === '/pay/cancel')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); return res.end(payPage(path === '/pay/done')); }
  if (req.method === 'POST' && path === '/webhook/paymongo') { try { const wb = await readBody(req, 262144); payWebhook(wb).catch(err => console.error('webhook: ' + err.message)); } catch (e) { } return send(200, { ok: true }); }   // PayMongo only needs a quick 200; the payment itself is re-checked with PayMongo
  const h = routes[req.method + ' ' + path]; if (!h) return send(404, { error: 'Not found' });
  if (origin && !okOrigin) return send(403, { error: 'Origin not allowed' });
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').pop().trim();
  try { const body = req.method === 'POST' ? await readBody(req, path === '/api/save/put' ? SAVE_MAX + 4096 : 8192) : {}; const [code, obj] = await h(req, ip, body); send(code, obj); }
  catch (e) { if (e.http) return send(e.http, { error: e.message, ...(e.code ? { code: e.code } : {}) }); console.error(e.message); send(e.message === 'bad json' || e.message === 'too big' ? 400 : 500, { error: 'Request failed' }); }
});
server.listen(PORT, () => console.log('Death Bound server on :' + PORT + ' storage=' + store.kind));

/* ---------------- CO-OP RELAY (WebSocket, no npm package) ----------------
   Adventure co-op: every phone in the room runs the SAME stage (same map, same enemies, one robot per player). The host phone is the clock:
   it stamps every player's button presses with a frame number and sends them to everybody, so all phones play the same fight.
   This server only carries the messages. It never looks inside them (the game rules stay on the phones).
     phone -> server : { to: 'h' | '*' | <playerId>, d: {...} }       ('h' = the host, '*' = everybody else in the room)
     server -> phone : { from: <playerId>, d: {...} }
   A phone may only talk to the members of the adventure room it is in. Connect: wss://HOST/ws?t=<session token>&sv=<server number> */
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', WS_MAX_GUEST = 6e3, WS_MAX_HOST = 64e3, WS_RATE = 200;
const socks = new Map();   // account id -> { sock, sv, id, last, cnt, cntT }
function wsSend(sock, str, op = 1) {
  if (!sock || sock.destroyed || !sock.writable) return;
  if (sock.writableLength > 2e6) return void sock.destroy();   // a phone that cannot keep up is cut off
  const b = Buffer.from(str), n = b.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  sock.write(Buffer.concat([h, b]));
}
function wsRoom(c) { const e = W[c.sv] && W[c.sv].pres.get(c.id); return e && e.adv != null ? W[c.sv].adv.get(e.adv) || null : null; }
/* who may this phone talk to: the members of its adventure room, or - in an Arena fight - every player of the match (both teams, they sit in different rooms) */
function wsGroup(c) {
  const e = W[c.sv] && W[c.sv].pres.get(c.id); if (!e) return null;
  if (e.adv != null) { const r = W[c.sv].adv.get(e.adv); return r ? { ids: r.members, hostId: r.hostId } : null; }
  if (e.room != null) { const r = W[c.sv].rooms.get(e.room), m = r && r.match; return m ? { ids: m.teams.flat().map(x => x.id), hostId: null } : null; }
  return null;
}
/* Control messages (load / init / again / retry) must never get lost: if the receiver's socket is not connected yet (slow phone, reconnecting), they wait here and are delivered the moment it connects. */
const CTL_KINDS = new Set(['load', 'init', 'again', 'retry']), CTL_TTL = 90e3, pendWs = new Map();
function wsDeliver(id, sv, out, ctl) {
  const t = socks.get(id);
  if (t && t.sv === sv) return wsSend(t.sock, out);
  if (!ctl) return;
  const a = pendWs.get(id) || []; a.push({ t: Date.now(), sv, out }); while (a.length > 24) a.shift(); pendWs.set(id, a);
}
function wsRelay(c, text) {
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || typeof m !== 'object' || m.d == null) return;
  const r = wsGroup(c); if (!r || !r.ids.includes(c.id)) return;
  const host = r.hostId === c.id, out = JSON.stringify({ from: c.id, d: m.d });
  if (out.length > (host ? WS_MAX_HOST : WS_MAX_GUEST)) return;
  if (m.to === 'srv') {   // a waiting phone reports: "the player whose turn it is has gone silent". The server double-checks with its own clocks (no poll AND no websocket data) before marking him away
    if (m.d.k === 'sus' && typeof m.d.id === 'string' && m.d.id !== c.id && r.ids.includes(m.d.id)) {
      const room = wsRoom(c), e = W[c.sv].pres.get(m.d.id), sc = socks.get(m.d.id), now = Date.now();
      if (room && room.state === 'running' && room.run && e && !e.away && !loadingNow(e, room) && now - e.last > 2200 && (!sc || now - sc.last > 2000)) markAway(e, room);
    }
    return;
  }
  const ctl = CTL_KINDS.has(m.d && m.d.k);
  if (m.to === 'h') { if (!host) wsDeliver(r.hostId, c.sv, out, ctl); }
  else if (m.to === '*') { for (const id of r.ids) if (id !== c.id) wsDeliver(id, c.sv, out, ctl); }
  else if (typeof m.to === 'string' && r.ids.includes(m.to)) wsDeliver(m.to, c.sv, out, ctl);
}
function wsClose(c, code = 1000) { try { const b = Buffer.alloc(2); b.writeUInt16BE(code, 0); c.sock.write(Buffer.concat([Buffer.from([0x88, 2]), b])); } catch (e) { } try { c.sock.end(); } catch (e) { } if (socks.get(c.id) === c) socks.delete(c.id); }
server.on('upgrade', async (req, sock) => {
  const deny = (code, msg) => { try { sock.write('HTTP/1.1 ' + code + ' ' + msg + '\r\nConnection: close\r\n\r\n'); } catch (e) { } sock.destroy(); };
  try {
    const u = new URL(req.url, 'http://x'); if (u.pathname !== '/ws') return deny(404, 'Not Found');
    const key = req.headers['sec-websocket-key']; if (!key || String(req.headers.upgrade).toLowerCase() !== 'websocket') return deny(400, 'Bad Request');
    const t = u.searchParams.get('t') || '', sv = +u.searchParams.get('sv') | 0;
    if (!/^[a-f0-9]{64}$/.test(t) || sv < 1 || sv > SERVERS) return deny(400, 'Bad Request');
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').pop().trim();
    if (limited(ip, 'ws', 60, 600e3)) return deny(429, 'Too Many Requests');
    const p = await store.playerBySession(sha(t)); if (!p) return deny(401, 'Unauthorized');
    if (INTEGRITY_MODE === 'enforce' && !integOk(sha(t))) return deny(403, 'Forbidden');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + WS_GUID).digest('base64') + '\r\n\r\n');
    sock.setNoDelay(true); sock.setTimeout(0);
    const old = socks.get(p.id); if (old) wsClose(old, 4000);
    const c = { sock, sv, id: p.id, last: Date.now(), cnt: 0, cntT: Date.now() }; socks.set(p.id, c);
    { const q = pendWs.get(p.id); if (q) { pendWs.delete(p.id); const nt = Date.now(); for (const x of q) if (x.sv === sv && nt - x.t < CTL_TTL) wsSend(sock, x.out); } }   // messages that were sent to him while he was not connected yet
    let buf = Buffer.alloc(0), frag = null;
    const done = () => {
      if (c.done) return; c.done = true; if (socks.get(c.id) === c) socks.delete(c.id);   // (a clean close frame already removed him from socks: he must still be marked away, unless a newer connection of his is there)
      const e0 = W[c.sv] && W[c.sv].pres.get(c.id), a0 = e0 && e0.adv != null ? W[c.sv].adv.get(e0.adv) : null;
      setTimeout(() => {   // his connection to a running adventure is gone and did not come back: he is AWAY, the others carry on and he can come back while the stage is still running
        if (socks.get(c.id)) return; const e = W[c.sv] && W[c.sv].pres.get(c.id); if (!e || e.adv == null) return;
        const ar = W[c.sv].adv.get(e.adv); if (ar && ar.state === 'running' && ar.run) { if (loadingNow(e, ar)) leaveAdv(e); else markAway(e, ar); }
      }, a0 && loadingNow(e0, a0) ? WS_GRACE_LOAD : WS_GRACE);
    };
    sock.on('close', done); sock.on('error', () => { done(); sock.destroy(); });
    sock.on('data', chunk => {
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk; if (buf.length > 1e6) return sock.destroy();
      for (;;) {
        if (buf.length < 2) return;
        const fin = !!(buf[0] & 0x80), op = buf[0] & 0x0f, masked = !!(buf[1] & 0x80); let len = buf[1] & 0x7f, o = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); o = 10; }
        if (len > WS_MAX_HOST) return sock.destroy();
        if (!masked) return sock.destroy();   // phones always mask their frames
        if (buf.length < o + 4 + len) return;
        const mk = buf.subarray(o, o + 4), pl = Buffer.from(buf.subarray(o + 4, o + 4 + len)); for (let i = 0; i < len; i++) pl[i] ^= mk[i & 3];
        buf = buf.subarray(o + 4 + len); c.last = Date.now();
        if (op === 8) { wsClose(c); done(); return; }
        if (op === 9) { wsSend(sock, pl.toString('latin1'), 10); continue; }
        if (op === 10) continue;
        if (op === 1 || op === 0) {
          if (op === 1) frag = []; if (!frag) continue; frag.push(pl);
          if (!fin) continue;
          const text = Buffer.concat(frag).toString('utf8'); frag = null;
          const now = Date.now(); if (now - c.cntT > 1000) { c.cntT = now; c.cnt = 0; } if (++c.cnt > WS_RATE) continue;   // too chatty: extra messages are dropped
          wsRelay(c, text);
        }
      }
    });
  } catch (e) { console.error('ws', e.message); deny(500, 'Error'); }
});
setInterval(() => { const now = Date.now(); for (const [k, a] of pendWs) { const f = a.filter(x => now - x.t < CTL_TTL); if (f.length) pendWs.set(k, f); else pendWs.delete(k); } for (const c of [...socks.values()]) { if (now - c.last > 70e3) wsClose(c, 4001); else wsSend(c.sock, '', 9); } }, 20e3).unref();
