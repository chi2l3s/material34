// Persist submitted search state, never credentials, in the page URL.
import { S, rebuildExclude, unique } from './state.js';
const keys = ['q','video','trad','noai','rating','score','type','sort'];
const allowed = (value, values, fallback) => values.includes(value) ? value : fallback;
export function queryText() { return [...S.tags, ...S.manualExclude.map(t => '-' + t)].join(' '); }
export function readQuery(url = location.href) {
  const p = new URL(url).searchParams;
  if (!keys.some(k => p.has(k))) { rebuildExclude(); return false; }
  const parts = (p.get('q') || '').trim().split(/\s+/).filter(Boolean);
  S.tags = unique(parts.filter(t => !t.startsWith('-')));
  S.manualExclude = unique(parts.filter(t => t.startsWith('-') && t.length > 1).map(t => t.slice(1)));
  S.video = p.get('video') === '1'; S.trad = p.get('trad') === '1'; S.noAI = p.get('noai') === '1';
  S.rating = allowed(p.get('rating'), ['', 'safe','questionable','explicit'], '');
  S.minScore = Math.min(500, Math.max(0, Number(p.get('score')) || 0));
  S.type = allowed(p.get('type'), ['all','video','gif','static'], 'all');
  S.sort = allowed(p.get('sort'), ['id','score','random'], 'id');
  rebuildExclude(); return true;
}
export function writeQuery() {
  const url = new URL(location.href);
  for (const k of keys) url.searchParams.delete(k);
  url.searchParams.set('q', queryText());
  for (const [k,v] of Object.entries({video:S.video?'1':'',trad:S.trad?'1':'',noai:S.noAI?'1':'',rating:S.rating,score:S.minScore||'',type:S.type==='all'?'':S.type,sort:S.sort==='id'?'':S.sort})) if(v) url.searchParams.set(k,v);
  // replaceState avoids an ever-growing history when toggling filters.
  if (url.href !== location.href) history.replaceState(history.state,'',url);
}
