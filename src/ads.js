import { syphaxCount } from './syphax-stats.js';
import { Capacitor } from '@capacitor/core';
import { t } from './i18n.js';
import { getPro } from './store.js';

// Google's official TEST ad units: they never generate revenue and are safe to click.
// Replace with your own AdMob IDs before publishing.
const TEST = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712'
};

const native = Capacitor.isNativePlatform();
let admob = null, ready = false, bannerShown = false, wanted = false, bannerH = 0, modalHidden = false;
// the banner is hidden while a window (dialog, sheet) is open: it never covers its buttons
const anyModal = () => !!document.querySelector('.modal-back, .busy, .fake-inter');
new MutationObserver(() => {
  if (!native || !ready || !bannerShown) return;
  const open = anyModal();
  if (open && !modalHidden) { modalHidden = true; admob.hideBanner().catch(() => { }); }
  else if (!open && modalHidden) { modalHidden = false; if (wanted) admob.resumeBanner().catch(() => { }); }
}).observe(document.body, { childList: true });
const setAdSpace = (h) => { document.documentElement.style.setProperty('--ad', (h || 0) + 'px'); document.body.classList.toggle('ad-on', !!h); };

async function adsAllowed() { return !(await getPro()); }

export async function initAds() {
  if (!native || ready) return;
  try {
    admob = (await import('@capacitor-community/admob')).AdMob;
    await admob.initialize({ initializeForTesting: true });
    admob.addListener('bannerAdSizeChanged', (info) => { if (info && info.height) bannerH = info.height; if (wanted) setAdSpace((bannerH || 60) + 6); });
    ready = true;
  } catch (e) { console.warn('ads', e); }
}

/** banner at the bottom of the home screen */
export async function showBanner(container) {
  wanted = true;
  if (!(await adsAllowed())) { hideBanner(); return; }
  if (native) {
    await initAds(); if (!ready || !wanted) return;
    try {
      if (!bannerShown) await admob.showBanner({ adId: TEST.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: true });
      else if (!anyModal()) await admob.resumeBanner();
      bannerShown = true;
      if (!wanted) { await admob.hideBanner(); return; } // the user left the home screen meanwhile
      setAdSpace((bannerH || 60) + 6);
      container && container.classList.add('with-ad');
    } catch (e) { console.warn('banner', e); }
  } else if (container && wanted) {
    // web / iPhone: simulated test banner
    const el = document.createElement('div');
    el.className = 'fake-ad';
    el.innerHTML = `<span class="ad-tag">${t('ad')}</span><b>Paraph</b> · Test ad banner`;
    container.appendChild(el);
    container.classList.add('with-ad'); setAdSpace(56);
  }
}

export async function hideBanner() {
  wanted = false; setAdSpace(0);
  if (native && ready && bannerShown) { try { await admob.hideBanner(); } catch { } }
  document.querySelectorAll('.fake-ad').forEach(e => e.remove());
}

export async function removeBannerForPro() {
  wanted = false; setAdSpace(0);
  if (native && ready && bannerShown) { try { await admob.removeBanner(); } catch { } bannerShown = false; }
  document.querySelectorAll('.fake-ad').forEach(e => e.remove());
}

let interReady = false;
/** load the full-screen ad in advance (when a document is opened) so that it shows at once after saving */
export async function prepareInterstitial() {
  if (!native || !(await adsAllowed())) return;
  try { await initAds(); if (!ready) return; await admob.prepareInterstitial({ adId: TEST.interstitial, isTesting: true }); interReady = true; } catch (e) { interReady = false; console.warn('prepare interstitial', e); }
}
/** full-screen ad, shown after a document is saved */
export async function showInterstitial() {
  if (!(await adsAllowed())) return;
  if (native) {
    await initAds();
    if (ready) {
      try {
        if (!interReady) await prepareInterstitial();
        interReady = false;
        await admob.showInterstitial();
        syphaxCount('ads');
        prepareInterstitial(); // next one ready in advance
        return;
      } catch (e) { console.warn('interstitial', e); interReady = false; }
    }
    // no AdMob ad available (no network, no fill…): our own full-screen promotion instead
  }
  await new Promise(resolve => {
    const back = document.createElement('div');
    back.className = 'fake-inter';
    back.innerHTML = `<div class="fi-box"><span class="ad-tag">${t('ad')}</span>
      <div class="fi-art">Paraph Pro</div><p>Test interstitial ad</p><button class="btn ghost fi-close" disabled>5</button></div>`;
    document.body.appendChild(back);
    const btn = back.querySelector('.fi-close');
    let n = 5;
    const iv = setInterval(() => { n--; if (n > 0) btn.textContent = n; else { clearInterval(iv); btn.disabled = false; btn.textContent = '✕'; } }, 1000);
    btn.onclick = () => { back.remove(); resolve(); };
  });
}
