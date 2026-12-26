// ==UserScript==
// @name         B站只听
// @match        *://www.bilibili.com/video/*
// @match        *://www.bilibili.com/list/*
// @match        *://www.bilibili.com/
// @match        *://www.bilibili.com/?*
// @match        *://search.bilibili.com/*
// @match        *://space.bilibili.com/*
// @run-at       document-start
// ==/UserScript==
// 首页、搜索页、个人主页：只调布局，两列视频。
// 视频页、连播页（/list/，UP 主的全部投稿等）：只留标题、点赞、收藏、评论、播放列表和推荐。
// 默认只听：不启动 B 站的播放器，只放音频流；看视频：用 B 站自己的播放器。记住上次用的是哪种，切换时网址带上 t（秒）接着放
const watch = localStorage.watch === '1';

// B 站播放器的入口永远是空的：播放器建不起来，视频流、弹幕都不会加载
if (!watch) Object.defineProperty(window, 'nano', { get() {}, set() {} });
else localStorage.b_miniplayer = 0;   // 往下滚时别缩成小窗

const css = new CSSStyleSheet();
css.replaceSync(`:root {
  .left-entry, .right-entry, .video-info-meta, .video-toolbar-right, .video-coin, .video-share-wrap,
  #v_desc, .video-tag-container, .video-resource-list, .up-panel-container, .video-pod-above-modules, .ad-report,
  .fixed-sidenav-storage, .video-note-sidebar-panel, .video-desc-container, #danmukuBox,
  .bili-header__banner, .bili-header__channel, .header-channel, .recommended-swipe, .feed-roll-btn, .palette-button-outer, .floor-single-card,
  .feed-card:not(:has(a[href*="/video/"])),
  #biliMainHeader, #bili-header-container, .search-button, .user-video-info, .watch-more, .side-buttons-container, #biliMainFooter { display: none !important }

  &, * { scrollbar-width: none !important }
  body, #app, .bili-header, .bili-header__bar, .center-search-container, .center-search__bar, #nav-searchform, #mirror-vdcon, .left-container, .right-container, .right-container-inner, .playlist-container--left, .playlist-container--right,
  .recommend-list-v1, .video-pod, .bili-feed4-layout, .search-input-wrap {
    width: 100% !important; min-width: 0 !important; max-width: none !important; margin: 0 !important; box-sizing: border-box !important
  }
  #mirror-vdcon { display: block !important; padding: ${watch ? 'calc(56.25vw + 93px)' : '95px'} 12px 24px !important }
  .left-container, .right-container, .right-container-inner, .playlist-container--left, .playlist-container--right { position: static !important; padding: 0 !important }
  .bili-header__bar { padding: 0 12px !important }
  #viewbox_report, .video-info-container { height: auto !important; padding: 12px 0 0 !important }
  .video-info-title { margin: 0 !important }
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

  /* 个人主页 */
  .space-home .aside, .upload-sidenav, .nav-bar__main-right, .message-btn { display: none !important }
  .upinfo, .nav-bar__main, .space-main, .space-home, .space-home .content, .space-upload, .upload-content { width: 100% !important; min-width: 0 !important; margin: 0 !important; box-sizing: border-box }
  .upinfo, .nav-bar__main, .space-main { padding: 0 12px !important }
  .upinfo__main { flex: 1; min-width: 0 }
  .upinfo-detail { min-width: 0; overflow: hidden }
  .nickname { white-space: nowrap }
  .space-follow-btn { width: 88px !important }
  .nav-bar, .nav-bar__main, .nav-bar__main-left, .section-wrap__header { height: auto !important }
  .nav-bar__main-left, .section-wrap__header, .video-header__top, .video-header__bottom .breadcrumb { flex-wrap: wrap; gap: 8px }
  .nav-bar__main-left { width: 100%; padding-bottom: 8px }
  .nav-tab { height: 48px !important }
  .nav-search { flex: 1 0 100%; margin: 0 !important }
  .nav-search-input { width: 100% !important; box-sizing: border-box }
  .radio-filter { margin: 0 !important }
  .space-main { margin-top: 12px !important }
  .upload-video-card, .upload-video-card > * { width: 100% !important; max-width: none !important }
  .space-main .items, .space-main .video-list { grid-template-columns: 1fr 1fr !important; gap: 12px !important }
  .vui_pagenation--btns { flex-wrap: wrap; justify-content: center; gap: 8px }

  /* 评论平时只露一条，点了变成盖住下面的浮层（.cmt），播放条和按钮还在上面 */
  body.cmt #commentapp { position: fixed; z-index: 1000; top: ${watch ? 'calc(56.25vw + 97px)' : '99px'}; bottom: 0; left: 0; right: 0; margin: 0 !important; padding: 12px; box-sizing: border-box; border: 1px solid #000; border-bottom: 0; border-radius: 16px 16px 0 0; background: #fff; overflow: hidden auto; overscroll-behavior: contain }
  #cmtx { position: fixed; z-index: 1001; top: ${watch ? 'calc(56.25vw + 105px)' : '107px'}; right: 12px; width: 36px; height: 36px; padding: 0; border: 0; background: #fff; color: #000; font-size: 20px }
  body:not(.cmt) #cmtx { display: none }
  body:not(.cmt) #commentapp { position: relative; height: 44px; margin: 12px 0 !important; padding: 6px 14px 0; box-sizing: border-box; border: 1px solid #000; border-radius: 22px; overflow: hidden; cursor: pointer }
  body:not(.cmt) #commentapp::after { content: '展开'; position: absolute; inset: 0; padding-right: 14px; line-height: 42px; text-align: right }   /* 盖住里面，点哪都是展开 */

  /* 固定在顶上：播放条或视频，下面一行按钮 */
  #listen { position: fixed; z-index: 1001; top: ${watch ? 'calc(56.25vw + 46px)' : 0}; left: 0; right: 0; padding: 4px 12px 8px; box-sizing: border-box;
    display: flex; flex-wrap: wrap; gap: 8px 6px; border-bottom: 1px solid #ccc; background: #fff }
  #listen audio { width: 100%; height: 40px }
  #listen button { flex: 1; height: 35px; padding: 0; border: 1px solid #000; border-radius: 18px; background: #fff; color: #000; font-size: 14px; white-space: nowrap }
  ${watch ? `#playerWrap { position: fixed !important; z-index: 1002; top: 0; left: 0; margin: 0 !important }
  #playerWrap, #bilibili-player { width: 100% !important; height: calc(56.25vw + 46px) !important; min-width: 0 !important }   /* 46px：视频下面的弹幕栏 */` : '#playerWrap { display: none !important }'}
}`);
document.adoptedStyleSheets.push(css);

// 评论组件内部（shadow DOM）：头像两边、每条上下少留空；操作按钮一行放得下，“回复”不折行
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
  #comment-area { width: calc(100% - 52px) !important }
  /* 往下翻时 B 站会把输入框搬出来固定在屏幕底部：让它留在原处 */
  .bili-comments-bottom-fixed-wrapper { position: static !important; width: auto !important }
  .bili-comments-bottom-fixed-wrapper > div { padding: 0 !important; border: 0 !important }
  #commentbox:not(:has(*)) { display: none !important }`);
