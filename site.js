(() => {
  const paths = { en: "", ja: "ja/", "zh-Hans": "zh-hans/", "zh-Hant": "zh-hant/", ko: "ko/", es: "es/", fr: "fr/", de: "de/" };
  const choices = new Set(Object.values(paths));
  const language = document.documentElement.lang;
  const select = document.getElementById("language");
  const languageKey = "tsuzuki-site-language";
  const faqHashes = new Set(["#faq-ai-memory", "#faq-window-image", "#faq-status-icons", "#faq-sensitive-information", "#faq-name"]);
  const publicHost = location.hostname === "tsuzuki-app.github.io";
  const home = new URL(".", document.currentScript.src);
  const urlFor = path => new URL(path, home);
  select.addEventListener("change", () => {
    if (!choices.has(select.value)) return;
    const next = Object.keys(paths).find(key => paths[key] === select.value);
    try { localStorage.setItem(languageKey, next); } catch {}
    const url = urlFor(select.value);
    url.search = location.search;
    if (faqHashes.has(location.hash)) url.hash = location.hash;
    location.href = url;
  });
  if (publicHost && location.pathname === "/") {
    let preferred;
    try {
      const saved = localStorage.getItem(languageKey);
      if (Object.hasOwn(paths, saved)) preferred = saved;
    } catch {}
    if (!preferred) for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
      const [lang, ...parts] = (tag || "").toLowerCase().replaceAll("_", "-").split("-");
      if (lang === "zh") {
        preferred = parts.some(part => ["hant", "tw", "hk", "mo"].includes(part)) ? "zh-Hant" : "zh-Hans";
        break;
      }
      if (Object.hasOwn(paths, lang)) { preferred = lang; break; }
    }
    if (preferred && preferred !== "en") {
      const url = urlFor(paths[preferred]);
      url.search = location.search;
      url.hash = location.hash;
      location.replace(url);
      return;
    }
  }
  function reveal() {
    if (!faqHashes.has(location.hash)) return;
    const item = document.getElementById(location.hash.slice(1));
    if (item) item.open = true;
  }
  reveal();
  window.addEventListener("hashchange", reveal);
  for (const hash of faqHashes) for (const link of document.querySelectorAll('a[href="' + hash + '"]')) {
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const item = document.getElementById(hash.slice(1));
      item.open = true;
      requestAnimationFrame(() => item.querySelector("summary").focus({preventScroll:true}));
    });
  }
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const mobile = navigator.userAgentData?.mobile === true ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (/Mac/i.test(platform) && navigator.maxTouchPoints > 1);
  const os = !mobile && /Mac/i.test(platform) ? "mac" : !mobile && /Win/i.test(platform) ? "windows" : null;
  const notice = document.getElementById("mobile");
  notice.hidden = !mobile;
  const track = (event, data) => { if (publicHost) window.umami?.track(event, data); };
  function clickAndMiddleClick(link, fn) {
    link.addEventListener("click", fn);
    link.addEventListener("auxclick", event => { if (event.button === 1) fn(); });
  }
  for (const group of document.querySelectorAll("[data-download-placement]")) {
    if (os) group.prepend(group.querySelector('[data-os="' + os + '"]'));
    for (const link of group.querySelectorAll("[data-os]")) {
      link.classList.toggle("secondary", link.dataset.os !== os);
      if (mobile && group.dataset.downloadPlacement === "hero") link.setAttribute("aria-describedby", notice.id);
      clickAndMiddleClick(link, () => track(link.dataset.os === "mac" ? "mac_download_click" : "windows_download_click", { placement: group.dataset.downloadPlacement }));
    }
  }
  const demoVideos = {
    windows: { ja: "Xr6vN71dZTA", en: "JYXFrpKWxng" },
    mac: { ja: "RH78o4xRVYk", en: "ODTkrVWxIlU" }
  };
  const demoOs = os || "windows";
  const demoId = demoVideos[demoOs][language === "ja" ? "ja" : "en"];
  for (const link of document.querySelectorAll("[data-demo-video]")) {
    link.href = "https://www.youtube.com/watch?v=" + demoId;
    clickAndMiddleClick(link, () => track("youtube_demo_click", { language, os: demoOs }));
  }
  for (const link of document.querySelectorAll("[data-share]")) {
    clickAndMiddleClick(link, () => track("share_click", { service: link.dataset.share }));
  }
  const latestRelease = document.querySelector("[data-latest-release]");
  if (latestRelease) {
    fetch("https://api.github.com/repos/tsuzuki-app/tsuzuki/releases/latest")
      .then(response => response.ok ? response.json() : null)
      .then(release => {
        const version = release?.tag_name;
        if (typeof version === "string" && /^v?\d+\.\d+\.\d+$/.test(version)) {
          latestRelease.append(" · ", version);
          if (typeof release.published_at === "string") {
            const date = new Date(release.published_at);
            if (Number.isFinite(date.getTime())) {
              const time = document.createElement("time");
              time.dateTime = release.published_at;
              time.textContent = new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(date);
              latestRelease.append(" · ", time);
            }
          }
        }
      })
      .catch(() => {}); // Keep the existing release link if GitHub is unavailable.
  }
  const websiteId = document.querySelector('meta[name="umami-website-id"]').content.trim();
  if (publicHost && websiteId) {
    const tracker = document.createElement("script");
    tracker.src = "https://cloud.umami.is/script.js";
    tracker.dataset.websiteId = websiteId;
    tracker.dataset.excludeSearch = "true";
    tracker.dataset.excludeHash = "true";
    tracker.dataset.doNotTrack = "true";
    document.head.append(tracker);
  }
})();
