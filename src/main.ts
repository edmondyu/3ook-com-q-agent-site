import './analytics';
import './shell.css';
import './titles/q-agent/theme.css';
import title from './titles/q-agent/title.json';
import booksTsv from './titles/q-agent/books.tsv?raw';
import stickers from '../public/titles/q-agent/stickers/stickers.json';
import { renderSVG } from 'uqr';
import { IC, svg, shelfSvg } from './icons';

type Sticker = { file: string; name: string; emoji: string };
type Tab = 'stickers' | 'intro' | 'books';

const root = import.meta.env.BASE_URL;
const base = `${root}titles/${title.slug}`;
const app = document.getElementById('app')!;

const books = booksTsv.trim().split('\n').map(l => {
  const [id, vol, full] = l.split('\t');
  const name = full.replace(/^Q版特工\s*(合冊 Volume [\d-]+：|\d+[：\s]*)/, '').trim();
  return { id, vol, name };
}).sort((a, b) => parseInt(a.vol) - parseInt(b.vol));
const omnibus = books.filter(b => b.vol.includes('-'));
const singles = books.filter(b => !b.vol.includes('-'));

// Library CTA runs until the end of libraryOpenUntil (HK time); afterwards it becomes a plain "read on 3ook" link.
const libraryOpen = Date.now() < new Date(`${title.libraryOpenUntil}T23:59:59+08:00`).getTime();
const utm = (url: string) => `${url}${url.includes('?') ? '&' : '?'}utm_source=q-agent-site&utm_medium=website&utm_campaign=${title.campaign}`;
// Books stay readable through libraryOpenUntil (HK) and come down in the early hours of the next day.
const off = new Date(`${title.libraryOpenUntil}T12:00:00+08:00`); off.setUTCDate(off.getUTCDate() + 1);
const [mm, dd] = [off.getUTCMonth() + 1, off.getUTCDate()];
const deadline = `${mm} 月 ${dd} 日凌晨下架`;
const brand = `<img class="qa-3ook" src="${root}brand/3ook.svg" alt="3ook.com" />`;
const ctaHref = libraryOpen ? utm('https://3ook.com/plus') : utm(title.seriesSearch);
const bookHref = (id: string) => utm(`https://3ook.com/library/${id}`);

const tabs: [Tab, string, string | null, string | null][] = [
  ['stickers', '貼紙', IC.stickerO, IC.sticker],
  ['intro', '介紹', IC.introO, IC.intro],
  ['books', '書目', null, null],
];

function chrome(): string {
  return `
  <header class="qa-sticky" id="sticky" aria-hidden="true">
    <img class="qa-sticky__logo" src="${base}/art/logo.webp" alt="" />
    <div class="qa-sticky__text">
      <div class="qa-sticky__title">${libraryOpen ? `《${title.name}》限時暢讀` : `《${title.name}》全套 44 集`}</div>
      ${libraryOpen ? `<div class="qa-sticky__date">${deadline}</div>` : ''}
    </div>
    <a class="btn btn--on-dark btn--sm" href="${ctaHref}">${brand}${libraryOpen ? '成為圖書館會員' : '去讀'}</a>
  </header>
  <section class="qa-banner"><div class="qa-banner__inner">
    <img class="qa-banner__hero" src="${base}/art/hero-q46.webp" alt="" />
    <div class="qa-banner__text">
      <p class="qa-banner__name">《${title.name}》</p>
      <p class="qa-banner__byline">${title.author} 著・${title.publisher}</p>
      ${libraryOpen ? `
      <h1 class="qa-banner__title">全套 44 集<br><em>限時</em>暢讀</h1>
      <p class="qa-banner__sub">全套收錄在<br>3ook.com 圖書館</p>
      <span class="qa-deadline">${deadline}</span><br>
      <a class="btn btn--on-dark qa-banner__cta" id="cta" href="${ctaHref}">${brand}成為圖書館會員${svg(IC.arrow)}</a>` : `
      <h1 class="qa-banner__title">全套 44 集</h1>
      <a class="btn btn--on-dark qa-banner__cta" id="cta" href="${ctaHref}">${brand}在 3ook.com 讀${svg(IC.arrow)}</a>`}
    </div>
    <img class="qa-banner__logo" src="${base}/art/logo.webp" alt="${title.name}" />
  </div></section>
  <main class="page" id="page"></main>
  <nav class="tabbar"><div class="tabbar__pill" id="tabs"></div></nav>
  ${helpDialog('wa-help', '如何加入 WhatsApp 貼紙', `
    <ol class="qa-steps t-sm">
      <li>按「加入 WhatsApp」，會打開 3ook.com App</li>
      <li>未安裝 App 的話，會先前往 <a href="${utm('https://3ook.com/app')}" target="_blank" rel="noopener">App Store／Google Play</a>；安裝後返回此頁再按一次</li>
      <li>WhatsApp 會問是否加入貼紙，按「加入」</li>
    </ol>
    <div class="qa-qr"><img class="qa-qr__code" src="${waQR}" alt="加入 WhatsApp 貼紙的 QR code" /><p class="t-xs">用電腦看？用手機掃描這個 QR code。</p></div>
    ${waButton}`)}
  ${helpDialog('signal-help', '如何加入 Signal 貼紙', `
    <p class="qa-steps t-sm" style="padding:0">Signal 會打開，按「安裝」，整套貼紙就加好。</p>
    ${signalButton}`)}`;
}

