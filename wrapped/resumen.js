// «Tu año en sushi»: el resumen anual de /wrapped/. Funciones puras sobre el
// historial de visitas, sin nada de la página ni de Firebase.
//
// Las cifras que también enseña la app (piezas, visitas, media, mejor visita,
// día favorito, semanas con sushi, restaurantes, precio y rango) se calculan
// exactamente igual que en ella. Son copias de src/constants/resumen.js,
// restaurants.js, streaks.js, rankings.js, limits.js y xp.js (TITLE_BANDS) del
// repositorio de la app: si cambian allí, hay que cambiarlas aquí.
//
// El historial llega como en la app: de la visita más reciente a la más
// antigua, cada una con { count, createdAt, restaurant, price }.
//
// Los textos (subtítulo, perfiles) salen en el idioma de la página con t();
// los nombres de rangos, títulos y comparaciones se quedan en español aquí y
// se traducen al pintarlos.

import { formatNumber, formatPrice, monthName, t, weekdayName } from './i18n.js';

// ─── Límites de una visita (limits.js) ───

export const MAX_PIECES_PER_VISIT = 300;
export const MAX_RESTAURANT_LENGTH = 60;

export const clampCount = (value) => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, MAX_PIECES_PER_VISIT);
};

export const sanitizeRestaurant = (value) => {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/\s+/g, ' ').trim().slice(0, MAX_RESTAURANT_LENGTH).trim();
  return clean || null;
};

export const VISIT_KINDS = ['super', 'home'];

// ─── Rangos (rankings.js) ───

export const RANKS = [
  { tier: 'Hierro', img: 'hierro', color: '#A1A1AA', minPieces: 0 },
  { tier: 'Bronce', img: 'bronce', color: '#C87F4F', minPieces: 50 },
  { tier: 'Plata', img: 'plata', color: '#E4E4E7', minPieces: 150 },
  { tier: 'Oro', img: 'oro', color: '#D9B44A', minPieces: 350 },
  { tier: 'Platino', img: 'platino', color: '#F1F5F0', minPieces: 750 },
  { tier: 'Esmeralda', img: 'esmeralda', color: '#B7E34A', minPieces: 1500 },
  { tier: 'Diamante', img: 'diamante', color: '#9FE8D4', minPieces: 3000 },
  { tier: 'Shogun', img: 'shogun', color: '#FF4D4D', minPieces: 5000 },
  { tier: 'Itamae', img: 'itamae', color: '#FF4D4D', minPieces: 8000 },
  { tier: 'Sushi God', img: 'sushi_god', color: '#F4D35E', minPieces: 12000 },
];

export function getRank(totalPieces) {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (totalPieces >= rank.minPieces) current = rank;
    else break;
  }
  return current;
}

export function getNextRank(totalPieces) {
  for (const rank of RANKS) {
    if (totalPieces < rank.minPieces) return rank;
  }
  return null;
}

export function getRankProgress(totalPieces) {
  const current = getRank(totalPieces);
  const next = getNextRank(totalPieces);
  if (!next) return { current, next: null, progress: 100, remaining: 0 };
  const range = next.minPieces - current.minPieces;
  const done = totalPieces - current.minPieces;
  return {
    current,
    next,
    progress: Math.min(Math.round((done / range) * 100), 100),
    remaining: next.minPieces - totalPieces,
  };
}

// ─── Títulos de nivel (xp.js). El nivel lo calcula la app y lo sube a
// user_stats; aquí solo se le pone nombre. ───

export const TITLE_BANDS = [
  { min: 1, max: 10, title: 'Aprendiz' },
  { min: 11, max: 20, title: 'Comensal' },
  { min: 21, max: 30, title: 'Sushi Lover' },
  { min: 31, max: 40, title: 'Sushi Fan' },
  { min: 41, max: 50, title: 'Wasabi Warrior' },
  { min: 51, max: 60, title: 'Maestro del Palillo' },
  { min: 61, max: 70, title: 'Ola de Sabor' },
  { min: 71, max: 80, title: 'Leyenda Local' },
  { min: 81, max: 90, title: 'Ícono Sushero' },
  { min: 91, max: 100, title: 'Leyenda Suprema' },
];

export const getTitleForLevel = (level) =>
  TITLE_BANDS.find((b) => level >= b.min && level <= b.max) || TITLE_BANDS[TITLE_BANDS.length - 1];

