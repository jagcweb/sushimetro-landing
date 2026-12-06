// «Tu año en sushi» (/wrapped/): conecta la página con la cuenta de Google de
// Sushimetro, calcula el resumen del año con las visitas de esa cuenta (en el
// navegador: no se envía ni se guarda nada) y abre la historia. Sin sesión se
// puede ver un ejemplo con datos inventados.
//
// Solo abre en diciembre (con la hora del navegador) y enseña el año en curso;
// con ?anio=2025 se puede ver otro (de 2020 en adelante). Del 1 de enero al 30
// de noviembre dice que se ha cerrado y que vuelve el 1 de diciembre, sin cargar
// la sesión ni el ejemplo.

import { computeWrapped, getWrappedYear, isWrappedOpen, rankingFromCounts } from './resumen.js';
import { buildDemoHistory, DEMO_PROFILE } from './ejemplo.js';
import { openStory, ticketHtml } from './historia.js';
import { lang, setLang, t, translateCookieBanner, translatePage } from './i18n.js';

const now = new Date();
const open = isWrappedOpen(now);
const year = open ? pickYear() : getWrappedYear(now);

const $ = (selector) => document.querySelector(selector);
const panel = $('#panel');
const aviso = $('.wr-aviso');
const cuenta = $('.wr-cuenta');

let fb = null; // el módulo de Firebase, cuando ha cargado
let user = null; // usuario con sesión iniciada (o null)
let state = 'cargando';
let ready = null; // { uid, stats, name, level, ranking } cuando hay resumen
let token = 0; // descarta lecturas de una sesión que ya no es la actual
let openAfterLogin = false;
let demo = null;

function pickYear() {
  const param = new URLSearchParams(location.search).get('anio');
  if (param && /^\d{4}$/.test(param)) {
    const value = Number(param);
    if (value >= 2020 && value <= now.getFullYear()) return value;
  }
  return getWrappedYear(now);
}

const timeout = (ms) =>
  new Promise((_, reject) =>
    setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), ms)
  );

const demoStats = () => demo || (demo = computeWrapped(buildDemoHistory(year, now), year, now));

// ─── Página ───

document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(year);
});
document.querySelectorAll('[data-next-year]').forEach((el) => {
  el.textContent = String(year + 1);
});
// En inglés, los textos fijos del HTML (que está en español).
translatePage({ year, otherYear: year - 1, nextYear: year + 1 });
document.title = t('Tu {year} en sushi | Sushimetro', { year });
document.querySelectorAll('[data-accion="idioma"]').forEach((el) => {
  el.setAttribute('aria-pressed', String(el.dataset.lang === lang));
});
// El aviso de cookies lo pinta /assets/consentimiento.js después de este módulo.
document.addEventListener('DOMContentLoaded', translateCookieBanner);

// Vista previa: la cuenta del ejemplo, con las cifras borrosas.
const teaser = $('[data-teaser]');
if (teaser) teaser.innerHTML = ticketHtml(demoStats(), {});

function setState(next) {
  const active = document.activeElement;
  state = next;
  panel.querySelectorAll('[data-estado]').forEach((el) => {
    el.hidden = el.dataset.estado !== next;
  });
  cuenta.hidden = !(user && (next === 'listo' || next === 'vacio' || next === 'error'));
  // Si el botón que tenía el foco se ha ocultado, el foco pasa al panel.
  if (active && active !== panel && active.closest && active.closest('[hidden]')) {
    panel.focus({ preventScroll: true });
  }
}

const setAviso = (text) => {
  aviso.textContent = text;
};

// Navegadores dentro de otras apps (Instagram, TikTok, Facebook…): Google no
// deja iniciar sesión en ellos.
const IN_APP =
  /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|\bLine\/|MicroMessenger|Pinterest|; wv\)/i;
const inAppBrowser = () => IN_APP.test(navigator.userAgent || '');
if (/Android/i.test(navigator.userAgent || '')) {
  const chrome = $('[data-abrir-chrome]');
  if (chrome) chrome.hidden = false;
}

