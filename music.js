// Opt-in background music: "Show Me How" by Men I Trust, streamed through the
// band's own SoundCloud upload with SoundCloud's official embed player.
// Nothing loads or plays until the visitor clicks the pill.

const TRACK = 'https://soundcloud.com/men-i-trust/men-i-trust-show-me-how';
const SPOTIFY_SEARCH = 'https://open.spotify.com/search/Show%20Me%20How%20Men%20I%20Trust';

export function music() {
  const pill = document.createElement('div');
  pill.className = 'music';
  pill.innerHTML = `
    <div class="music-panel" hidden>
      <div class="music-head">
        <span>Now steeping</span>
        <button class="icon-btn small" data-close aria-label="Hide player">×</button>
      </div>
      <div class="music-frame"></div>
      <p class="small">Via the band’s SoundCloud. Also on <a href="${SPOTIFY_SEARCH}" target="_blank" rel="noopener">Spotify</a>.</p>
    </div>
    <button class="music-btn" aria-expanded="false" aria-label="Play Show Me How by Men I Trust">
      <span class="vinyl" aria-hidden="true"></span>
      <span class="music-label"><strong>Show Me How</strong><span>Men I Trust</span></span>
      <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
    </button>`;
  document.body.appendChild(pill);

  const btn = pill.querySelector('.music-btn');
  const panel = pill.querySelector('.music-panel');
  let widget = null;

  const setPlaying = (on) => pill.classList.toggle('playing', on);

  async function loadWidget() {
    const src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(TRACK)}&color=%23177400&auto_play=true&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false`;
    pill.querySelector('.music-frame').innerHTML =
      `<iframe title="Show Me How by Men I Trust on SoundCloud" width="100%" height="120" scrolling="no" frameborder="no" allow="autoplay" src="${src}"></iframe>`;
    try {
      if (!window.SC) await new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
      });
      widget = window.SC.Widget(pill.querySelector('iframe'));
      widget.bind(window.SC.Widget.Events.PLAY, () => setPlaying(true));
      widget.bind(window.SC.Widget.Events.PAUSE, () => setPlaying(false));
      widget.bind(window.SC.Widget.Events.FINISH, () => setPlaying(false));
    } catch { /* the embedded player still works on its own */ }
  }

  btn.addEventListener('click', async () => {
    const opening = panel.hidden;
    if (!widget && !pill.querySelector('iframe')) { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); await loadWidget(); return; }
    if (opening) { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    if (widget) widget.toggle();
  });
  pill.querySelector('[data-close]').addEventListener('click', () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); });
}
