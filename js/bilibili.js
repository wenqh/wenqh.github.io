// ==UserScript==
// @name         B站只听
// @match        *://www.bilibili.com/video/*
// @match        *://www.bilibili.com/
// @match        *://www.bilibili.com/?*
// @match        *://search.bilibili.com/*
// @run-at       document-start
// ==/UserScript==
// 首页、搜索页：只调布局，两列视频。
// 视频页：只留标题、点赞、收藏、评论、播放列表和推荐。
// 默认只听：不启动 B 站的播放器，只放音频流；网址带 video=1 是看视频：用 B 站自己的播放器。两种切换时带上 t（秒）接着放
const query = new URLSearchParams(location.search), watch = query.has('video');

// B 站播放器的入口永远是空的：播放器建不起来，视频流、弹幕都不会加载
if (!watch) Object.defineProperty(window, 'nano', { get() {}, set() {} });
else localStorage.setItem('b_miniplayer', 0);   // 往下滚时别缩成小窗

const css = new CSSStyleSheet();
css.replaceSync(`:root {
  .left-entry, .right-entry, .video-info-meta, .video-toolbar-right, .video-coin, .video-share-wrap,
  #v_desc, .video-tag-container, .video-resource-list, .up-panel-container, .video-pod-above-modules, .ad-report,
  .fixed-sidenav-storage, .video-note-sidebar-panel,
  .bili-header__banner, .bili-header__channel, .header-channel, .recommended-swipe, .feed-roll-btn, .palette-button-outer, .floor-single-card,
  .feed-card:not(:has(a[href*="/video/"])),
  #biliMainHeader, #bili-header-container, .search-button, .user-video-info, .watch-more, .side-buttons-container, #biliMainFooter { display: none !important }

  &, * { scrollbar-width: none !important }
  body, #app, .bili-header, .bili-header__bar, .center-search-container, .center-search__bar, #nav-searchform, #mirror-vdcon, .left-container, .right-container, .right-container-inner,
  .recommend-list-v1, .video-pod, .bili-feed4-layout, .search-input-wrap {
    width: 100% !important; min-width: 0 !important; max-width: none !important; margin: 0 !important; box-sizing: border-box !important
  }
  #mirror-vdcon { display: block !important; padding: ${watch ? 'calc(56.25vw + 52px)' : '100px'} 12px 24px !important }
  .left-container, .right-container, .right-container-inner { position: static !important }
  .bili-header__bar { padding: 0 12px !important }
  #viewbox_report { height: auto !important; padding: 12px 0 0 !important }
  .video-title { white-space: normal !important; height: auto !important }

  /* 首页、搜索页：两列视频 */
  .bili-feed4 .bili-header { height: 64px !important; min-height: 0 !important }
  .feed2 .container { grid-template-columns: 1fr 1fr !important; gap: 16px 12px !important; padding: 12px !important }
  .feed2 .container > * { margin: 0 !important; min-width: 0 }
  .i_wrapper { padding: 0 12px !important }
  .search-header .search-input { padding: 0 12px }
  .search-input-el { flex: 1; min-width: 0; margin: 0 36px 0 0 !important }   /* 右边留给 × */
  .search-input-wrap .clear-icon { right: 12px !important }
  .vui_tabs--navbar, .conditions-order { overflow-x: auto }
  .video-list { margin: 0 -6px !important }
  .video-list > * { flex: 0 0 50% !important; max-width: 50% !important; padding: 0 6px !important; box-sizing: border-box }
  .bili-video-card__stats { overflow: hidden }
  .vui_pagenation--btns { flex-wrap: wrap; justify-content: center; gap: 8px }

  /* 默认显示列表、推荐，评论只露一条标题，点了展开（.cmt），这时只剩标题（一行）和评论 */
  body.cmt .right-container, body.cmt .video-toolbar-container { display: none !important }
  body.cmt .video-title { white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis }
  body.cmt #commentapp { margin-top: 12px !important; overflow-x: clip }   /* 超宽的东西会把手机页面撑大，固定的顶栏就跟着滚走了 */
  body:not(.cmt) #commentapp { position: relative; height: 44px; margin: 12px 0 !important; padding: 6px 14px 0; box-sizing: border-box; border: 1px solid #000; border-radius: 22px; overflow: hidden; cursor: pointer }
  body:not(.cmt) #commentapp::after { content: '展开'; position: absolute; inset: 0; padding-right: 14px; line-height: 42px; text-align: right }   /* 盖住里面，点哪都是展开 */

  /* 固定在顶上：播放条或视频，下面一行按钮 */
  #listen { position: fixed; z-index: 1001; top: ${watch ? '56.25vw' : 0}; left: 0; right: 0; padding: 4px 12px 8px; box-sizing: border-box;
    display: flex; flex-wrap: wrap; gap: 8px 6px; border-bottom: 1px solid #ccc; background: #fff }
  #listen audio { width: 100%; height: 40px }
  #listen button { flex: 1; height: 40px; padding: 0; border: 1px solid #000; border-radius: 20px; background: #fff; color: #000; font-size: 15px; white-space: nowrap }
  ${watch ? `#playerWrap { position: fixed !important; z-index: 1002; top: 0; left: 0; margin: 0 !important }
  #playerWrap, #bilibili-player { width: 100% !important; height: 56.25vw !important; min-width: 0 !important }
  .bpx-player-sending-area { display: none !important }
  .bpx-player-video-area { height: 100% !important }` : '#playerWrap { display: none !important }'}
}`);
document.adoptedStyleSheets.push(css);

