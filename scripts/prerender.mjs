import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pages, getSeo, SITE_URL, render } from '../.ssg/entry-server.js';
const dist = resolve('dist');
const template = readFileSync(resolve(dist, 'index.html'), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function pageHtml(path) {
  const seo = getSeo(path);
  const rendered = render(path);
  const head = [
    seo.known ? '<link rel="canonical" href="' + esc(seo.url) + '">' : '<meta name="robots" content="noindex,follow">',
    seo.known ? '<meta property="og:url" content="' + esc(seo.url) + '">' : '',
    '<meta property="og:locale" content="de_AT">',
    seo.schema ? '<script id="page-schema" type="application/ld+json">' + JSON.stringify(seo.schema).replace(/</g, '\\u003c') + '</script>' : '',
  ].join('\n');
  return template
    .replace(/<title>.*?<\/title>/s, () => '<title>' + esc(seo.title) + '</title>')
    .replace(/(<meta name="description" content=")[^"]*"/, (_, prefix) => prefix + esc(seo.description) + '"')
    .replace(/(<meta property="og:title" content=")[^"]*"/, (_, prefix) => prefix + esc(seo.title) + '"')
    .replace(/(<meta property="og:description" content=")[^"]*"/, (_, prefix) => prefix + esc(seo.description) + '"')
    .replace('</head>', () => head + '\n</head>')
    .replace('<div id="root"></div>', () => '<div id="root" data-prerender-path="' + esc(path) + '">' + rendered + '</div>');
}
for (const path of Object.keys(pages)) {
  const html = pageHtml(path);
  if ((html.match(/<h1(?:\s|>)/g) || []).length !== 1) throw new Error('Expected exactly one H1: ' + path);
  const target = resolve(dist, '.' + path);
  mkdirSync(target, { recursive: true });
  writeFileSync(resolve(target, 'index.html'), html);
  // Clean-URL static hosts may look for /page.html rather than /page/index.html.
  if(path !== '/') writeFileSync(resolve(dist, '.' + path + '.html'), html);
}
writeFileSync(resolve(dist, '404.html'), pageHtml('/404'));
writeFileSync(resolve(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + SITE_URL + '/sitemap.xml\n');
writeFileSync(resolve(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + Object.keys(pages).map(path => '  <url><loc>' + esc(SITE_URL + path) + '</loc></url>').join('\n') + '\n</urlset>\n');
rmSync(resolve('.ssg'), { recursive: true, force: true });
console.log('Prerendered ' + Object.keys(pages).length + ' pages and a noindex 404 page.');