// WhatsApp only takes animated packs from an app, so the button hands the pack to the 3ook.com app:
// the link opens the app (or its store page when missing), and the app adds the pack without any sticker UI.
// Desktop readers get a QR code to scan with their phone.
const wa = utm(`https://3ook.com/account?sticker_whatsapp=${title.sticker.whatsappPack}`);
const waButton = `<a class="btn btn--block" href="${wa}">${svg(IC.sticker)}加入 WhatsApp</a>`;
const { signalPack } = title.sticker;
const signalButton = signalPack
  ? `<a class="btn btn--block" href="${signalPack}">一按加入整套</a>`
  : '<span class="btn btn--ghost btn--block btn--disabled">一按加入整套（準備中）</span>';
const waQR = `data:image/svg+xml,${encodeURIComponent(renderSVG(wa, { border: 2 }))}`;

function helpDialog(id: string, heading: string, body: string): string {
  return `
  <dialog class="dialog" id="${id}" aria-labelledby="${id}-title"><div class="dialog__body">
    <form class="dialog__head" method="dialog">
      <h2 class="dialog__title" id="${id}-title">${heading}</h2>
      <button class="btn btn--plain btn--icon" aria-label="關閉">${svg(IC.close)}</button>
    </form>${body}
  </div></dialog>`;
}
const helpButton = (id: string) => `<button class="btn btn--ghost btn--xs" type="button" data-open-help="${id}">使用說明</button>`;

function stickersTab(): string {
  const st = stickers as Sticker[];
  return `
    <section class="section">
      <div class="section__head"><h2 class="t-h2 qa-h" style="margin:0">阿Wing 貼紙</h2><span class="t-xs">${st.length} 張・免費・會動</span></div>
      <div class="qa-get-row">
        <div class="card qa-get">
          <div class="qa-get__head"><span class="qa-get__badge wa">WhatsApp</span>${helpButton('wa-help')}</div>
          ${waButton}
        </div>
        <div class="card qa-get">
          <div class="qa-get__head"><span class="qa-get__badge signal">Signal</span>${helpButton('signal-help')}</div>
          ${signalButton}
        </div>
      </div>
    </section>
    <section class="section" style="padding-top:16px">
      <div class="qa-grid" style="gap:10px">
        ${st.map(s => `
        <figure class="card qa-sticker" style="margin:0">
          <div class="qa-sticker__img"><img src="${base}/stickers/${s.file}" alt="${s.name}" loading="lazy" /></div>
          <figcaption class="qa-sticker__name">${s.name}</figcaption>
        </figure>`).join('')}
      </div>
    </section>`;
}