const attach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (init) {
  const shadow = attach.call(this, init);
  if (/^bili-comment(-box|(s-header|-thread|-replies|-action-buttons)?-renderer)$/.test(this.localName)) queueMicrotask(() => shadow.adoptedStyleSheets.push(inner));
  return shadow;
};

const api = async path => {
  const j = await (await fetch('https://api.bilibili.com/x/' + path, { credentials: 'include' })).json();
  if (j.code) throw Error(j.message);
  return j.data;
};

// 网址里的视频编号：视频页在路径里，连播页在参数里（刚打开时可能还没有）
const list = location.pathname.startsWith('/list/');
const param = k => new URLSearchParams(location.search).get(k);
const vid = () => list ? param('bvid') : location.pathname.split('/')[2];

addEventListener('DOMContentLoaded', () => {
  if (!list && !location.pathname.startsWith('/video/')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="listen">${watch ? '' : '<audio controls></audio>'}
    <button>−15</button><button>+15</button><button>1x</button><button>${watch ? '只听' : '看视频'}</button><button>App</button></div><button id="cmtx">✕</button>`);
  const media = () => document.querySelector(watch ? '#playerWrap video' : '#listen audio');
  const [back, fwd, rate, mode, app] = document.querySelectorAll('#listen button');
  back.onclick = () => { media().currentTime -= 15; };
  fwd.onclick = () => { media().currentTime += 15; };
  const rates = [1, 1.25, 1.5, 2];
  rate.onclick = () => {
    const m = media(), r = rates[(rates.indexOf(m.playbackRate) + 1) % rates.length];
    m.defaultPlaybackRate = m.playbackRate = r;
    rate.textContent = r + 'x';
  };
  // 打开评论时加一条历史记录，按返回就是关掉它
  const sync = () => {
    document.body.classList.toggle('cmt', !!history.state?.cmt);
    document.querySelector('#commentapp').scrollTop = 0;
  };
  sync();   // 开着评论时刷新，接着开着
  addEventListener('popstate', sync);
  addEventListener('click', e => {
    if (e.target.id !== 'commentapp' || history.state?.cmt) return;
    history.pushState({ ...history.state, cmt: 1 }, '');
    sync();
  });
  cmtx.onclick = () => history.state?.cmt ? history.back() : sync();
  mode.onclick = () => {
    if (history.state?.cmt) {   // 先关评论，免得多留一条记录
      addEventListener('popstate', mode.onclick, { once: true });
      return history.back();
    }
    localStorage.watch = watch ? 0 : 1;
    const u = new URL(location.href);
    u.searchParams.set('t', Math.floor(media()?.currentTime || 0));
    location.replace(u);   // 不留历史记录，返回一次就回到上一页
  };
  app.onclick = () => {
    media()?.pause();
    location.href = 'bilibili://video/' + vid();
  };
  if (watch) return;

  const audio = media();
  let now = '', last = 0, pages = [];
  const load = async () => {
    const id = vid(), p = param('p') || 1;
    if (!id || now === id + p) return;
    now = id + p;
    audio.pause();
    const key = /^av/i.test(id) ? 'aid=' + id.slice(2) : 'bvid=' + id;
    const v = await api('web-interface/view?' + key);
    pages = v.pages;
    const cid = (pages[p - 1] || pages[0]).cid;
    const streams = (await api(`player/playurl?${key}&cid=${cid}&fnval=16`)).dash.audio;
    if (now !== id + p) return;   // 等的时候又换了视频
    audio.src = (streams.find(a => a.id === 30232) || streams[0]).baseUrl;   // 30232：约 100kbps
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
  load().then(() => { audio.currentTime = param('t') || 0; });
  navigation.addEventListener('currententrychange', load);
  // 放完接着放列表里的下一个
  audio.onended = () => document.querySelector(
    `.video-pod__item.active, .video-pod__item[data-key="${vid()}"], .action-list-item-wrap[data-key="${vid()}"]`)?.nextElementSibling?.click();

  // 切视频：没有播放器，B 站自己切不动。同一个视频的选集只换网址里的 p（上面会跟着换声音），别的视频直接打开
  addEventListener('click', e => {
    const item = e.target.closest('.video-pod__item, .action-list-item-wrap'), key = item?.dataset.key;
    const p = pages.findIndex(x => x.cid == key) + 1;
    if (p) return history.pushState({ ...history.state, cmt: 0 }, '', '?p=' + p);
    const url = item ? /^BV/.test(key) && (list ? '?sort_field=' + (param('sort_field') || '') + '&bvid=' : '/video/') + key : e.target.closest('.rec-list > *, .next-play, .recommend-video-card')?.querySelector('a[href*="/video/"]')?.href;
    if (!url) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.href = url;
  }, true);
});
