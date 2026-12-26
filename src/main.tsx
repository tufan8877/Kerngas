import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import { getSeo, normalizePath } from './seo';
import './index.css';

const path = normalizePath(window.location.pathname);
const root = document.getElementById('root')!;
const seo = getSeo(path);
// A hosting fallback can serve the wrong HTML. Fix metadata as a safeguard,
// while preferring the correct statically generated page on every request.
document.title = seo.title;
function setTag(selector: string, tag: string, attributes: Record<string, string>) {
  let element = document.head.querySelector(selector);
  if (!element) { element = document.createElement(tag); document.head.appendChild(element); }
  Object.entries(attributes).forEach(([name, value]) => element!.setAttribute(name, value));
  return element;
}
setTag('meta[name="description"]', 'meta', { name: 'description', content: seo.description });
setTag('meta[property="og:title"]', 'meta', { property: 'og:title', content: seo.title });
setTag('meta[property="og:description"]', 'meta', { property: 'og:description', content: seo.description });
if (seo.known) {
  setTag('link[rel="canonical"]', 'link', { rel: 'canonical', href: seo.url });
  setTag('meta[property="og:url"]', 'meta', { property: 'og:url', content: seo.url });
  document.head.querySelector('meta[name="robots"]')?.remove();
  setTag('script#page-schema', 'script', { id: 'page-schema', type: 'application/ld+json' }).textContent = JSON.stringify(seo.schema);
} else {
  for (const selector of ['link[rel="canonical"]', 'meta[property="og:url"]', 'script#page-schema']) document.head.querySelector(selector)?.remove();
  setTag('meta[name="robots"]', 'meta', { name: 'robots', content: 'noindex,follow' });
}
const app = <StrictMode><App path={path} /></StrictMode>;
if (root.dataset.prerenderPath === path && root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
