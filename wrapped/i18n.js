// «Tu año en sushi» en español y en inglés.
//
// Idioma, por este orden:
// 1. ?lang=es o ?lang=en en la dirección (y se guarda para la próxima vez);
// 2. el elegido antes en el sitio: localStorage «sushimetro_lang», la misma
//    clave que usa la portada;
// 3. el del navegador, con las reglas de la app (detectDeviceLanguage): si el
//    idioma es español, español; si es inglés, inglés; si el país es de habla
//    hispana (catalán de España, gallego…), español; si no, inglés. Sin datos,
//    español.
//
// Los textos se escriben en español en el código y se traducen al pintarlos:
//
//   t('Hola, {name}.', { name })        → «Hi, Ana.» en inglés
//   tn(n, '{n} pieza', '{n} piezas')    → singular o plural, con n ya formateado
//
// Si una frase no está en el diccionario, sale en español. El idioma no cambia
// con la página abierta: el selector lo guarda y recarga.
//
// Rangos, títulos de nivel, subtítulos del año, meses y días son los de la app
// (src/i18n/en/stats.js y src/utils/format.js); el resto es propio de esta
// página. Si cambian en la app, hay que cambiarlos aquí.
//
// El HTML de la página está en español (buscadores y sin JavaScript): en
// inglés, translatePage() cambia los textos marcados con data-i18n.

const LANGS = ['es', 'en'];
const KEY = 'sushimetro_lang';

export const NBSP = '\u00a0';

// ─── Idioma ───

// Países de habla hispana (los mismos que en la app).
const SPANISH_REGIONS = new Set([
  'ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'BO',
  'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ',
]);

// «en-US» → { language: 'en', region: 'US' }. La región sale de la etiqueta,
// como hacía la versión web de la app, ya retirada (expo-localization).
function parseTag(tag) {
  const text = String(tag || '');
  try {
    const locale = new Intl.Locale(text);
    return { language: (locale.language || '').toLowerCase(), region: (locale.region || '').toUpperCase() };
  } catch {
    const [language = '', ...rest] = text.split(/[-_]/);
    const region = rest.find((part) => /^([A-Za-z]{2}|\d{3})$/.test(part)) || '';
    return { language: language.toLowerCase(), region: region.toUpperCase() };
  }
}

function browserLocales() {
  try {
    const tags = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    return tags.filter(Boolean).map(parseTag);
  } catch {
    return [];
  }
}

function detect(locales) {
  if (!locales.length) return 'es';
  for (const { language, region } of locales) {
    if (language === 'es') return 'es';
    if (language === 'en') return 'en';
    if (SPANISH_REGIONS.has(region)) return 'es';
  }
  return 'en';
}

const valid = (value) => {
  const code = String(value || '').toLowerCase();
  return LANGS.includes(code) ? code : null;
};

function fromQuery() {
  try {
    return valid(new URLSearchParams(location.search).get('lang'));
  } catch {
    return null;
  }
}

