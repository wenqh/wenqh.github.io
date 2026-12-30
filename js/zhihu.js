// ==UserScript==
// @name        知乎
// @name:zh-CN  知乎桌面版适配移动端
// @description Use full-featured desktop web zhihu on your phone.
// @description:zh-CN 在你的手机上使用全功能的知乎桌面网页版。
// @namespace   https://greasyfork.org/users/197529 //https://greasyfork.org/zh-CN/scripts/546526-zhihu-desktop-on-mobile
// @version     0.3
// @author      wqh
// @license     Unlicense
// @match       *://*.zhihu.com/*
// @run-at      document-start
// ==/UserScript==

(function () {
    const CSS = `
        @media (orientation: portrait) {
        :root { /* document-start 插入的样式排在最前面，包一层提高优先级 */
            &[data-theme="light"] body {color: #000}/* 浅色模式正文纯黑（知乎默认是深灰 #191b1f），深色模式不受影响 */
            a:hover {color: inherit !important}
			
            /* 知乎自己的布局变量：整页宽、主栏宽都撑满；本样式排在最前面，不加 !important 会被知乎后面的盖掉 */
            --app-width: 100% !important;
            --container-width: 100% !important;
            --container-main-column-width: 100% !important;

            header.AppHeader, .SearchTabs {
                overflow-x: auto;
            }
            header.AppHeader, .SearchTabs, .ContentItem-actions {
                scrollbar-width: none;
            }
            /* 变量管不到的：宽度写死的，或者还有内边距的 */
            header.AppHeader,
            .Topstory-container,
            .Topstory-mainColumn,
            .Question-mainColumn,
            .QuestionPage > div,
            .Search-container,
            .SearchMain,
            .Profile-main,
            .Profile-mainColumn,
            .ProfileHeader {
                width: 100%;
                min-width: 100%;
                padding: 0;
                margin: 0;
            }
            .Card.ViewAll {
                width: 100%;
            }
            /* 专栏文章 */
            .Post-content {
                --container-padding-x: 0px;
            }
            /* 不要的：各页侧栏、文章的浮动目录、广告 */
            .Topstory-mainColumn + *,
            .Profile-mainColumn + *,
            .SearchMain + *,
            .Question-sideColumn,
            .Post-content .Catalog,
            .pc-article-answer-big-img,
            .Pc-word-new {
                display: none;
            }
            .Search-container .List-item,
            .Question-mainColumn .List-item,
            .Profile-mainColumn .List-item,
            .Topstory-mainColumn .TopstoryItem,
            .QuestionAnswer-content {
                padding: 4px 4px 8px;
            }
            .ContentItem-actions {
                padding: 4px 0 0 0;
                margin: 0;
                overflow-x: auto;
                overflow-y: hidden;
            }
            .ContentItem-actions > * {
                margin: 0 8px 0 0;
            }
            

            /* 搜索框位置 */
            .SearchTabs-actions {
                order: 9;
            }
            /* 问题页 */
            .QuestionHeader {
                min-width: 100%;
            }
            .QuestionHeader-main {
                width: 100%; padding-left: 4px;
            }
            .AuthorInfo-badgeText {
                width: auto !important;
            }
            
            /* 评论模态框 纵向全屏
            div:has(> div > .Modal-content) {
                width: 100%;
                max-height: 100%;
                height: 100%;
            }
			.Modal-content > div > div > div:last-child {
				outline: 2px solid #000;
				outline-offset: -12px;
			}
			.Modal-content > div > :last-child, .Modal-content > div > :first-child {
                display: none;
            }
			*/
			
			/* 评论模态框 */
			.CommentListModal {width: 100%}
			/*.Modal-content .Avatar + div div {max-height: 30px; overflow-y: hidden;}*/
			.Modal-content > div > div:last-child {display: none;} 

			.WriteArea > :first-child { display: none } /*想法*/

            .css-kt4t4n {margin: 0; display: none} /*写评论*/

            /*.Modal-content > div > div:nth-child(2) > :last-child {border: 10px solid #eaeaea; margin1: 4px}*/ /* 评论加边框 */
            /*.css-5ym188 {background-color: inherit;} 模态框灰背景*/
			.Card.ViewAll {padding: 0 10px}
			
			/*评论看完了标记
			.Modal-content div:empty:first-child {
				border-top: 2px dotted #000;
				height: 10px;
			}
			*/
			.Modal-content [data-id] + div:empty {
				height: 1px;
				margin: 16px 0;
				background: #000;
			}
			
			/* 模态框去动画灰 */
			.CommentListModal {
				opacity: 1 !important;
				transform: none !important;
				transition: none !important;
				animation: none !important;
			}
			
			
			.QuestionHeader-Comment {order: -1}/* 问题标题评论 */
            .QuestionMainAction.ViewAll-QuestionMainAction { border: 1px solid black; border-radius: 999px; }/* 查看全部回答 */

            /* 下面的类名是随机的，失效了再换 */
            /* 专栏文章侧栏（用 :has 找会晚生效，加载时闪一下） */
            .Post-content .css-1ni4jcm {
                display: none;
            }
            /* 浏览历史 */
            .css-8gasvh, .css-9511cm {
                width: 100%;
                padding: 0;
                margin: 0;
            }
            .css-8gasvh > * + * { /* 侧栏；加载时左栏是另一个类名，所以按外层找 */
                display: none;
            }
        }
        }
    `;
    const el = document.createElement('style');
    el.textContent = CSS;
    document.documentElement.appendChild(el);


	document.addEventListener('DOMContentLoaded', () => {
        const mo = new MutationObserver(() => {
            const div = document.body.lastElementChild;
            if (div && div.querySelector('.Modal-content')) {
                console.log('打开了');
                if (location.hash !== '#modal' && location.hash !== '#modal2') {
                    location.hash = '#modal';
                }
            }
        });
        mo.observe(document.body, { childList: true });
    });

    // 情况二：点击了 .Button.Button--secondary 且文字是“查看全部 N 条回复”（N 不固定）。
    // MutationObserver 监听不到，所以这里单独补一个 hash。
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.Modal-content .Button.Button--secondary');
        if (btn && /查看全部\s*\d+\s*条回复/.test(btn.textContent)) {
            if (location.hash === '#modal') location.hash = "#modal2";
        }
    });

    let lastHash;
    window.addEventListener('hashchange', () => {
        if (location.hash === '' || lastHash === '#modal2') {
            // 优先点第一个；找不到就退回点“关闭”按钮（用 || 短路取第一个存在的）
            (document.querySelector('.Modal-content > div:nth-child(2) > div > div > div')
                || document.querySelector('button[aria-label="关闭"]')
            )?.click();
        }
        lastHash = location.hash;
    });
})();