// 评论组件内部（shadow DOM）：头像两边、每条上下少留空；操作按钮一行放得下，“回复”不折行；关掉往上划时弹出来的回复框
const inner = new CSSStyleSheet();
inner.replaceSync(`
  :host(bili-comment-renderer) #body { padding: 10px 0 0 52px !important }
  :host(bili-comment-renderer) #user-avatar { top: 10px !important }
  :host(bili-comment-renderer) #ornament { top: -5px !important }
  :host(bili-comment-action-buttons-renderer) { white-space: nowrap }
  #expander { padding-left: 52px !important }
  #div { margin-left: 52px !important; padding-bottom: 6px !important }
  #like, #dislike, #reply { margin-left: 12px !important; flex-shrink: 0 }
  #more { margin-right: 0 !important }
  #user-avatar { left: 0 !important }
  div#user-avatar { width: 52px !important; justify-content: flex-start !important }
  #comment-area { width: calc(100% - 52px) !important }`);
const attach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (init) {
  const shadow = attach.call(this, init);
  if (this.localName === 'bili-comments') this.setAttribute('fixed-comment-box', 'false');
  if (/^bili-comment(-box|(s-header|-thread|-replies|-action-buttons)?-renderer)$/.test(this.localName)) queueMicrotask(() => shadow.adoptedStyleSheets.push(inner));
  return shadow;
};

const api = async path => {
  const j = await (await fetch('https://api.bilibili.com/x/' + path, { credentials: 'include' })).json();
  if (j.code) throw Error(j.message);
  return j.data;
};

const vid = () => location.pathname.split('/')[2];   // 网址里的视频编号

addEventListener('DOMContentLoaded', () => {
  if (!location.pathname.startsWith('/video/')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="listen">${watch ? '' : '<audio controls></audio>'}
    <button>−15</button><button>+15</button><button>1x</button><button>评论</button><button>${watch ? '只听' : '看视频'}</button><button>App</button></div>`);
  const media = () => document.querySelector(watch ? '#playerWrap video' : '#listen audio');
  const [back, fwd, rate, tab, mode, app] = document.querySelectorAll('#listen button');
  back.onclick = () => { media().currentTime -= 15; };
  fwd.onclick = () => { media().currentTime += 15; };
  const rates = [1, 1.25, 1.5, 2];
  rate.onclick = () => {
    const m = media(), r = rates[(rates.indexOf(m.playbackRate) + 1) % rates.length];
    m.defaultPlaybackRate = m.playbackRate = r;
    rate.textContent = r + 'x';
  };
  tab.onclick = () => {
    tab.textContent = document.body.classList.toggle('cmt') ? '列表' : '评论';
    scrollTo({ top: 0, behavior: 'instant' });
  };
  addEventListener('click', e => {
    if (e.target.id === 'commentapp') tab.click();
  });
  mode.onclick = () => {
    const u = new URL(location.href);
    u.searchParams.set('t', Math.floor(media()?.currentTime || 0));
    watch ? u.searchParams.delete('video') : u.searchParams.set('video', 1);
    location.href = u;
  };
  app.onclick = () => {
    media()?.pause();
    location.href = 'bilibili://video/' + vid();
  };
  if (watch) return;

  const audio = media();
  let now = '', last = 0, pages = [];
  const load = async () => {
    const id = vid(), p = new URLSearchParams(location.search).get('p') || 1;
    if (now === id + p) return;
    now = id + p;
    audio.pause();
    const key = /^av/i.test(id) ? 'aid=' + id.slice(2) : 'bvid=' + id;
    const v = await api('web-interface/view?' + key);
    pages = v.pages;
    const cid = (pages[p - 1] || pages[0]).cid;
    const list = (await api(`player/playurl?${key}&cid=${cid}&fnval=16`)).dash.audio;
    if (now !== id + p) return;   // 等的时候又换了视频
    audio.src = (list.find(a => a.id === 30232) || list[0]).baseUrl;   // 30232：约 100kbps
    audio.play().catch(() => {});   // 不让自动播放就等手点
  };
  // 声音地址约两小时过期：出错就重新取一次，从原来的位置接着放
  audio.onerror = async () => {
    if (Date.now() - last < 10000) return;
    last = Date.now();
    const t = audio.currentTime;
    now = '';
    await load();
    audio.currentTime = t;
  };
  load().then(() => { audio.currentTime = query.get('t') || 0; });
  navigation.addEventListener('currententrychange', load);
  // 放完接着放列表里的下一个
  audio.onended = () => document.querySelector(
    `.video-pod__item.active, .video-pod__item[data-key="${vid()}"]`)?.nextElementSibling?.click();

  // 切视频：没有播放器，B 站自己切不动。同一个视频的选集只换网址里的 p（上面会跟着换声音），别的视频直接打开
  addEventListener('click', e => {
    const item = e.target.closest('.video-pod__item'), key = item?.dataset.key;
    const p = pages.findIndex(x => x.cid == key) + 1;
    if (p) return history.pushState(history.state, '', '?p=' + p);
    const url = item ? /^BV/.test(key) && '/video/' + key : e.target.closest('.rec-list > *, .next-play')?.querySelector('a[href*="/video/"]')?.href;
    if (!url) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.href = url;
  }, true);
});