// ─── Semanas (streaks.js) ───

const DAY_MS = 24 * 60 * 60 * 1000;

export function getWeekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = domingo … 6 = sábado
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return d.getTime();
}

// Con el cambio de hora dos lunes seguidos no distan exactamente 7 × 24 h:
// se calcula desde un día de la semana de al lado.
const previousWeekStart = (weekStart) => getWeekStart(weekStart - 3 * DAY_MS);
const nextWeekStart = (weekStart) => getWeekStart(weekStart + 10 * DAY_MS);

// ─── Restaurantes y precio (restaurants.js) ───

const hasPrice = (log) => typeof log.price === 'number' && log.price > 0;

export function getRestaurantStats(history = []) {
  const byName = new Map();
  let pricedVisits = 0;
  let pricedPieces = 0;
  let totalSpent = 0;
  let bestValue = null;

  history.forEach((log) => {
    // El sushi del súper o casero (1.2.8) no es de restaurante: ni sitio
    // favorito ni precio medio.
    if (VISIT_KINDS.includes(log.kind)) return;
    const count = clampCount(log.count);
    const name = sanitizeRestaurant(log.restaurant);
    const priced = hasPrice(log) && count > 0;

    if (name) {
      // De más reciente a más antiguo: se queda la forma de escribir el
      // nombre más reciente.
      const key = name.toLowerCase();
      const entry = byName.get(key) || { name, visits: 0, pieces: 0, spent: 0, pricedPieces: 0 };
      entry.visits += 1;
      entry.pieces += count;
      if (priced) {
        entry.spent += log.price;
        entry.pricedPieces += count;
      }
      byName.set(key, entry);
    }

    if (priced) {
      pricedVisits += 1;
      pricedPieces += count;
      totalSpent += log.price;
      const perPiece = log.price / count;
      if (!bestValue || perPiece < bestValue.perPiece) {
        bestValue = { perPiece, price: log.price, count, restaurant: name, createdAt: log.createdAt };
      }
    }
  });

  const restaurants = [...byName.values()]
    .map((r) => ({ ...r, perPiece: r.pricedPieces > 0 ? r.spent / r.pricedPieces : null }))
    .sort((a, b) => b.visits - a.visits || b.pieces - a.pieces || a.name.localeCompare(b.name));

  return {
    restaurants,
    favorite: restaurants[0] || null,
    distinctRestaurants: restaurants.length,
    visitsWithRestaurant: restaurants.reduce((sum, r) => sum + r.visits, 0),
    pricedVisits,
    totalSpent,
    avgPerPiece: pricedPieces > 0 ? totalSpent / pricedPieces : null,
    avgPerVisit: pricedVisits > 0 ? totalSpent / pricedVisits : null,
    bestValue,
    hasData: restaurants.length > 0 || pricedVisits > 0,
  };
}

// ─── Textos y formatos ───

// Meses, días, números y precios, en los dos idiomas: en i18n.js.
// Para las gráficas, la semana empieza en lunes, como en la app.
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

// ─── Qué año se enseña ───

// En diciembre, el año en curso; el resto del año, el último ya cerrado (en
// enero coincide con la app, que ofrece el año pasado).
export const getWrappedYear = (now = new Date()) =>
  now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;

// «Tu año en sushi» solo está abierto en diciembre, con la hora del navegador.
// Del 1 de enero al 30 de noviembre, /wrapped/ dice que se ha cerrado y la
// portada esconde su tique (la regla está copiada en index.html y en/index.html).
// La app (desde la 1.2.4) también la copia, en isYearStoryOpen de su
// src/constants/resumen.js: en diciembre enlaza aquí con ?lang=es|en.
export const isWrappedOpen = (now = new Date()) => now.getMonth() === 11;

// ─── Comparaciones (las de constants/comparisons.js: 8 cm y 30 g por pieza) ───

const SUSHI_WEIGHT_G = 30;
const SUSHI_LENGTH_CM = 8;

