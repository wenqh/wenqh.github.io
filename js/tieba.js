// ==UserScript==
// @name         贴吧手机版
// @match        *://tieba.baidu.com/*
// @run-at       document-start
// ==/UserScript==

const css = new CSSStyleSheet();
css.replaceSync(`:root {
  /* 广告、登录推广、右侧栏、左侧返回按钮列、顶栏里用不到的 */
  .feed-ad-container, .ad-comment-content, .ad-pb-title-wrapper, .qrcode-login-card,
  .right-nav-bar, .frs-right-sidebar, .floating-buttons,
  .forum-head-container, .home-left .tb-home, .right-menu .add-post, .right-menu .menu-list { display: none !important }

  /* 滚动条 */
  * { scrollbar-width: none !important }
  *::-webkit-scrollbar { display: none !important }

  /* 铺满屏幕宽度 */
  body, .pc-main-page-layout, .content-container, .main-content, .top-bar-wrapper, .top-nav-bar,
  .container, .center-content, .frs-container, .head-pic-area, .head-pic-area .content, .frs-main-container, .left-container,
  .frs-feed-list, .virtual-list-item {
    width: 100% !important; min-width: 0 !important; max-width: none !important;
    margin-left: 0 !important; margin-right: 0 !important; box-sizing: border-box !important
  }
  .container, .frs-container, .head-pic-area, .frs-main-container { padding-left: 0 !important; padding-right: 0 !important }

  .pc-main-page-layout, .content-container { height: 100vh !important }
  .head-pic-area, .bottom-forum-info { padding-top: 0 !important }
  .pc-pb-box .center-content { padding: 12px 12px 0 !important }
  .pc-pb-title { min-width: 0 !important; width: auto !important }
  .reply-area.fixed-bottom { left: 0 !important; margin: 0 !important; transform: none !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box !important }

  /* 顶栏：菜单、搜索框、登录 */
  .top-nav-bar { padding: 0 56px 0 12px !important; gap: 12px }  /* 右边留给浏览器的 ⋮ 按钮 */
  .home-left, .right-menu { width: auto !important; min-width: 0 !important; margin: 0 !important; flex: none !important }
  .search-mid { flex: 1 !important; width: auto !important; min-width: 0 !important; margin: 0 !important }
  .search-mid { visibility: hidden }
  #goba { position: fixed; z-index: 2001; top: 10px; left: 48px; right: 148px }
  #goba input { width: 100%; height: 40px; padding: 0 16px; box-sizing: border-box; border: 1px solid #000; border-radius: 20px; background: #fff; color: #000; font-size: 16px; outline: none }
  #goba input::placeholder { color: #666 !important }
}`);
document.adoptedStyleSheets.push(css);

// 自己的搜索框，盖在贴吧那个（要登录才能用）上面：输入吧名回车进吧
addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('beforeend',
  '<form id="goba" action="/f" onsubmit="kw.value=kw.value.trim().replace(/(.)吧$/,`$1`)"><input type="hidden" name="ie" value="utf-8"><input name="kw" placeholder="输入吧名" autocomplete="off" enterkeyhint="go" required></form>'));
