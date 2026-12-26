import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import nodemailer from 'nodemailer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
const port = Number(process.env.PORT || 10000);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 6, fileSize: 4 * 1024 * 1024, fields: 30, fieldSize: 8192, parts: 36 },
  fileFilter: (_req, file, cb) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? cb(null, true) : cb(new Error('Invalid image type')),
});
const contactLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Zu viele Anfragen. Bitte versuchen Sie es später erneut.' } });
const isAllowedImage = (buffer, mimetype) => {
  const jpeg = mimetype === 'image/jpeg' && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = mimetype === 'image/png' && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = mimetype === 'image/webp' && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
  return jpeg || png || webp;
};

app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"] } }, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
app.use(express.json({ limit: '100kb' }));
const dist = path.join(__dirname, '../dist');
const routes = new Set(['/','/leistungen','/thermenwartung','/reparatur','/notdienst','/hersteller','/ueber-uns','/kontakt','/terminanfrage','/stoerungsmeldung','/impressum','/datenschutz']);
app.use((req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method)) return next();
  const normalized = req.path.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  if (!routes.has(normalized)) return next();
  const query = req.originalUrl.slice(req.path.length);
  if (req.hostname === 'kerngas.at') return res.redirect(301, 'https://www.kerngas.at' + normalized + query);
  if (req.path !== normalized) return res.redirect(301, normalized + query);
  return res.sendFile(path.join(dist, normalized === '/' ? 'index.html' : normalized.slice(1) + '/index.html'));
});
app.use(express.static(dist, { index: false, redirect: false, setHeaders(res, file) {
  if (file.startsWith(path.join(dist, 'assets') + path.sep)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
} }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.post('/api/contact', contactLimiter, (req, res, next) => { if (req.get('sec-fetch-site') === 'cross-site' || (req.get('origin') && !['https://kerngas.at','https://www.kerngas.at', `https://${req.get('host')}`].includes(req.get('origin')))) return res.status(403).json({error:'Anfrage nicht erlaubt.'}); res.set('Cache-Control','no-store'); next(); }, upload.array('photos', 6), async (req, res) => {
  const body = req.body || {};
  if (Object.entries(body).some(([key,value]) => typeof value !== 'string' || value.length > (key === 'description' ? 5000 : 300) || (key !== 'description' && /[\r\n\x00]/.test(value)))) return res.status(400).json({error:'Ungültige Eingaben.'});
  const required = ['firstName', 'lastName', 'phone', 'email', 'service', 'description', 'street', 'houseNumber', 'zip', 'city'];
  if (required.some((field) => typeof body[field] !== 'string' || !body[field].trim()) || body.privacy !== 'on') {
    return res.status(400).json({ error: 'Bitte füllen Sie alle Pflichtfelder aus.' });
  }
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(body.email) || body.description.length > 5000) return res.status(400).json({ error: 'Bitte prüfen Sie E-Mail-Adresse und Beschreibung.' });
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.some((file) => !isAllowedImage(file.buffer, file.mimetype))) return res.status(400).json({ error: 'Mindestens eine Datei ist kein gültiges JPG, PNG oder WebP.' });
  const attachments = files.map((file) => ({ filename: file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_'), content: file.buffer, contentType: file.mimetype }));
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.CONTACT_EMAIL) return res.status(503).json({ error: 'E-Mail-Versand ist derzeit nicht eingerichtet.' });
  const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465, requireTLS: Number(process.env.SMTP_PORT) !== 465, connectionTimeout: 10000, socketTimeout: 30000, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  const address = `${body.street} ${body.houseNumber}${body.staircase ? `, Stiege ${body.staircase}` : ''}${body.door ? `, Tür ${body.door}` : ''}, ${body.zip} ${body.city}`;
  const text = [`${body.requestType || 'Anfrage'}`, '', `Name: ${body.firstName} ${body.lastName}`, `Telefon: ${body.phone}`, `E-Mail: ${body.email}`, `Leistung: ${body.service}`, `Adresse: ${address}`, `Hersteller: ${body.manufacturer || '-'}`, `Gerätetyp: ${body.deviceType || '-'}`, `Ausführung: ${body.deviceClass || '-'}`, `Geräteart: ${body.deviceKind || '-'}`, `Fehlercode: ${body.errorCode || '-'}`, `Gewünschter Termin: ${body.preferredDate || '-'}`, `Alternative: ${body.alternativeDate || '-'}`, '', 'Beschreibung:', body.description].join('\n');
  try {
    await transporter.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: process.env.CONTACT_EMAIL, replyTo: body.email, subject: `Neue ${body.requestType || 'Anfrage'} von ${body.firstName} ${body.lastName}`, text, attachments });
    // No automatic email to unverified third-party addresses.
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error('Mail delivery failed', error?.code || 'unknown');
    return res.status(502).json({ error: 'Die Nachricht konnte nicht versendet werden.' });
  }
});

app.use((req, res) => {
  if (['GET', 'HEAD'].includes(req.method) && req.accepts('html') && !req.path.startsWith('/api/')) return res.status(404).sendFile(path.join(dist, '404.html'));
  return res.status(404).send('Seite nicht gefunden');
});
app.use((err, _req, res, _next) => { if (err instanceof multer.MulterError || err.message === 'Invalid image type') return res.status(400).json({error:'Ungültiger Upload oder Dateigröße überschritten (max. 4 MB je Bild).'}); console.error('Request failed',err.code || 'unknown'); res.status(500).json({error:'Anfrage konnte nicht verarbeitet werden.'}); });
app.listen(port, '0.0.0.0', () => console.log(`kerngas server listening on ${port}`));