const LENGTHS = [
  { pieces: 20, what: 'tu altura' },
  { pieces: 50, what: 'un coche' },
  { pieces: 125, what: 'un autobús' },
  { pieces: 225, what: 'una pista de bolos' },
  { pieces: 375, what: 'una ballena azul' },
  { pieces: 625, what: 'una piscina olímpica' },
  { pieces: 1000, what: 'las alas de un Airbus A380' },
  { pieces: 1312, what: 'un campo de fútbol' },
  { pieces: 2000, what: 'campo y medio de fútbol' },
  { pieces: 5000, what: 'el Empire State' },
  { pieces: 12500, what: 'un kilómetro' },
];

const WEIGHTS = [
  { pieces: 10, what: 'una manzana grande' },
  { pieces: 34, what: 'una piña' },
  { pieces: 75, what: 'un portátil' },
  { pieces: 100, what: 'un chihuahua' },
  { pieces: 200, what: 'un gato' },
  { pieces: 333, what: 'una sandía gigante' },
  { pieces: 500, what: 'una maleta llena' },
  { pieces: 750, what: 'una maleta facturada al límite' },
  { pieces: 1500, what: 'un pastor alemán' },
  { pieces: 2333, what: 'una persona adulta' },
  { pieces: 3333, what: 'un luchador de sumo' },
  { pieces: 6667, what: 'un gorila' },
  { pieces: 13333, what: 'un oso polar' },
];

// La comparación más grande que se alcanza. «Como» si apenas se pasa,
// «más que» si se pasa de largo.
const compareWith = (list, pieces) => {
  let found = null;
  for (const item of list) {
    if (pieces >= item.pieces) found = item;
    else break;
  }
  if (!found) return null;
  return { what: found.what, more: pieces >= found.pieces * 1.15 };
};

export const formatLength = (meters) =>
  meters >= 1000 ? `${formatNumber(Math.round(meters / 100) / 10)} km` : `${formatNumber(meters)} m`;

export const formatWeight = (kg) =>
  kg < 1 ? `${formatNumber(Math.round(kg * 1000))} g` : `${formatNumber(kg)} kg`;

// ─── El año ───

const timeOf = (log) => new Date(log.createdAt).getTime();
const sumPieces = (logs) => logs.reduce((sum, log) => sum + clampCount(log.count), 0);

// Subtítulo del año, como el resumen de la app.
const subtitleOf = (year, ongoing, now) => {
  if (!ongoing) return t('De enero a diciembre de {year}', { year });
  if (now.getMonth() === 0 && now.getDate() === 1) return t('1 de enero');
  return t('Del 1 de enero al {day} de {month}', { day: now.getDate(), month: monthName(now.getMonth()) });
};

// Mes al que pertenece una semana en la gráfica de la racha: el de su jueves.
// La primera y la última semana del año pueden tener el jueves en el año de
// al lado; van con enero y con diciembre.
const monthOfWeek = (weekStart, year) => {
  const thursday = new Date(weekStart);
  thursday.setDate(thursday.getDate() + 3);
  if (thursday.getFullYear() < year) return 0;
  if (thursday.getFullYear() > year) return 11;
  return thursday.getMonth();
};