// ─── Sesión y datos ───

if (open) {
  Promise.race([import('./firebase.js'), timeout(15000)])
    .then((mod) => {
      fb = mod;
      fb.watchUser(onUser);
    })
    .catch(() => setState('caido'));
} else {
  // Fuera de diciembre: el aviso de que se ha cerrado, sin sesión.
  setState('cerrado');
  $('.wr-privacidad').hidden = true;
}

function firstName(publicStats, u) {
  const raw = (publicStats && !publicStats.hidden && publicStats.userName) || u.displayName || '';
  const first = String(raw).trim().split(/\s+/)[0] || '';
  return first ? [...first].slice(0, 24).join('') : null;
}

const levelOf = (p) =>
  p && !p.hidden && Number.isFinite(p.level) && p.level > 0 ? Math.floor(p.level) : null;

// Puesto en el ranking global: solo si la cuenta sale en él (perfil visible y
// con piezas). Si tarda o falla, la historia sale sin esa diapositiva.
async function loadRanking(publicStats) {
  const total = publicStats && !publicStats.hidden ? Number(publicStats.totalPieces) || 0 : 0;
  if (total <= 0) return null;
  try {
    const { totalUsers, usersAbove } = await Promise.race([fb.countRanking(total), timeout(8000)]);
    return totalUsers > 0 ? rankingFromCounts(totalUsers, usersAbove) : null;
  } catch {
    return null;
  }
}

async function onUser(u) {
  const my = ++token;
  user = u;
  ready = null;
  setAviso('');
  if (!u) {
    $('[data-email]').textContent = '';
    setState(inAppBrowser() ? 'incrustado' : 'login');
    return;
  }
  $('[data-email]').textContent = u.email || u.displayName || t('tu cuenta de Google');
  setState('leyendo');
  try {
    const publicStatsPromise = fb.loadPublicStats(u.uid).catch(() => null);
    const [history, publicStats, ranking] = await Promise.all([
      fb.loadHistory(u.uid),
      publicStatsPromise,
      publicStatsPromise.then(loadRanking),
    ]);
    if (my !== token) return;

    const stats = computeWrapped(history, year, now);
    if (!stats.visits || !stats.pieces) {
      openAfterLogin = false;
      showEmpty(history);
      return;
    }
    ready = { uid: u.uid, stats, name: firstName(publicStats, u), level: levelOf(publicStats), ranking };
    $('[data-hola]').textContent = ready.name ? t('Hola, {name}.', { name: ready.name }) : t('Hola.');
    setState('listo');
    if (openAfterLogin) {
      // Recién entrado con «Continuar con Google»: la historia se abre sola.
      openAfterLogin = false;
      $('[data-accion="ver"]').focus({ preventScroll: true });
      openReal();
    }
  } catch (err) {
    if (my !== token) return;
    openAfterLogin = false;
    $('[data-error-texto]').textContent = readErrorMessage(err);
    setState('error');
  }
}

function showEmpty(history) {
  const title = $('[data-vacio-titulo]');
  const text = $('[data-vacio-texto]');
  const other = $('[data-otro-anio]');
  other.hidden = true;
  if (!history.length) {
    title.textContent = t('Esta cuenta aún no tiene visitas guardadas.');
    text.textContent = t(
      'Si usas la app sin iniciar sesión (modo invitado), tus visitas se quedan en el móvil. Entra con Google en la app y se subirán a tu cuenta.'
    );
  } else {
    title.textContent = t('No hay visitas en {year}.', { year });
    const years = history
      .map((log) => new Date(log.createdAt).getFullYear())
      .filter((y) => y !== year && y >= 2020 && y <= now.getFullYear());
    const otherYear = years.length ? Math.max(...years) : null;
    if (otherYear) {
      text.textContent = t('La última que tienes guardada es de {year}.', { year: otherYear });
      other.href = `?anio=${otherYear}`;
      other.textContent = t('Ver mi {year}', { year: otherYear });
      other.hidden = false;
    } else {
      text.textContent = t('Las visitas que guardes en la app saldrán aquí.');
    }
  }
  setState('vacio');
}

