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
  let html = template;
  html = replaceOnce(html, /<html lang="[^"]*">/, `<html lang="${language}" data-root="${root}">`);
  html = replaceOnce(html, /href="favicon\.ico"/, `href="${root}favicon.ico"`);
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeText(title)}</title>`);
  html = replaceOnce(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeAttribute(description)}">`);
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">\n${alternates}`);
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeAttribute(title)}">`);
  html = replaceOnce(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeAttribute(description)}">`);
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">\n<meta property="og:locale" content="${ogLocale}">`);
  html = replaceOnce(html, /<script type="application\/ld\+json">(.*?)<\/script>/, (_, json) => {
    const data = JSON.parse(json);
    Object.assign(data, { description, url, inLanguage: language });
    return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
  });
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
