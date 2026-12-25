// 원스토어 웹게임 SDK 연결 (onestore-web 브랜치 전용)
// 원스토어 앱 밖(일반 브라우저)에서는 아무 일도 하지 않고 게임이 그대로 실행된다.
import { createSDK } from "https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js";

const sdk = createSDK();

// 앱이 보내는 일시정지/재개를 게임이 이미 처리하는 화면 숨김 신호로 바꿔 준다.
function setHidden(hidden) {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  document.dispatchEvent(new Event("visibilitychange"));
}

// ---- 전면 광고 ----
// ID 가 비어 있으면 광고는 전혀 나오지 않는다. (콘솔: 수익화 > 인앱 광고 에서 발급)
const AD_ID = "";
const AD_GAP = 180000; // 광고 사이 최소 간격(3분). 게임을 켠 직후 3분도 광고가 없다.
let adLast = performance.now(), adBusy = false, adPaused = 0, adResumed = 0;
// 끊기는 순간에 부른다. 광고가 없거나 실패해도 항상 끝나서 게임이 이어진다.
async function showAd() {
  if (!AD_ID || adBusy || performance.now() - adLast < AD_GAP) return false;
  let timer = 0;
  try {
    if (!sdk.ads?.isSupported?.("interstitial")) return false;
    adBusy = true; adPaused = adResumed = 0;
    const t0 = performance.now();
    // 응답이 없을 때: 광고가 8초 안에 안 뜨거나, 닫힌 뒤 3초가 지나면 그냥 이어 간다.
    const guard = new Promise((done) => {
      timer = setInterval(() => {
        const now = performance.now();
        if ((!adPaused && now - t0 > 8000) || (adResumed && now - adResumed > 3000)) done({ status: "failed" });
      }, 250);
    });
    const r = await Promise.race([sdk.ads.showInterstitialAsync({ placementId: AD_ID }), guard]);
    if (r?.status === "completed" || adPaused) adLast = performance.now();
    return r?.status === "completed";
  } catch (e) {
    console.warn("광고 표시 실패", e?.reason, e?.message);
    return false;
  } finally { clearInterval(timer); adBusy = false; }
}

const loaded = document.readyState === "complete"
  ? Promise.resolve()
  : new Promise((done) => window.addEventListener("load", done, { once: true }));

try {
  const info = await sdk.initializeAsync();
  if (info && !info.err) {
    sdk.on("pause", () => { if (adBusy) { adPaused = performance.now(); adResumed = 0; } setHidden(true); });
    sdk.on("resume", () => { if (adBusy) adResumed = performance.now(); setHidden(false); });
    window.__storeAd = showAd; // 원스토어 앱 안에서만 생긴다
    sdk.setLoadingProgress(30);
    loaded.then(async () => {
      sdk.setLoadingProgress(100);
      await sdk.startGameAsync();
    }).catch((e) => console.warn("원스토어 SDK 시작 실패", e?.reason, e?.message));
  }
} catch (e) {
  console.warn("원스토어 SDK 연결 실패", e?.reason, e?.message);
}
