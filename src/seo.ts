export const SITE_URL = 'https://www.kerngas.at';
const logo = SITE_URL + '/images/Kerngas-Logo_mit_rotem_Flammenemblem.png';
const businessId = SITE_URL + '/#business';

type Page = { title: string; description: string; label: string; service?: string };
export const pages: Record<string, Page> = {
  '/': { title: 'Thermenwartung & Gasthermenservice Wien', description: 'KERNGAS: Thermenwartung, Reparatur und Stördienst für Gasthermen und Heizkessel in Wien und Umgebung. Jetzt persönlichen Servicetermin anfragen.', label: 'Startseite' },
  '/leistungen': { title: 'Gasgeräteservice Wien & Umgebung – Leistungen', description: 'Thermenwartung, Gasthermenreparatur, Fehlerdiagnose und Heizkesselservice in Wien und Umgebung. Informieren Sie sich über unsere Leistungen.', label: 'Leistungen' },
  '/thermenwartung': { title: 'Thermenwartung Wien & Umgebung – Gasthermen & Heizkessel', description: 'Thermenwartung in Wien und Umgebung für Heizwert- und Brennwertgeräte. Erfahren Sie mehr zum Wartungsablauf und fragen Sie einen Servicetermin an.', label: 'Thermenwartung', service: 'Thermenwartung und Heizkesselwartung' },
  '/reparatur': { title: 'Gasthermenreparatur Wien & Umgebung', description: 'Fehlerdiagnose und Reparatur von Gasthermen und Heizkesseln in Wien und Umgebung bei Störungen von Heizung oder Warmwasser.', label: 'Reparatur', service: 'Gasthermenreparatur und Fehlerdiagnose' },
  '/notdienst': { title: 'Gasthermen-Stördienst Wien & Umgebung', description: 'Hilfe bei Heizungs- und Warmwasserausfall sowie Fehlercodes an Gasgeräten in Wien und Umgebung. Einsatz nach Verfügbarkeit anfragen.', label: 'Stördienst', service: 'Gasgeräte-Stördienst' },
  '/hersteller': { title: 'Vaillant, Junkers & weitere Marken – Thermenservice Wien', description: 'Gasgeräteservice in Wien und Umgebung für Vaillant, Junkers, Bosch, Wolf, Buderus, Baxi, Saunier Duval und Nordgas.', label: 'Hersteller' },
  '/ueber-uns': { title: 'Über KERNGAS – Gasgeräte-Kundendienst Wien', description: 'Lernen Sie KERNGAS kennen: Ihr persönlicher Ansprechpartner für Gasgeräte-Kundendienst in Wien und Umgebung.', label: 'Über uns' },
  '/kontakt': { title: 'Kontakt – Gasgeräteservice Wien & Umgebung', description: 'Kontaktieren Sie KERNGAS per Telefon, E-Mail oder WhatsApp für Fragen zu Ihrem Gasgerät und Serviceanfragen in Wien und Umgebung.', label: 'Kontakt' },
  '/terminanfrage': { title: 'Servicetermin anfragen – Wien & Umgebung', description: 'Fragen Sie einen Termin für Thermenwartung, Reparatur oder Gasgeräteservice in Wien und Umgebung online bei KERNGAS an.', label: 'Terminanfrage' },
  '/stoerungsmeldung': { title: 'Gasthermen-Störung melden – Wien & Umgebung', description: 'Melden Sie eine Störung an Ihrer Gastherme oder Heizung in Wien und Umgebung mit Gerätedaten und Fehlerbeschreibung online.', label: 'Störung melden' },
  '/impressum': { title: 'Impressum', description: 'Anbieterinformationen und Kontaktdaten von KERNGAS in Wien.', label: 'Impressum' },
  '/datenschutz': { title: 'Datenschutz', description: 'Informationen zum Datenschutz und zur Verarbeitung personenbezogener Daten bei KERNGAS.', label: 'Datenschutz' },
};
export const normalizePath = (path: string) => path.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
export function getSeo(path: string) {
  path = normalizePath(path);
  const known = Object.prototype.hasOwnProperty.call(pages, path);
  const page = known ? pages[path] : { title: 'Seite nicht gefunden', description: 'Diese Seite ist nicht verfügbar.', label: '404' };
  const title = page.title + ' | KERNGAS';
  const url = known ? SITE_URL + path : '';
  const websiteId = SITE_URL + '/#website';
  const business = {
    '@type': 'LocalBusiness', '@id': businessId, name: 'KERNGAS', url: SITE_URL + '/',
    logo, telephone: '+436766166646', email: 'office@kerngas.at',
    description: 'Gasgeräte-Kundendienst für Wartung, Reparatur und Stördienst in Wien und Umgebung.',
    areaServed: 'Wien und Umgebung',
  };
  const graph: Record<string, unknown>[] = [
    business,
    { '@type': 'WebSite', '@id': websiteId, name: 'KERNGAS', url: SITE_URL + '/', inLanguage: 'de-AT', publisher: { '@id': businessId } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description: page.description, inLanguage: 'de-AT', isPartOf: { '@id': websiteId }, about: { '@id': businessId }, ...(path !== '/' ? { breadcrumb: { '@id': url + '#breadcrumb' } } : {}) },
  ];
  if (path !== '/') graph.push({ '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Startseite', item: SITE_URL + '/' },
    { '@type': 'ListItem', position: 2, name: page.label, item: url },
  ] });
  if ('service' in page && page.service) graph.push({ '@type': 'Service', '@id': url + '#service', name: page.service, serviceType: page.service, url, provider: { '@id': businessId }, areaServed: 'Wien und Umgebung' });
  return { title, description: page.description, url, logo, known, schema: known ? { '@context': 'https://schema.org', '@graph': graph } : null };
}
