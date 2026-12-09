import { S, PAGE } from './state.js';

function https(u) {
  if (!u) return '';
  return String(u).replace(/^http:\/\//i, 'https://');
}

export async function fetchAc(q, isEx) {
  let url = 'https://api.rule34.xxx/autocomplete.php?q=' + encodeURIComponent(q);
  if (S.cors) url = S.cors + encodeURIComponent(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error('ac');
  const text = await res.text();
  if (!text.trim()) throw new Error('empty');
  const data = JSON.parse(text);
  if (!Array.isArray(data)) return [];
  return data.slice(0, 10).map(it => {
    const v = it.value || it.name || (it.label || '').split(' ')[0] || '';
    return { value: v, label: it.label || v, isEx };
  }).filter(x => x.value);
}

export async function fetchPosts(page, {signal} = {}) {
  if (!S.uid || !S.key) return null;
  const tags = S.tags.slice();
  S.exclude.forEach(t => tags.push('-' + t));
  if (S.video || S.type === 'video') tags.push('video');
  if (S.type === 'gif') tags.push('animated');
  if (S.rating) tags.push('rating:' + S.rating);
  if (S.minScore > 0) tags.push('score:>=' + S.minScore);
  if (S.sort === 'score') tags.push('sort:score:desc');
  else if (S.sort === 'random') tags.push('sort:random');
  else tags.push('sort:id:desc');

  const params = new URLSearchParams({
    page: 'dapi', s: 'post', q: 'index', json: '1',
    limit: String(PAGE), pid: String(page),
    tags: tags.join(' '), user_id: S.uid, api_key: S.key
  });
  let url = 'https://api.rule34.xxx/index.php?' + params;
  if (S.cors) url = S.cors + encodeURIComponent(url);

  const res = await fetch(url, {signal});
  const text = await res.text();
  if (!res.ok) throw new Error('HTTP ' + res.status);
  if (!text.trim()) throw new Error('Пустой ответ');
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('Не JSON'); }
  if (!Array.isArray(data)) throw new Error((data && data.message) || 'Ошибка API');
  return data;
}

export function filterPosts(posts) {
  if (S.type === 'video') {
    return posts.filter(p => /\.(webm|mp4)/i.test((p.file_url || '') + (p.sample_url || '')));
  }
  if (S.type === 'gif') {
    return posts.filter(p => /\.gif/i.test(p.file_url || '') || (p.tags || '').indexOf('animated') >= 0);
  }
  if (S.type === 'static') {
    return posts.filter(p => !/\.(webm|mp4|gif)/i.test(p.file_url || ''));
  }
  return posts;
}

export function isVideo(p) {
  return /\.(webm|mp4)/i.test(p.file_url || '') || /\.(webm|mp4)/i.test(p.sample_url || '');
}

export const VIDEO_PROXY = 'https://r34-proxy.amixolplex.workers.dev/';

export function proxyVideoUrl(raw) {
  try {
    const source = new URL(https(raw));
    if (source.protocol !== 'https:' || source.username || source.password) return '';
    const target = new URL(VIDEO_PROXY);
    if (source.origin === target.origin) return source.href;
    if (!/\.(webm|mp4)$/i.test(source.pathname)) return '';
    target.searchParams.set('url', source.href);
    return target.href;
  } catch { return ''; }
}

export function videoSrcs(p) {
  const file = https(p.file_url || '');
  const sample = https(p.sample_url || '');
  const out = [];
  const push = (u) => {
    const proxied = proxyVideoUrl(u);
    if (proxied && !out.includes(proxied)) out.push(proxied);
  };
  push(file);
  push(sample);
  return out;
}

export function videoSrc(p) {
  const list = videoSrcs(p);
  return list[0] || '';
}
