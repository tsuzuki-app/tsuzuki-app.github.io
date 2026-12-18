// Builds one static page per language from template.html.
// Run from the repository root: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const site = "https://tsuzuki-app.github.io/";
const languages = {
  en: { path: "", hreflang: "en", ogLocale: "en_US" },
  ja: { path: "ja/", hreflang: "ja", ogLocale: "ja_JP" },
  "zh-Hans": { path: "zh-hans/", hreflang: "zh-Hans", ogLocale: "zh_CN" },
  "zh-Hant": { path: "zh-hant/", hreflang: "zh-Hant", ogLocale: "zh_TW" },
  ko: { path: "ko/", hreflang: "ko", ogLocale: "ko_KR" },
  es: { path: "es/", hreflang: "es", ogLocale: "es_ES" },
  fr: { path: "fr/", hreflang: "fr", ogLocale: "fr_FR" },
  de: { path: "de/", hreflang: "de", ogLocale: "de_DE" }
};

const template = readFileSync("template.html", "utf8");
const copySource = template.match(/const copy = (\{[\s\S]*?\n\});/)?.[1];
if (!copySource) throw new Error("copy object not found in template.html");
const copy = runInNewContext(`(${copySource})`);

const escapeText = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const escapeAttribute = text => escapeText(text).replaceAll('"', "&quot;");
function replaceOnce(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`pattern not found: ${pattern}`);
  return html.replace(pattern, replacement);
}

// Words for the social preview image's alt text; the image itself is social-preview-<path>.png
// (English keeps social-preview.png).
const imageAlt = {
  en: title => `The three-dot Tsuzuki logo and the words “${title}”`,
  ja: title => `Tsuzukiの3つの点のロゴと「${title}」の文字`,
  "zh-Hans": title => `Tsuzuki 的三点标志和文字“${title}”`,
  "zh-Hant": title => `Tsuzuki 的三點標誌和文字「${title}」`,
  ko: title => `Tsuzuki의 점 세 개 로고와 “${title}” 문구`,
  es: title => `El logotipo de tres puntos de Tsuzuki y las palabras «${title}»`,
  fr: title => `Le logo à trois points de Tsuzuki et les mots « ${title} »`,
  de: title => `Das Tsuzuki-Logo mit drei Punkten und die Worte „${title}“`
};

// Social previews name the desktop platforms without changing the on-page copy.
const socialPrefix = {
  en: "AI autocomplete for Windows and Mac. ",
  ja: "Windows・Mac向けのAI文章補完。",
  "zh-Hans": "适用于 Windows 和 Mac 的 AI 文本补全。",
  "zh-Hant": "適用於 Windows 和 Mac 的 AI 文字補全。",
  ko: "Windows 및 Mac용 AI 문장 자동 완성. ",
  es: "Autocompletado con IA para Windows y Mac. ",
  fr: "Complétion de texte par IA pour Windows et Mac. ",
  de: "KI-Textvervollständigung für Windows und Mac. "
};

const alternates = [
  ...Object.values(languages).map(({ path, hreflang }) => `<link rel="alternate" hreflang="${hreflang}" href="${site}${path}">`),
  `<link rel="alternate" hreflang="x-default" href="${site}">`
].join("\n");

for (const [language, { path, ogLocale }] of Object.entries(languages)) {
  const text = copy[language];
  const url = site + path;
  const root = path ? "../" : "";
  const title = "Tsuzuki — " + text.title.replace("\n", " ");
  const description = text.lead;
  if (!text.seoTitle || !text.seoDescription) throw new Error(`Missing search metadata for ${language}`);
  const seoTitle = "Tsuzuki — " + text.seoTitle;
  const image = site + (path ? `social-preview-${path.slice(0, -1)}.png` : "social-preview.png");
  const alt = imageAlt[language](text.title.replace("\n", " "));
  let html = template;
  html = replaceOnce(html, /<html lang="[^"]*">/, `<html lang="${language}" data-root="${root}">`);
  html = replaceOnce(html, /href="favicon\.ico"/, `href="${root}favicon.ico"`);
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeText(seoTitle)}</title>`);
  html = replaceOnce(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeAttribute(text.seoDescription)}">`);
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">\n${alternates}`);
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeAttribute(title)}">`);
  html = replaceOnce(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeAttribute(socialPrefix[language] + description)}">`);
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">\n<meta property="og:locale" content="${ogLocale}">`);
  html = replaceOnce(html, /<script type="application\/ld\+json">(.*?)<\/script>/, (_, json) => {
    const data = JSON.parse(json);
    Object.assign(data, { description, url, image, inLanguage: language });
    return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
  });
  // Japanese visitors get the Japanese feedback form; everyone else gets the English one.
  if (language === "ja") html = replaceOnce(html, /id="feedback-link" href="[^"]*"/, 'id="feedback-link" href="https://forms.gle/wm5Wn9DQ79EznDEQ6"');
  // The X account posts in Japanese only, so only the Japanese page links to it.
  html = replaceOnce(html, /<!-- x-link -->/, language === "ja" ? '<a href="https://x.com/tsuzuki_app">X (@tsuzuki_app)</a>' : "");
  html = replaceOnce(html, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${image}">`);
  html = replaceOnce(html, /<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${escapeAttribute(alt)}">`);
  html = html.replace(/<option value="([^"]+)" lang="([^"]+)"( selected)?>/g, (_, value, lang) =>
    `<option value="${value}" lang="${lang}"${value === language ? " selected" : ""}>`);
  html = html.replace(/(<(\w+)[^>]*?data-copy="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (all, open, tag, key, close) => {
    if (!(key in text)) throw new Error(`${language} is missing ${key}`);
    return open + escapeText(text[key].replace("\n", " ")) + close;
  });
  mkdirSync(path || ".", { recursive: true });
  writeFileSync(path + "index.html", html);
}

const urls = Object.values(languages).map(({ path }) => `  <url>
    <loc>${site}${path}</loc>
${alternates.split("\n").map(line => "    " + line.replace("<link ", "<xhtml:link ").replace(/>$/, " />")).join("\n")}
  </url>`).join("\n");
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`);
console.log(`Built ${Object.keys(languages).length} pages and sitemap.xml`);
