export const SAFE = ['loli','shota','underage','child','kid','toddler','baby','young','lolicon','shotacon','little_girl','little_boy','preteen','under_age','cub'];
export const TRAD = ['yaoi','yuri','gay','lesbian','bara','boys_love','girls_love','male_on_male','female_on_female','mlm','wlw','futa','futanari','shemale','newhalf','intersex','hermaphrodite','trap','otoko_no_ko','crossdressing','femboy','tomgirl','gender_bender'];
export const AI = ['ai_generated','ai','stable_diffusion','novelai','midjourney','ai_art','generated_by_ai','sd_xl'];
export const QUICK = [
  { t: 'score:>100', l: 'Топ' },
  { t: 'rating:explicit', l: 'Explicit' },
  { t: 'rating:questionable', l: 'Questionable' },
  { t: 'animated', l: 'GIF' },
  { t: 'video', l: 'Video' },
  { t: '1girl', l: '1girl' },
  { t: '1boy', l: '1boy' }
];
export const PAGE = 24;
export const LS = 'r34v9';

export const S = {
  tags: [], manualExclude: [], exclude: SAFE.slice(),
  video: false, trad: false, noAI: false,
  rating: '', minScore: 0, type: 'all', sort: 'id',
  page: 0, posts: [], loading: false, more: true, prefetch: null,
  idx: -1, ac: [], acI: -1,
  favs: {}, folders: { default: { name: 'Избранное', ids: [] } }, curFolder: 'default',
  theme: 'auto', customBL: [],
  uid: '', key: '', cors: ''
};

export function unique(a) {
  return a.filter((v, i, x) => x.indexOf(v) === i);
}

export function rebuildExclude() {
  let a = SAFE.slice();
  if (S.trad) a = a.concat(TRAD);
  if (S.noAI) a = a.concat(AI);
  S.exclude = unique(a.concat(S.customBL, S.manualExclude));
}

export function load() {
  try {
    const p = JSON.parse(localStorage.getItem(LS) || '{}');
    if (p.trad) { S.trad = true; S.exclude = SAFE.concat(TRAD); }
    if (p.video) S.video = true;
    if (p.noAI) { S.noAI = true; S.exclude = unique(S.exclude.concat(AI)); }
    if (p.rating) S.rating = p.rating;
    if (p.minScore) S.minScore = p.minScore;
    if (p.type) S.type = p.type;
    if (p.sort) S.sort = p.sort;
    if (p.theme) { S.theme = p.theme; document.documentElement.setAttribute('data-theme', p.theme); }
    if (p.customBL) S.customBL = p.customBL;
    if (p.favs) S.favs = p.favs;
    if (p.folders) S.folders = p.folders;
    if (p.uid) S.uid = p.uid;
    if (p.key) S.key = p.key;
    if (p.cors) S.cors = p.cors;
  } catch (e) {}
}

export function save() {
  localStorage.setItem(LS, JSON.stringify({
    trad: S.trad, video: S.video, noAI: S.noAI, rating: S.rating,
    minScore: S.minScore, type: S.type, sort: S.sort, theme: S.theme,
    customBL: S.customBL, favs: S.favs, folders: S.folders,
    uid: S.uid, key: S.key, cors: S.cors
  }));
}

export function isFav(id) { return !!S.favs[id]; }

export function toggleFav(p) {
  if (S.favs[p.id]) {
    delete S.favs[p.id];
    Object.keys(S.folders).forEach(k => {
      S.folders[k].ids = S.folders[k].ids.filter(x => x !== p.id);
    });
    save();
    return false;
  }
  S.favs[p.id] = {
    id: p.id, preview: p.preview_url, sample: p.sample_url,
    file: p.file_url, tags: p.tags, score: p.score
  };
  if (S.folders[S.curFolder].ids.indexOf(p.id) < 0) {
    S.folders[S.curFolder].ids.push(p.id);
  }
  save();
  return true;
}