export function computeWrapped(history = [], year, now = new Date()) {
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const inYear = (log) => {
    const t = timeOf(log);
    return t >= start && t < end;
  };
  const logs = history.filter(inYear);
  const pieces = sumPieces(logs);
  const visits = logs.length;
  const ongoing = now.getTime() >= start && now.getTime() < end;

  // Comparación con el año anterior, como en la app.
  const prevStart = new Date(year - 1, 0, 1).getTime();
  const prevPieces = sumPieces(
    history.filter((log) => {
      const t = timeOf(log);
      return t >= prevStart && t < start;
    })
  );
  const changePct = prevPieces > 0 ? Math.round(((pieces - prevPieces) / prevPieces) * 100) : null;

  // Mejor visita: la primera (la más reciente) con más piezas.
  let best = null;
  logs.forEach((log) => {
    if (!best || clampCount(log.count) > clampCount(best.count)) best = log;
  });

  // Visitas y piezas por día de la semana (0 = domingo) y por mes.
  const weekdayVisits = new Array(7).fill(0);
  const weekdayPieces = new Array(7).fill(0);
  const monthPieces = new Array(12).fill(0);
  const monthVisits = new Array(12).fill(0);
  logs.forEach((log) => {
    const d = new Date(log.createdAt);
    const count = clampCount(log.count);
    weekdayVisits[d.getDay()] += 1;
    weekdayPieces[d.getDay()] += count;
    monthPieces[d.getMonth()] += count;
    monthVisits[d.getMonth()] += 1;
  });

  // Día favorito: con 3 visitas o más y sin empate, como en la app.
  let favoriteWeekday = null;
  if (visits >= 3) {
    const max = Math.max(...weekdayVisits);
    if (weekdayVisits.filter((n) => n === max).length === 1) {
      const index = weekdayVisits.indexOf(max);
      favoriteWeekday = { index, name: weekdayName(index), visits: max };
    }
  }

  // Mes con más piezas (el primero si hay empate).
  let bestMonth = null;
  if (pieces > 0) {
    const max = Math.max(...monthPieces);
    const index = monthPieces.indexOf(max);
    bestMonth = { index, name: monthName(index), pieces: max, visits: monthVisits[index] };
  }

  // Semanas: las que tocan el año, de lunes a domingo, como la racha de la app.
  const activeWeeks = new Set(logs.map((log) => getWeekStart(log.createdAt)));
  const weeksActive = activeWeeks.size;

  // Racha más larga del año: semanas seguidas con alguna visita.
  const sortedWeeks = [...activeWeeks].sort((a, b) => a - b);
  let longest = null;
  let runStart = null;
  let run = 0;
  sortedWeeks.forEach((week, i) => {
    if (i > 0 && previousWeekStart(week) === sortedWeeks[i - 1]) {
      run += 1;
    } else {
      run = 1;
      runStart = week;
    }
    if (!longest || run > longest.weeks) longest = { weeks: run, start: runStart, last: week };
  });

  const firstWeek = getWeekStart(start);
  const lastWeek = getWeekStart(end - 1);
  const thisWeek = getWeekStart(now);
  const weeks = [];
  for (let week = firstWeek; week <= lastWeek; week = nextWeekStart(week)) {
    const inStreak = !!longest && longest.weeks >= 2 && week >= longest.start && week <= longest.last;
    weeks.push({
      start: week,
      month: monthOfWeek(week, year),
      active: activeWeeks.has(week),
      inStreak,
      future: week > thisWeek,
    });
  }
  const weeksSoFar = weeks.filter((w) => !w.future).length;

  // Peso de cada semana para el código de barras de la cuenta.
  const weekPieces = new Map();
  logs.forEach((log) => {
    const week = getWeekStart(log.createdAt);
    weekPieces.set(week, (weekPieces.get(week) || 0) + clampCount(log.count));
  });
  weeks.forEach((w) => {
    w.pieces = weekPieces.get(w.start) || 0;
  });

  const kg = Math.round(((pieces * SUSHI_WEIGHT_G) / 1000) * 10) / 10;
  const meters = Math.round(((pieces * SUSHI_LENGTH_CM) / 100) * 10) / 10;

  // Rango: el del total de piezas de siempre al acabar el año (o hasta hoy).
  const totalUntilEnd = sumPieces(history.filter((log) => timeOf(log) < end));
  const totalBeforeStart = sumPieces(history.filter((log) => timeOf(log) < start));

  const restaurants = getRestaurantStats(logs);
  const oldest = logs.length > 0 ? logs[logs.length - 1] : null;

  const stats = {
    year,
    ongoing,
    subtitle: subtitleOf(year, ongoing, now),
    pieces,
    visits,
    avgPerVisit: visits > 0 ? Math.round(pieces / visits) : 0,
    bestVisit: best
      ? { count: clampCount(best.count), createdAt: best.createdAt, restaurant: sanitizeRestaurant(best.restaurant) }
      : null,
    firstVisit: oldest ? { count: clampCount(oldest.count), createdAt: oldest.createdAt } : null,
    weekdayVisits,
    weekdayPieces,
    favoriteWeekday,
    monthPieces,
    monthVisits,
    bestMonth,
    lastMonth: ongoing ? now.getMonth() : 11,
    weeksActive,
    weeksSoFar,
    weeks,
    longestStreak: longest,
    prevPieces,
    changePct,
    kg,
    meters,
    lengthComparison: compareWith(LENGTHS, pieces),
    weightComparison: compareWith(WEIGHTS, pieces),
    restaurants,
    totalUntilEnd,
    rank: getRank(totalUntilEnd),
    rankProgress: getRankProgress(totalUntilEnd),
    rankAtStart: getRank(totalBeforeStart),
    allTimeVisits: history.length,
  };
  stats.persona = getPersona(stats);
  return stats;
}

