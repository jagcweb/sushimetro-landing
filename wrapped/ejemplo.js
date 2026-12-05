// Historial inventado para «Ver un ejemplo»: siempre el mismo (semilla fija)
// y con la pinta de un año normal de alguien que usa la app, para que salgan
// todas las diapositivas. Mismo formato que las visitas de Firestore.

const mulberry32 = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// [nombre, peso al elegir, precio habitual por persona]
const RESTAURANTES = [
  ['Sakura Buffet', 9, 16.9],
  ['Kaiten Plaza', 5, 21.5],
  ['Nori Bar', 3, 24.9],
  ['Tokio Express', 3, 13.9],
  ['Sushi Kame', 2, 19.5],
  ['Wasabi House', 1, 22.9],
];

// Lunes … domingo: casi siempre viernes o sábado.
const PESO_DIA = [0.5, 0.5, 0.8, 1, 2.3, 3.2, 1.3];

const pick = (rand, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
};

const gauss = (rand) => {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};

// Visitas de un año: semana a semana hasta `until`. `streak` son las semanas
// (índices) con visita segura, para que haya una racha que enseñar.
function yearOfVisits(rand, year, until, { chance, mean, streak = [], record = null }) {
  const logs = [];
  const first = new Date(year, 0, 1);
  const monday = new Date(first);
  monday.setDate(first.getDate() - ((first.getDay() + 6) % 7));

  for (let week = 0; week < 54; week++) {
    const base = new Date(monday);
    base.setDate(monday.getDate() + week * 7);
    const summer = base.getMonth() === 7;
    const forced = streak.includes(week);
    const p = forced ? 1 : summer ? chance * 0.3 : chance;
    const visitsThisWeek = rand() < p ? (rand() < 0.12 ? 2 : 1) : 0;

    for (let v = 0; v < visitsThisWeek; v++) {
      const day = new Date(base);
      day.setDate(base.getDate() + pick(rand, PESO_DIA));
      day.setHours(13 + Math.floor(rand() * 9), Math.floor(rand() * 60), 0, 0);
      if (day.getFullYear() !== year || day >= until) continue;

      const r = RESTAURANTES[pick(rand, RESTAURANTES.map((x) => x[1]))];
      const withPlace = rand() < 0.88;
      const withPrice = withPlace && rand() < 0.72;
      const count = Math.max(8, Math.min(58, Math.round(mean + gauss(rand) * 9)));
      logs.push({
        count,
        createdAt: day,
        restaurant: withPlace ? r[0] : null,
        price: withPrice ? Math.round((r[2] + (rand() - 0.5) * 2) * 10) / 10 : null,
      });
    }
  }

  // Un récord claro, en una visita con restaurante.
  if (record && logs.length > 0) {
    const target = logs.find((l) => l.createdAt.getMonth() === record.month && l.restaurant) || logs[0];
    target.count = record.count;
  }
  return logs;
}

export function buildDemoHistory(year, now = new Date()) {
  const rand = mulberry32(year * 7919);
  const end = new Date(year + 1, 0, 1);
  const until = now < end ? now : end;
  const logs = [
    ...yearOfVisits(rand, year - 2, new Date(year - 1, 0, 1), { chance: 0.22, mean: 20 }),
    ...yearOfVisits(rand, year - 1, new Date(year, 0, 1), { chance: 0.5, mean: 24 }),
    ...yearOfVisits(rand, year, until, {
      chance: 0.68,
      mean: 27,
      streak: [5, 6, 7, 8, 9, 10, 11, 12, 13],
      record: { month: 2, count: 64 },
    }),
  ];
  // De la más reciente a la más antigua, como llegan de Firestore.
  return logs.sort((a, b) => b.createdAt - a.createdAt);
}

// Lo que en una cuenta de verdad viene de user_stats.
export const DEMO_PROFILE = { name: null, level: 27 };
