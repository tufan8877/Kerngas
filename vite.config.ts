import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'kerngas-static-seo',
    apply: 'build',
    closeBundle() {
      const dir = resolve('dist');
      const template = readFileSync(resolve(dir, 'index.html'), 'utf8');
      const pages: Record<string, [string, string]> = {
        '/': ['Thermenwartung, Reparatur & Gasgeräteservice Wien', 'KERNGAS: Wartung, Reparatur und Hilfe bei Störungen an Gasthermen und Heizkesseln in Wien und Umgebung.'],
        '/leistungen': ['Gasgeräteservice Wien & Umgebung – Wartung, Reparatur & Stördienst', 'Thermenwartung, Gasthermenreparatur, Fehlerdiagnose und Heizkesselservice in Wien und Umgebung.'],
        '/thermenwartung': ['Thermenwartung Wien & Umgebung – Gasthermen & Heizkessel', 'Thermenwartung in Wien und Umgebung für Heizwert- und Brennwertgeräte. Servicetermin bei KERNGAS anfragen.'],
        '/reparatur': ['Thermenreparatur Wien & Umgebung – Gastherme reparieren', 'Fehlerdiagnose bei Gasthermen, Heizkesseln, Heizungs- und Warmwasserproblemen in Wien und Umgebung.'],
        '/notdienst': ['Stördienst Wien & Umgebung – Heizung & Warmwasser', 'Hilfe bei Heizungsausfall, Warmwasserausfall und Fehlercodes nach Verfügbarkeit.'],
        '/hersteller': ['Vaillant, Junkers, Baxi & weitere Marken – Thermenservice Wien', 'Serviceanfragen für Vaillant, Junkers, Bosch, Wolf, Buderus, Baxi, Saunier Duval und Nordgas.'],
        '/ueber-uns': ['Über uns', 'Ihr Ansprechpartner für Gasgeräte-Kundendienst in Wien und Umgebung.'],
        '/kontakt': ['Kontakt', 'Kontakt zu KERNGAS per Telefon, E-Mail und WhatsApp.'],
        '/terminanfrage': ['Terminanfrage', 'Servicetermin in Wien und Umgebung anfragen.'],
        '/stoerungsmeldung': ['Störungsmeldung', 'Gerätestörung bei KERNGAS melden.'],
        '/impressum': ['Impressum', 'Anbieterinformationen zu KERNGAS in Wien.'],
        '/datenschutz': ['Datenschutz', 'Informationen zum Datenschutz bei KERNGAS.']
      };
      const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      for (const [path, [title, description]] of Object.entries(pages)) {
        const url = 'https://kerngas.at' + path;
        const fullTitle = esc(title + ' | KERNGAS');
        const schema = {'@context':'https://schema.org','@type':'WebPage',name:title,url,description,inLanguage:'de-AT',isPartOf:{'@type':'WebSite',name:'KERNGAS',url:'https://kerngas.at/'}};
        const html = template.replace(/<title>.*?<\/title>/s, '<title>'+fullTitle+'</title>')
          .replace(/(<meta name="description" content=")[^"]*"/, '$1'+esc(description)+'"')
          .replace(/(<meta property="og:title" content=")[^"]*"/, '$1'+fullTitle+'"')
          .replace(/(<meta property="og:description" content=")[^"]*"/, '$1'+esc(description)+'"')
          .replace('</head>', '<link rel="canonical" href="'+url+'"><meta property="og:url" content="'+url+'"><script type="application/ld+json">'+JSON.stringify(schema)+'</script></head>');
        const target = resolve(dir, '.' + path);
        mkdirSync(target, {recursive:true});
        writeFileSync(resolve(target,'index.html'),html);
      }
    }
  }],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