// ─── Perfil del año ───

// Cada perfil puntúa lo que se pasa de su umbral (1 = justo en el umbral) y
// gana el que más se pasa. Si nadie llega, «Sushero en ruta».
export function getPersona(stats) {
  const { visits, avgPerVisit, restaurants, longestStreak, weeksActive, weeksSoFar } = stats;
  const fav = restaurants.favorite;
  const streak = longestStreak ? longestStreak.weeks : 0;
  const perPiece = restaurants.pricedVisits >= 3 ? restaurants.avgPerPiece : null;
  const candidates = [];

  if (visits >= 3) {
    if (avgPerVisit >= 30) {
      candidates.push({
        id: 'aspiradora',
        name: t('Aspiradora de nigiris'),
        line: t('Te sale una media de {n} piezas por visita. En cocina ya te ven venir.', {
          n: formatNumber(avgPerVisit),
        }),
        score: avgPerVisit / 30,
      });
    }
    if (fav && fav.visits >= 5 && fav.visits / visits >= 0.5) {
      candidates.push({
        id: 'casa',
        name: t('Cliente de la casa'),
        line: t('{fav} de tus {visits} visitas fueron a {name}. Allí ya no te traen la carta.', {
          fav: formatNumber(fav.visits),
          visits: formatNumber(visits),
          name: fav.name,
        }),
        score: fav.visits / visits / 0.5,
      });
    }
    if (restaurants.distinctRestaurants >= 5) {
      candidates.push({
        id: 'explorador',
        name: t('Explorador de buffets'),
        line: t('Has probado {n} restaurantes distintos. Ningún buffet está a salvo.', {
          n: formatNumber(restaurants.distinctRestaurants),
        }),
        score: restaurants.distinctRestaurants / 5,
      });
    }
    const steady = weeksSoFar >= 8 ? weeksActive / weeksSoFar / 0.6 : 0;
    if (streak >= 6 || steady >= 1) {
      candidates.push({
        id: 'fiel',
        name: t('Fiel a la cita'),
        line:
          streak >= 2
            ? t('Hubo sushi en {weeks} semanas, {streak} de ellas seguidas. Lo tuyo es costumbre.', {
                weeks: formatNumber(weeksActive),
                streak: formatNumber(streak),
              })
            : t('Hubo sushi en {weeks} semanas. Lo tuyo es costumbre.', { weeks: formatNumber(weeksActive) }),
        score: Math.max(streak / 6, steady),
      });
    }
    if (visits >= 10 && avgPerVisit > 0 && avgPerVisit <= 14) {
      candidates.push({
        id: 'francotirador',
        name: t('Francotirador'),
        line: t('{avg} piezas de media en {visits} visitas. Pocas y bien elegidas.', {
          avg: formatNumber(avgPerVisit),
          visits: formatNumber(visits),
        }),
        score: 14 / avgPerVisit,
      });
    }
    if (perPiece !== null && perPiece <= 0.6) {
      candidates.push({
        id: 'chollos',
        name: t('Cazachollos'),
        line: t('Te sale a {price} la pieza. Sabes dónde se come bien por poco.', { price: formatPrice(perPiece) }),
        score: 0.6 / perPiece,
      });
    }
    if (perPiece !== null && perPiece >= 1.2) {
      candidates.push({
        id: 'paladar',
        name: t('Paladar fino'),
        line: t('Te sale a {price} la pieza. Tú vas a por calidad.', { price: formatPrice(perPiece) }),
        score: perPiece / 1.2,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return (
    candidates[0] || {
      id: 'ruta',
      name: t('Sushero en ruta'),
      line: t('Un año con sushi de por medio. El que viene, más.'),
      score: 0,
    }
  );
}

// Ranking global, como getGlobalRanking de la app: puestos «de competición»
// (los empatados comparten puesto) y percentil entre 0 y 100.
export function rankingFromCounts(totalUsers, usersAbove) {
  const position = usersAbove + 1;
  const percentile =
    totalUsers > 1 ? Math.round(((totalUsers - position) / (totalUsers - 1)) * 100) : 100;
  return { position, totalUsers, percentile: Math.min(100, Math.max(0, percentile)) };
}