function readErrorMessage(err) {
  const code = (err && err.code) || '';
  if (code === 'permission-denied') {
    return t('No se han podido leer tus visitas. Cierra sesión y vuelve a entrar.');
  }
  if (code === 'timeout' || code === 'unavailable' || code === 'deadline-exceeded') {
    return t('No hay conexión con Sushimetro. Comprueba tu conexión y pulsa «Reintentar».');
  }
  return t('No se han podido cargar tus visitas. Vuelve a intentarlo en un momento.');
}

function authMessage(err) {
  switch ((err && err.code) || '') {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return '';
    case 'auth/popup-blocked':
      return t(
        'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes de sushimetro.app y vuelve a intentarlo.'
      );
    case 'auth/network-request-failed':
      return t('No hay conexión. Comprueba tu conexión y vuelve a intentarlo.');
    case 'auth/too-many-requests':
      return t('Demasiados intentos seguidos. Espera un momento y vuelve a intentarlo.');
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return t('Este navegador no deja iniciar sesión con Google. Abre la página en Chrome o Safari.');
    default:
      return t('No se ha podido iniciar sesión con Google. Vuelve a intentarlo.');
  }
}

// La ventana de Google tiene que pedirse en el mismo clic, sin esperar a nada.
function startLogin(openAfter) {
  if (!fb) return;
  setAviso('');
  openAfterLogin = openAfter;
  let attempt;
  try {
    attempt = fb.signInWithGoogle();
  } catch (err) {
    attempt = Promise.reject(err);
  }
  attempt
    .then((cred) => {
      // Si se elige la misma cuenta que ya estaba, Firebase no vuelve a avisar.
      if (openAfterLogin && ready && cred && cred.user && cred.user.uid === ready.uid) {
        openAfterLogin = false;
        openReal();
      }
    })
    .catch((err) => {
      openAfterLogin = false;
      const message = authMessage(err);
      if (message) setAviso(message);
    });
}

function signOut() {
  if (!fb) return;
  setAviso('');
  fb.signOutUser().catch(() => setAviso(t('No se ha podido cerrar la sesión. Vuelve a intentarlo.')));
}

async function copyLink() {
  const url = location.href.split('#')[0];
  try {
    await navigator.clipboard.writeText(url);
    setAviso(t('Enlace copiado. Pégalo en Chrome o Safari.'));
  } catch {
    setAviso(t('Copia la dirección de la barra: {url}', { url: url.replace(/^https?:\/\//, '') }));
  }
}

// ─── Historias ───

function openReal() {
  if (!ready) return;
  openStory(ready.stats, { name: ready.name, level: ready.level, ranking: ready.ranking, demo: false });
}

function openDemo() {
  const verMio = state === 'listo' && ready ? 'listo' : state === 'login' ? 'login' : null;
  openStory(demoStats(), {
    name: DEMO_PROFILE.name,
    level: DEMO_PROFILE.level,
    ranking: null,
    demo: true,
    verMio,
    // Botón «Ver el mío» del final del ejemplo (se llama en el mismo clic).
    onVerMio: () => {
      if (state === 'listo' && ready) openReal();
      else if (state === 'login') startLogin(true);
      else panel.focus();
    },
  });
}

// ─── Botones de la página (los de la historia van aparte) ───

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-accion]');
  if (!el || el.closest('.historia')) return;
  switch (el.dataset.accion) {
    case 'login':
      startLogin(true);
      break;
    case 'ejemplo':
      openDemo();
      break;
    case 'ver':
      openReal();
      break;
    case 'reintentar':
      if (user) onUser(user);
      break;
    case 'copiar':
      copyLink();
      break;
    case 'recargar':
      location.reload();
      break;
    case 'otra':
      startLogin(false);
      break;
    case 'salir':
      signOut();
      break;
    case 'idioma':
      setLang(el.dataset.lang);
      break;
    default:
  }
});