function readStored() {
  try {
    return valid(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

function store(value) {
  try {
    localStorage.setItem(KEY, value);
    return localStorage.getItem(KEY) === value;
  } catch {
    return false;
  }
}

const locales = browserLocales();
const queried = fromQuery();
if (queried) store(queried);

export const lang = queried || readStored() || detect(locales);
export const isEnglish = lang === 'en';

// Moneda en inglés: la del país del navegador, como hacía la versión web
// de la app, ya retirada (REGION_CURRENCY); € si no se sabe. En español, siempre «15,90 €».
const EURO_REGIONS = [
  'ES', 'FR', 'DE', 'IT', 'PT', 'NL', 'BE', 'AT', 'IE', 'FI', 'GR', 'LU', 'SK',
  'SI', 'EE', 'LV', 'LT', 'MT', 'CY', 'HR', 'AD', 'MC', 'SM', 'VA', 'ME', 'XK',
];
const DOLLAR_REGIONS = [
  'US', 'MX', 'AR', 'CO', 'CL', 'UY', 'CA', 'AU', 'NZ', 'SG', 'EC', 'SV', 'PR',
  'DO', 'CU',
];
const REGION_CURRENCY = {
  ...Object.fromEntries(EURO_REGIONS.map((region) => [region, '€'])),
  ...Object.fromEntries(DOLLAR_REGIONS.map((region) => [region, '$'])),
  GB: '£',
  IN: '₹',
  PE: 'S/',
  GT: 'Q',
  CR: '₡',
  PY: '₲',
  BR: 'R$',
  JP: '¥',
  CN: '¥',
  KR: '₩',
  CH: 'CHF',
  SE: 'kr',
  NO: 'kr',
  DK: 'kr',
  PL: 'zł',
  TR: '₺',
  PH: '₱',
  ZA: 'R',
  NG: '₦',
};

function currencyOf(list) {
  for (const { region } of list) {
    if (REGION_CURRENCY[region]) return REGION_CURRENCY[region];
  }
  return '€';
}

export const currencySymbol = isEnglish ? currencyOf(locales) : '€';

// Guarda el idioma elegido y vuelve a pintar la página en él. Si la dirección
// ya trae ?lang= (o no se puede guardar), se cambia en la dirección.
export function setLang(next) {
  const code = valid(next);
  if (!code || code === lang) return;
  const saved = store(code);
  const params = new URLSearchParams(location.search);
  if (params.has('lang') || !saved) {
    params.set('lang', code);
    location.search = params.toString();
  } else {
    location.reload();
  }
}

// ─── Diccionario inglés ───

const EN = {
  // ─── Página (index.html) ───
  'Descargar la app': 'Get the app',
  'Miga de pan': 'Breadcrumb',
  Idioma: 'Language',
  'Tu {year} en sushi': 'Your {year} in sushi',
  'Tu {year} en sushi | Sushimetro': 'Your {year} in sushi | Sushimetro',
  Tu: 'Your',
  'en sushi': 'in sushi',
  'Tus piezas, tus visitas, tu mejor racha y tu restaurante de cabecera, contados como una historia. Al final, la cuenta del año, lista para compartir.':
    'Your pieces, your visits, your best streak and your go-to restaurant, told as a story. At the end, your receipt for the year, ready to share.',
  'Comprobando tu sesión…': 'Checking your session…',
  'Entra con la cuenta de Google que usas en la app.': 'Sign in with the Google account you use in the app.',
  'Continuar con Google': 'Continue with Google',
  'Ver un ejemplo': 'See a sample',
  'Si usas la app sin cuenta (modo invitado), tus visitas solo están en el móvil y aquí no saldrán.':
    "If you use the app without an account (guest mode), your visits only live on your phone and won't show up here.",
  'Leyendo tus visitas…': 'Reading your visits…',
  'Hola.': 'Hi.',
  'Hola, {name}.': 'Hi, {name}.',
  'Tu cuenta de {year} está lista.': 'Your {year} receipt is ready.',
  'Ver mi {year}': 'See my {year}',
  'Ver mi {otherYear}': 'See my {otherYear}',
  'El resumen de {year} se cerró el 31 de diciembre.': 'The {year} recap ended on December 31.',
  'Vuelve el 1 de diciembre con tu {nextYear}. Mientras, sigue contando piezas en la app.':
    'It comes back on December 1 with your {nextYear}. Until then, keep counting pieces in the app.',
  Reintentar: 'Try again',
  'Estás en el navegador de otra app y Google no deja iniciar sesión aquí.':
    "You're in another app's browser, and Google doesn't allow signing in here.",
  'Abre esta página en Chrome o Safari.': 'Open this page in Chrome or Safari.',
  'Abrir en Chrome': 'Open in Chrome',
  'Copiar enlace': 'Copy link',
  'Probar a entrar aquí': 'Try signing in here',
  'No se ha podido conectar con Sushimetro.': "Couldn't connect to Sushimetro.",
  'Comprueba tu conexión y vuelve a cargar la página.': 'Check your connection and reload the page.',
  Recargar: 'Reload',
  'Has entrado como': 'Signed in as',
  'Usar otra cuenta de Google': 'Use another Google account',
  'Cerrar sesión': 'Sign out',
  'Tu resumen se calcula en tu navegador con las visitas de tu cuenta. No se envía ni se guarda en ningún sitio.':
    "Your recap is calculated in your browser from your account's visits. It isn't sent or stored anywhere.",
  Inicio: 'Home',
  'Contador de sushi': 'Sushi counter (in Spanish)',
  Blog: 'Blog (in Spanish)',
  'Política de privacidad': 'Privacy policy',
  'Términos de uso': 'Terms of use',
  'Aviso legal': 'Legal notice',
  'Configurar cookies': 'Cookie settings',
  Contacto: 'Contact',

  // ─── Aviso de cookies (/assets/consentimiento.js), como en /en/ ───
  'Aviso de cookies': 'Cookie notice',
  'Usamos Google Analytics para saber cuánta gente visita la web y cómo mejorarla. Solo se activa si lo aceptas, y puedes cambiar de opinión cuando quieras desde el pie de página.':
    'We use Google Analytics to see how many people visit the site and how to improve it. It only turns on if you accept, and you can change your mind anytime from the footer.',
  'Más información': 'Learn more (in Spanish)',
  Rechazar: 'Reject',
  Aceptar: 'Accept',

  // ─── Mensajes de la página (wrapped.js) ───
  'tu cuenta de Google': 'your Google account',
  'Esta cuenta aún no tiene visitas guardadas.': "This account doesn't have any saved visits yet.",
  'Si usas la app sin iniciar sesión (modo invitado), tus visitas se quedan en el móvil. Entra con Google en la app y se subirán a tu cuenta.':
    "If you use the app without signing in (guest mode), your visits stay on your phone. Sign in with Google in the app and they'll be uploaded to your account.",
  'No hay visitas en {year}.': 'No visits in {year}.',
  'La última que tienes guardada es de {year}.': 'Your most recent one is from {year}.',
  'Las visitas que guardes en la app saldrán aquí.': 'The visits you save in the app will show up here.',
  'No se han podido leer tus visitas. Cierra sesión y vuelve a entrar.':
    "Couldn't read your visits. Sign out and sign back in.",
  'No hay conexión con Sushimetro. Comprueba tu conexión y pulsa «Reintentar».':
    "Can't reach Sushimetro. Check your connection and try again.",
  'No se han podido cargar tus visitas. Vuelve a intentarlo en un momento.':
    "Couldn't load your visits. Try again in a moment.",
  'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes de sushimetro.app y vuelve a intentarlo.':
    'Your browser blocked the Google window. Allow pop-ups for sushimetro.app and try again.',
  'No hay conexión. Comprueba tu conexión y vuelve a intentarlo.':
    'You seem to be offline. Check your connection and try again.',
  'Demasiados intentos seguidos. Espera un momento y vuelve a intentarlo.':
    'Too many attempts in a row. Wait a moment and try again.',
  'Este navegador no deja iniciar sesión con Google. Abre la página en Chrome o Safari.':
    "This browser doesn't allow signing in with Google. Open the page in Chrome or Safari.",
  'No se ha podido iniciar sesión con Google. Vuelve a intentarlo.': "Couldn't sign in with Google. Try again.",
  'No se ha podido cerrar la sesión. Vuelve a intentarlo.': "Couldn't sign out. Try again.",
  'Enlace copiado. Pégalo en Chrome o Safari.': 'Link copied. Paste it in Chrome or Safari.',
  'Copia la dirección de la barra: {url}': 'Copy the link from the address bar: {url}',

  // ─── Diapositivas (historia.js) ───
  pieza: 'piece',
  piezas: 'pieces',
  visita: 'visit',
  visitas: 'visits',
  persona: 'person',
  personas: 'people',
  semana: 'week',
  semanas: 'weeks',

  'Esto es un ejemplo con datos inventados.': 'This is a sample with made-up data.',
  'Haz clic o usa las flechas para seguir': 'Click or use the arrow keys to continue',
  'Toca para seguir': 'Tap to continue',

  'Este año te has comido': "This year you've eaten",
  'En {year} te comiste': 'In {year} you ate',
  'pieza de sushi.': 'piece of sushi.',
  'piezas de sushi.': 'pieces of sushi.',
  'En fila medirían {len}: más que {what}.': "Lined up, they'd stretch {len}: longer than {what}.",
  'En fila medirían {len}: como {what}.': "Lined up, they'd stretch {len}: as long as {what}.",
  'Y pesarían {kg}: más que {what}.': "And they'd weigh {kg}: more than {what}.",
  'Y pesarían {kg}: como {what}.': "And they'd weigh {kg}: as much as {what}.",
  'Pesarían {kg}: más que {what}.': "They'd weigh {kg}: more than {what}.",
  'Pesarían {kg}: como {what}.': "They'd weigh {kg}: as much as {what}.",
  // Comparaciones (resumen.js), con las palabras de constants/comparisons de la app
  'tu altura': 'you are tall',
  'un coche': 'a car',
  'un autobús': 'a bus',
  'una pista de bolos': 'a bowling lane',
  'una ballena azul': 'a blue whale',
  'una piscina olímpica': 'an Olympic pool',
  'las alas de un Airbus A380': 'the wingspan of an Airbus A380',
  'un campo de fútbol': 'a soccer field',
  'campo y medio de fútbol': 'one and a half soccer fields',
  'el Empire State': 'the Empire State Building',
  'un kilómetro': 'a kilometer',
  'una manzana grande': 'a big apple',
  'una piña': 'a pineapple',
  'un portátil': 'a laptop',
  'un chihuahua': 'a chihuahua',
  'un gato': 'a house cat',
  'una sandía gigante': 'a giant watermelon',
  'una maleta llena': 'a suitcase packed for vacation',
  'una maleta facturada al límite': 'a checked bag at the airline limit',
  'un pastor alemán': 'a German shepherd',
  'una persona adulta': 'an adult',
  'un luchador de sumo': 'a sumo wrestler',
  'un gorila': 'a silverback gorilla',
  'un oso polar': 'a polar bear',
  'Es tu primer año en Sushimetro.': "It's your first year on Sushimetro.",
  'Las mismas que en {prev}.': 'Same as in {prev}.',
  'Casi las mismas que en {prev}.': 'Almost the same as in {prev}.',
  'Ya llevas un {pct} más que en todo {prev}.': 'Already {pct} more than in all of {prev}.',
  'Un {pct} más que en {prev}.': '{pct} more than in {prev}.',
  'De momento, un {pct} menos que en {prev}.': 'So far, {pct} fewer than in {prev}.',
  'Un {pct} menos que en {prev}.': '{pct} fewer than in {prev}.',

  'Te has sentado a la mesa': "You've sat down at the table",
  'Te sentaste a la mesa': 'You sat down at the table',
  'vez.': 'time.',
  'veces.': 'times.',
  'Una media de {n} por visita.': 'An average of {n} per visit.',
  'La primera fue el {day}.': 'The first one was on {day}.',
  'Fue el {day}.': 'It was on {day}.',
  'Cada plato es una visita.': 'Each plate is one visit.',
  'Cada plato son {n} visitas.': 'Each plate is {n} visits.',

  'Tu mejor visita': 'Your best visit',
  'pieza de una sentada.': 'piece in one sitting.',
  'piezas de una sentada.': 'pieces in one sitting.',
  'Fue el {day} en {place}.': 'It was on {day} at {place}.',
  '{n} más que tu media.': '{n} more than your average.',

  'Tu mes más sushero fue': 'Your sushiest month was',
  '{pieces} en {visits}.': '{pieces} in {visits}.',
  'Piezas y visitas por mes': 'Pieces and visits per month',
  Mes: 'Month',
  Piezas: 'Pieces',
  Visitas: 'Visits',

  'Tu día para el sushi': 'Your sushi day',
  'Los {days}': '{days}',
  '{f} de tus {v} visitas han caído en {day}.': '{f} of your {v} visits have been on a {day}.',
  '{f} de tus {v} visitas cayeron en {day}.': '{f} of your {v} visits were on a {day}.',
  'Visitas por día de la semana': 'Visits per day of the week',
  Día: 'Day',

  'Tu restaurante de cabecera': 'Your go-to restaurant',
  '{visits} y {pieces}.': '{visits} and {pieces}.',
  'Has probado {n} restaurantes distintos.': "You've tried {n} different restaurants.",
  'Probaste {n} restaurantes distintos.': 'You tried {n} different restaurants.',

  'En sushi llevas gastados': 'So far, sushi has cost you',
  'En sushi te gastaste': 'Sushi cost you',
  'Sale a {piece} la pieza y {visit} por visita.': "That's {piece} a piece and {visit} a visit.",
  'Salió a {piece} la pieza y {visit} por visita.': 'That came to {piece} a piece and {visit} a visit.',
  'Sale a {piece} la pieza.': "That's {piece} a piece.",
  'Salió a {piece} la pieza.': 'That came to {piece} a piece.',
  'Tu visita más rentable: {price} la pieza en {place}.': 'Your best-value visit: {price} a piece at {place}.',
  'Tu visita más rentable: {price} la pieza, el {day}.': 'Your best-value visit: {price} a piece, on {day}.',
  'Contando la única visita en la que apuntaste el precio.': 'Counting the only visit where you logged the price.',
  'Contando las {n} visitas en las que apuntaste el precio.': 'Counting the {n} visits where you logged the price.',

  'Tu mejor racha': 'Your best streak',
  'semanas seguidas con sushi.': 'weeks in a row with sushi.',
  'Desde el {day} y sigue en marcha.': 'Since {day}, and still going.',
  'Del {from} al {to}.': 'From {from} to {to}.',
  'En total, hubo sushi en {a} de {b} semanas.': 'In total, you had sushi in {a} of {b} weeks.',
  'En total, hubo sushi en {a} de las {b} semanas del año.': "In total, you had sushi in {a} of the year's {b} weeks.",
  'Hubo sushi en': 'You had sushi in',
  'semanas distintas.': 'different weeks.',
  'Ninguna seguida de otra.': 'None of them back to back.',
  'Con sushi': 'With sushi',
  'Tu racha': 'Your streak',
  'Sin sushi': 'No sushi',
  '{a} de {b}': '{a} of {b}',
  'Semanas con sushi por mes': 'Weeks with sushi per month',
  'Semanas con sushi': 'Weeks with sushi',

  'Empezaste el año en {rank} y ya estás en': "You started the year in {rank} and now you're in",
  'Empezaste el año en {rank} y lo cerraste en': 'You started the year in {rank} and ended it in',
  'Tu rango ahora mismo': 'Your rank right now',
  'Cerraste el año en': 'You ended the year in',
  'Te faltan {n} para {rank}.': '{n} to go until {rank}.',
  'Te faltaban {n} para {rank}.': 'You were {n} short of {rank}.',
  'Has llegado al rango más alto.': "You've reached the highest rank.",
  'Llegaste al rango más alto.': 'You reached the highest rank.',
  'Y vas por el nivel {n}: {title}.': "And you're at level {n}: {title}.",
  'Hoy vas por el nivel {n}: {title}.': "Today you're at level {n}: {title}.",
  // Rangos y títulos de nivel (src/i18n/en/stats.js de la app). Shogun, Itamae,
  // Sushi God, Sushi Lover, Sushi Fan y Wasabi Warrior no se traducen.
  Hierro: 'Iron',
  Bronce: 'Bronze',
  Plata: 'Silver',
  Oro: 'Gold',
  Platino: 'Platinum',
  Esmeralda: 'Emerald',
  Diamante: 'Diamond',
  Aprendiz: 'Apprentice',
  Comensal: 'Diner',
  'Maestro del Palillo': 'Chopstick Master',
  'Ola de Sabor': 'Flavor Wave',
  'Leyenda Local': 'Local Legend',
  'Ícono Sushero': 'Sushi Icon',
  'Leyenda Suprema': 'Supreme Legend',

  'Nadie ha comido más sushi que tú.': 'Nobody has eaten more sushi than you.',
  'Queda remontada para el año que viene.': 'Plenty of room to climb next year.',
  'Vas por delante del {pct} de la gente.': "You're ahead of {pct} of people.",
  'En el ranking global de Sushimetro': "On Sushimetro's global leaderboard",
  'de {n}.': 'out of {n}.',
  'Puesto de hoy, contando todas tus piezas.': 'Your spot today, counting all your pieces.',

  'Tu perfil de {year}': 'Your {year} profile',
  // Perfiles del año (resumen.js)
  'Aspiradora de nigiris': 'Nigiri Vacuum',
  'Te sale una media de {n} piezas por visita. En cocina ya te ven venir.':
    'You average {n} pieces per visit. The kitchen sees you coming.',
  'Cliente de la casa': 'House Regular',
  '{fav} de tus {visits} visitas fueron a {name}. Allí ya no te traen la carta.':
    "{fav} of your {visits} visits were to {name}. They don't even bring you the menu anymore.",
  'Explorador de buffets': 'Buffet Explorer',
  'Has probado {n} restaurantes distintos. Ningún buffet está a salvo.':
    "You've tried {n} different restaurants. No buffet is safe.",
  'Fiel a la cita': 'Creature of Habit',
  'Hubo sushi en {weeks} semanas, {streak} de ellas seguidas. Lo tuyo es costumbre.':
    "You had sushi in {weeks} weeks, {streak} of them in a row. It's a habit by now.",
  'Hubo sushi en {weeks} semanas. Lo tuyo es costumbre.': "You had sushi in {weeks} weeks. It's a habit by now.",
  Francotirador: 'Sharpshooter',
  '{avg} piezas de media en {visits} visitas. Pocas y bien elegidas.':
    '{avg} pieces on average across {visits} visits. Few, but well chosen.',
  Cazachollos: 'Bargain Hunter',
  'Te sale a {price} la pieza. Sabes dónde se come bien por poco.':
    'You pay {price} a piece on average. You know where to eat well for less.',
  'Paladar fino': 'Fine Palate',
  'Te sale a {price} la pieza. Tú vas a por calidad.': 'You pay {price} a piece on average. You go for quality.',
  'Sushero en ruta': 'On the Sushi Trail',
  'Un año con sushi de por medio. El que viene, más.': "A year with sushi in it. Here's to more next year.",

  'Y ahora, la cuenta.': 'And now, the check.',
  'Ver el mío con Google': 'See mine with Google',
  'Ver el mío': 'See mine',
  Compartir: 'Share',
  'Guardar imagen': 'Save image',
  'Ver otra vez': 'Watch again',

  // ─── El tique y la imagen (historia.js y tarjeta.js) ───
  'Cuenta de {year}': 'Receipt for {year}',
  'Cuenta de {year} (ejemplo)': 'Receipt for {year} (sample)',
  Total: 'Total',
  'Cada barra es una semana de tu año': 'Each bar is one week of your year',
  'Gracias por tu visita. Y por las otras {n}.': 'Thanks for your visit. And for the other {n}.',
  'Gracias por tu visita. Y por la otra.': 'Thanks for your visit. And for the other one.',
  'Gracias por tu visita.': 'Thanks for your visit.',
  'Media por visita': 'Average per visit',
  'Mejor visita': 'Best visit',
  'Mes estrella': 'Top month',
  'Día favorito': 'Favorite day',
  Restaurante: 'Restaurant',
  'Mejor racha': 'Best streak',
  Gastado: 'Spent',
  Rango: 'Rank',
  Ranking: 'Leaderboard',
  Perfil: 'Profile',
  'MI {year}': 'MY {year}',
  'EN SUSHI': 'IN SUSHI',
  'Cuenta tus piezas en sushimetro.app': 'Count your pieces at sushimetro.app',

  // ─── El reproductor (historia.js) ───
  Anterior: 'Previous',
  Siguiente: 'Next',
  Pausar: 'Pause',
  Seguir: 'Resume',
  Cerrar: 'Close',
  '{i} de {total}. {text}': '{i} of {total}. {text}',
  'Imagen guardada.': 'Image saved.',
  'No se ha podido crear la imagen. Vuelve a intentarlo.': "Couldn't create the image. Try again.",
  '{n} pieza': '{n} piece',
  '{n} piezas': '{n} pieces',
  '{n} visita': '{n} visit',
  '{n} visitas': '{n} visits',
  'Mi {year} en sushi: {pieces} en {visits}. ¿Y tú? {url}': 'My {year} in sushi: {pieces} in {visits}. What about you? {url}',

  // ─── Subtítulo del año (src/i18n/en/stats.js de la app) ───
  'De enero a diciembre de {year}': 'January to December {year}',
  '1 de enero': 'January 1',
  'Del 1 de enero al {day} de {month}': 'January 1 to {month} {day}',
};

// ─── Traducción ───

const interpolate = (text, params) => {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => {
    const value = params[name];
    return value === undefined || value === null ? match : String(value);
  });
};

export const t = (text, params) => {
  if (typeof text !== 'string') return text;
  const translated = isEnglish ? EN[text] : undefined;
  return interpolate(typeof translated === 'string' ? translated : text, params);
};

// Singular o plural: tn(3, '{n} pieza', '{n} piezas') → «3 piezas» / «3 pieces».
export const tn = (count, one, other, params) =>
  t(count === 1 ? one : other, { n: formatNumber(count), ...params });

// ─── Números y precios (como utils/format.js de la app) ───

const SEPARATORS = {
  es: { group: '.', decimal: ',' },
  en: { group: ',', decimal: '.' },
};
const groupDigits = (int, group) => int.replace(/\B(?=(\d{3})+(?!\d))/g, group);

// 1234.5 → «1.234,5» en español, «1,234.5» en inglés.
export function formatNumber(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return String(value);
  const { group, decimal } = SEPARATORS[lang];
  const [int, dec] = Math.abs(value).toString().split('.');
  return (value < 0 ? '-' : '') + groupDigits(int, group) + (dec ? decimal + dec : '');
}

// «1.234,50 €» en español (con espacio duro); en inglés, el símbolo delante:
// «$1,234.50», «€1,234.50», «£1,234.50». Solo cambia el símbolo, no la cifra.
export function formatPrice(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  const { group, decimal } = SEPARATORS[lang];
  const [int, dec] = Math.abs(value).toFixed(decimals).split('.');
  const body = groupDigits(int, group) + (dec ? decimal + dec : '');
  const sign = value < 0 ? '-' : '';
  if (!isEnglish) return `${sign}${body}${NBSP}€`;
  const space = /[A-Za-z./]$/.test(currencySymbol) ? NBSP : '';
  return `${sign}${currencySymbol}${space}${body}`;
}

// Puesto: «12.º» / «12th».
export function formatOrdinal(value) {
  const v = Math.round(value);
  if (!isEnglish) return `${formatNumber(v)}.º`;
  const last2 = Math.abs(v) % 100;
  const suffix = last2 >= 11 && last2 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[Math.abs(v) % 10] || 'th';
  return `${formatNumber(v)}${suffix}`;
}

// «25 %» con espacio duro en español; «25%» en inglés.
export const formatPercent = (value) =>
  isEnglish ? `${formatNumber(value)}%` : `${formatNumber(value)}${NBSP}%`;

// ─── Fechas ───

const MONTHS = {
  es: [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
};
const MONTHS_SHORT = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
// Empiezan en domingo, como Date#getDay().
const WEEKDAYS = {
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

// Iniciales para las gráficas (los días, desde el domingo).
export const WEEKDAY_INITIALS = {
  es: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
}[lang];
export const MONTH_INITIALS = {
  es: ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  en: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
}[lang];

// Nombre del mes (0 = enero). En español va en minúscula, como dentro de una
// frase; capitalize() si encabeza.
export const monthName = (index, { short = false } = {}) => (short ? MONTHS_SHORT : MONTHS)[lang][index];

// Nombre del día (0 = domingo).
export const weekdayName = (index) => WEEKDAYS[lang][index];

export const capitalize = (text) =>
  typeof text === 'string' && text ? text.charAt(0).toUpperCase() + text.slice(1) : text;

// «4 de enero» / «January 4».
export function formatDay(date) {
  const d = new Date(date);
  return isEnglish ? `${monthName(d.getMonth())} ${d.getDate()}` : `${d.getDate()} de ${monthName(d.getMonth())}`;
}

// «domingo 4 de enero» / «Sunday, January 4».
export function fullDay(date) {
  const d = new Date(date);
  return `${weekdayName(d.getDay())}${isEnglish ? ',' : ''} ${formatDay(d)}`;
}

// ─── La página ───

// En inglés: el idioma del documento y los textos fijos del HTML. Cada
// elemento con data-i18n se traduce con su valor (una plantilla con {year}…)
// o, si va vacío, con su propio texto; data-i18n-aria hace lo mismo con el
// aria-label y data-href-en cambia el enlace.
export function translatePage(params) {
  if (!isEnglish) return;
  document.documentElement.lang = 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n || el.textContent.replace(/\s+/g, ' ').trim();
    el.textContent = t(key, params);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria || el.getAttribute('aria-label') || '';
    el.setAttribute('aria-label', t(key, params));
  });
  document.querySelectorAll('[data-href-en]').forEach((el) => {
    el.setAttribute('href', el.dataset.hrefEn);
  });
}

// El aviso de cookies lo crea /assets/consentimiento.js, en español y después
// de esta página: se traduce cuando ya está (al terminar de cargar el HTML).
export function translateCookieBanner() {
  if (!isEnglish) return;
  const banner = document.querySelector('.cookie-banner');
  if (!banner) return;
  banner.setAttribute('aria-label', t('Aviso de cookies'));
  const text = banner.querySelector('p');
  const first = text && text.firstChild;
  if (first && first.nodeType === Node.TEXT_NODE) {
    first.textContent = `${t(first.textContent.replace(/\s+/g, ' ').trim())} `;
  }
  const link = banner.querySelector('a');
  if (link) {
    link.textContent = t(link.textContent.trim());
    link.setAttribute('hreflang', 'es');
  }
  banner.querySelectorAll('[data-consent]').forEach((button) => {
    button.textContent = t(button.textContent.trim());
  });
}
