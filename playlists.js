// Two playlists, played through Spotify's official embed (iFrame API).
// Logged-in Spotify listeners hear full tracks; everyone else hears 30-second previews.

export const PLAYLISTS = {
  morning: {
    title: 'Our morning matcha playlist',
    short: 'Morning matcha',
    blurb: 'Soft light, cold glass, first sip. Ten slow songs for whisking.',
    image: 'assets/img/iced-hero.jpg',
    tracks: [
      ['Kiki’s Song', 'Mree', '2IpAtl7IXlHl2BQKcR5lc2'],
      ['Show Me How', 'Men I Trust', '75IQVo8hqI1iwVZyvkN2VT'],
      ['Sunrise', 'Norah Jones', '7zkLpY72g6lKQbiHDqri1S'],
      ['Dreams', 'Fleetwood Mac', '0ofHAoxe9vBkTCp2UQIavz'],
      ['In My Life', 'The Beatles', '3KfbEIOC7YIv90FIfNSZpo'],
      ['Pink Moon', 'Nick Drake', '4KROoGIaPaR1pBHPnR3bwC'],
      ['Sea of Love', 'Cat Power', '33kKcOJoyNduHwXhEnga8X'],
      ['Bags (Electric Lady)', 'Clairo', '3ISKxnCGKc5B9zr9CTUB3v'],
      ['I Don’t Know You', 'The Marías', '06cqIVC8kRAT02qfHQT65v'],
      ['Harvest Moon', 'Neil Young', '5l9c6bJmzvftumhz4TMPgk'],
    ],
  },
  moody: {
    title: 'Our moody matcha playlist',
    short: 'Moody matcha',
    blurb: 'Grey skies, double shot, the ice cracking. Ten heavier ones.',
    image: 'assets/img/iced-moody.jpg',
    tracks: [
      ['Them Bones', 'Alice In Chains', '64ZqHmBufTSmDRd0it0oEf'],
      ['Black Hole Sun', 'Soundgarden', '2EoOZnxNgtmZaD8uUmz2nD'],
      ['Dazed and Confused', 'Led Zeppelin', '6hu1f1cXSw7OAqhpSQ2zDy'],
      ['Something In The Way', 'Nirvana', '4gHnSNHs8RyVukKoWdS99f'],
      ['Black', 'Pearl Jam', '5Xak5fmy089t0FYmh3VJiY'],
      ['Plush', 'Stone Temple Pilots', '3jJZVeExYzVYiV6Y9Fl3DX'],
      ['Planet Caravan', 'Black Sabbath', '4zgHtuasZkiZu1caZwxF5P'],
      ['Hunger Strike', 'Temple Of The Dog', '0W7AbEauB7cP4pidLclApe'],
      ['Riders on the Storm', 'The Doors', '14XWXWv5FoCbFzLksawpEe'],
      ['Fade Into You', 'Mazzy Star', '1LzNfuep1bnAUR9skqdHCK'],
    ],
  },
};

// ---------- Persistent player dock (survives page changes) ----------
const state = { list: 'morning', index: -1, controller: null, playing: false, listeners: new Set() };
let apiReady;

function loadApi() {
  if (apiReady) return apiReady;
  apiReady = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = (IFrameAPI) => resolve(IFrameAPI);
    const s = document.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    s.async = true; s.onerror = reject;
    document.head.appendChild(s);
  });
  return apiReady;
}

export const player = {
  get list() { return state.list; },
  get index() { return state.index; },
  get playing() { return state.playing; },
  setList(key) { state.list = key; emit(); },
  onChange(fn) { state.listeners.add(fn); return () => state.listeners.delete(fn); },
  async play(listKey, index) {
    state.list = listKey; state.index = index;
    const [, , id] = PLAYLISTS[listKey].tracks[index];
    dock.hidden = false; document.body.classList.add('has-dock');
    renderDock();
    const uri = `spotify:track:${id}`;
    if (!state.controller) {
      const API = await loadApi();
      await new Promise((res) => API.createController(dock.querySelector('.dock-embed div'), { uri, width: '100%', height: 80, theme: 'dark' }, (c) => {
        state.controller = c;
        let lastPos = 0, armed = false;
        c.addListener('playback_update', (e) => {
          const { isPaused, position, duration } = e.data;
          state.playing = !isPaused; dock.classList.toggle('playing', state.playing); emit();
          if (!isPaused && position > 1500) armed = true;
          // auto-advance when a track (or its preview) finishes
          if (armed && duration && position >= duration - 800) { armed = false; player.next(); }
          lastPos = position;
        });
        c.addListener('ready', () => c.play());
        res();
      }));
    } else {
      state.controller.loadUri(uri);
      state.controller.play();
    }
    emit();
  },
  next() { const n = PLAYLISTS[state.list].tracks.length; player.play(state.list, (state.index + 1) % n); },
  prev() { const n = PLAYLISTS[state.list].tracks.length; player.play(state.list, (state.index - 1 + n) % n); },
  toggle() { if (state.controller) state.controller.togglePlay(); else player.play(state.list, 0); },
};

function emit() { state.listeners.forEach((fn) => fn(state)); renderDock(); }

const dock = document.createElement('aside');
dock.className = 'dock';
dock.hidden = true;
dock.setAttribute('aria-label', 'Music player');
dock.innerHTML = `
  <div class="dock-info">
    <span class="dock-disc" aria-hidden="true"></span>
    <div><small class="dock-list"></small><strong class="dock-track"></strong></div>
  </div>
  <div class="dock-controls">
    <button class="dock-btn" data-act="prev" aria-label="Previous track">‹</button>
    <button class="dock-btn" data-act="next" aria-label="Next track">›</button>
    <a class="dock-btn link" href="#/playlists" aria-label="Open playlists">≡</a>
    <button class="dock-btn" data-act="close" aria-label="Hide player">×</button>
  </div>
  <div class="dock-embed"><div></div></div>`;
document.body.appendChild(dock);
dock.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'prev') player.prev();
  if (act === 'next') player.next();
  if (act === 'close') { state.controller?.pause(); dock.hidden = true; document.body.classList.remove('has-dock'); }
});

function renderDock() {
  if (state.index < 0) return;
  const pl = PLAYLISTS[state.list];
  const [title, artist] = pl.tracks[state.index];
  dock.querySelector('.dock-list').textContent = pl.short;
  dock.querySelector('.dock-track').textContent = `${title} · ${artist}`;
}

// Small launcher pill (bottom left) until the dock is in use
export function launcher() {
  const b = document.createElement('a');
  b.className = 'launcher';
  b.href = '#/playlists';
  b.innerHTML = `<span class="launcher-disc" aria-hidden="true"></span><span>Morning matcha<br><small>our playlist</small></span>`;
  document.body.appendChild(b);
  player.onChange(() => b.classList.toggle('gone', state.index >= 0));
}