// Facts checked against the EPUB text.
function introTab(): string {
  return `
    <section class="section">
      <div class="qa-agent">
        <img src="${base}/art/hero-7-9.webp" alt="" />
        <h3>阿Wing</h3>
        <p>戴眼鏡、喜歡讀詩，每天早上必飲一盒紙包奶。</p>
        <span class="tag">特工</span><span class="tag">讀詩</span><span class="tag">紙包奶</span>
      </div>
      <blockquote class="qa-quote">「比張達明英俊，較黎明遜色少許。」<cite>—— 阿Wing 說自己的樣貌</cite></blockquote>
      <div class="qa-stats">
        <div class="qa-stat"><b>1998</b><span>第 1 集出版</span></div>
        <div class="qa-stat"><b>44</b><span>集全套</span></div>
        <div class="qa-stat"><b>20+</b><span>年任務</span></div>
      </div>
    </section>
    <section class="section">
      <h2 class="t-h2 qa-h" style="margin:0 0 8px">阿Wing 是誰？</h2>
      <p class="t-body">《Q版特工》第 1 集在 1998 年出版。梁科慶說，最初的靈感部分來自 007。第一個任務，阿Wing 扮成送外賣的夥計，把一塊化石放進印着「鴻記茶餐廳」的膠袋，站在海底隧道口等巴士。</p>
    </section>
    <section class="section">
      <h2 class="t-h2 qa-h" style="margin:0 0 8px">去過的地方</h2>
      <p class="t-body">二十多年來，阿Wing 到過百慕達三角、北韓、太空站，也在元朗的密林被殺手追殺，在便利店當大夜班臥底。</p>
    </section>
    <section class="section">
      <h2 class="t-h2 qa-h" style="margin:0 0 8px">借到「甩皮甩骨」的一套書</h2>
      <p class="t-body">梁科慶在合訂本的總序裏記下：有一段日子，一至二十集成為絕版書；學校圖書館的老師告訴他，許多舊書「甩皮甩骨」，補無可補。梁科慶在香港公共圖書館工作了二十五年；第 29 集《暗域狙擊》獲香港中文文學雙年獎（兒童少年文學組）。</p>
    </section>
    <div class="qa-endcta">
      <p>頭 12 集是四本合冊<br>從合冊 Volume 1–3 開始</p>
      <a class="btn" href="${bookHref(omnibus[0].id)}">開始閱讀${svg(IC.arrow)}</a>
    </div>`;
}

function booksTab(): string {
  const book = (b: typeof books[number]) => `
    <a class="book" href="${bookHref(b.id)}">
      <div style="position:relative"><img class="book__cover" src="${base}/covers/v${b.vol}.webp" alt="" loading="lazy" /><span class="qa-vol">${b.vol.replace('-', '–')}</span></div>
      <div class="book__title">${b.name}</div>
    </a>`;
  const head = (label: string, note: string) =>
    `<div class="qa-shelf-head"><span class="t-sm" style="font-weight:600;color:var(--ui-text-highlighted)">${label}</span><span class="t-xs">${note}</span></div>`;
  return `
    <section class="section">
      <div class="section__head"><h2 class="t-h2 qa-h" style="margin:0">全套 44 集</h2>${libraryOpen ? `<span class="pill">限時暢讀・${mm}/${dd} 凌晨下架</span>` : ''}</div>
      ${head('合冊', `第 1–12 集・${omnibus.length} 本`)}
      <div class="qa-grid qa-grid--2">${omnibus.map(book).join('')}</div>
      ${head('單行本', `第 ${singles[0].vol}–${singles[singles.length - 1].vol} 集・${singles.length} 本`)}
      <div class="qa-grid">${singles.map(book).join('')}</div>
    </section>`;
}

function currentTab(): Tab {
  const t = location.hash.slice(1) as Tab;
  return tabs.some(([k]) => k === t) ? t : 'stickers';
}

function renderTab() {
  const tab = currentTab();
  document.getElementById('tabs')!.innerHTML = tabs.map(([k, label, o, f]) =>
    `<a class="tabbar__item" href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${o ? svg(k === tab ? f! : o) : shelfSvg}${label}</a>`).join('');
  document.getElementById('page')!.innerHTML = tab === 'stickers' ? stickersTab() : tab === 'intro' ? introTab() : booksTab();
  window.scrollTo(0, 0);
}


app.innerHTML = chrome();

// Sticky CTA: on once the banner's CTA has scrolled off the top.
const sticky = document.getElementById('sticky')!;
new IntersectionObserver(([e]) => {
  const on = !e.isIntersecting && e.boundingClientRect.top < 0;
  sticky.classList.toggle('is-on', on);
  sticky.setAttribute('aria-hidden', String(!on));
}).observe(document.getElementById('cta')!);

// The help button is re-rendered with the tab, so its click is caught here.
document.addEventListener('click', (e) => {
  const target = e.target as Element;
  const opener = target.closest<HTMLElement>('[data-open-help]');
  if (opener) (document.getElementById(opener.dataset.openHelp!) as HTMLDialogElement).showModal();
  // A dialog has no padding of its own, so a click on it alone is a click on the backdrop.
  else if (target instanceof HTMLDialogElement) target.close();
});

window.addEventListener('hashchange', renderTab);
renderTab();
