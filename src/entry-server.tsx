import { renderToString } from 'react-dom/server';
import App from './App';
export { pages, getSeo, SITE_URL } from './seo';
export function render(path: string) {
  return renderToString(<App path={path} />);
}
