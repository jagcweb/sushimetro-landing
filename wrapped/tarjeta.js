// La cuenta del año: las filas del tique de la última diapositiva y la misma
// cuenta dibujada como imagen (1080 × 1920, formato historia) para compartirla
// o guardarla.

import { capitalize, currencySymbol, formatNumber, formatOrdinal, formatPrice, isEnglish, NBSP, t } from './i18n.js';

const W = 1080;
const H = 1920;
const INK = '#09090B';
const RED = '#FF4D4D';
const PAPER = '#FFF8ED';
const MONO = '"JetBrains Mono", ui-monospace, Consolas, monospace';
const DISPLAY = '"Archivo Black", "Arial Black", sans-serif';
const SANS = '"Space Grotesk", "Segoe UI", sans-serif';

// «12 piezas» / «12 pieces», con espacio duro.
const plural = (n, one, many) => `${formatNumber(n)}${NBSP}${t(n === 1 ? one : many)}`;

// Filas de la cuenta: solo las que tienen dato.
export function receiptRows(s, ctx = {}) {
  const r = s.restaurants;
  const streak = s.longestStreak ? s.longestStreak.weeks : 0;
  const rows = [
    [t('Piezas'), formatNumber(s.pieces)],
    [t('Visitas'), formatNumber(s.visits)],
  ];
  if (s.visits >= 2) rows.push([t('Media por visita'), formatNumber(s.avgPerVisit)]);
  if (s.visits >= 2 && s.bestVisit) rows.push([t('Mejor visita'), formatNumber(s.bestVisit.count)]);
  if (s.visits >= 2 && s.bestMonth) rows.push([t('Mes estrella'), capitalize(s.bestMonth.name)]);
  if (s.favoriteWeekday) rows.push([t('Día favorito'), capitalize(s.favoriteWeekday.name)]);
  if (r.favorite && r.favorite.visits >= 2) rows.push([t('Restaurante'), r.favorite.name]);
  if (streak >= 2) rows.push([t('Mejor racha'), plural(streak, 'semana', 'semanas')]);
  if (r.pricedVisits > 0) rows.push([t('Gastado'), formatPrice(r.totalSpent)]);
  rows.push([t('Rango'), `${t(s.rank.tier)} ${s.rank.numeral}`]);
  if (ctx.ranking) rows.push([t('Ranking'), formatOrdinal(ctx.ranking.position)]);
  rows.push([t('Perfil'), s.persona.name]);
  return rows;
}

export const totalLine = (s) => plural(s.pieces, 'pieza', 'piezas');

export const thanksLine = (s) => {
  if (s.visits >= 3) return t('Gracias por tu visita. Y por las otras {n}.', { n: formatNumber(s.visits - 1) });
  return s.visits === 2 ? t('Gracias por tu visita. Y por la otra.') : t('Gracias por tu visita.');
};

export const cardFileName = (year) => `sushimetro-${year}.png`;

// Código de barras: una barra por semana del año, más gruesa cuantas más
// piezas. Las semanas sin sushi son una raya fina y las que aún no han llegado
// no tienen barra (0). Devuelve el grosor de cada barra respecto a su hueco.
export function barcodeBars(weeks) {
  const max = Math.max(1, ...weeks.map((w) => w.pieces || 0));
  return weeks.map((w) => {
    if (w.future) return 0;
    return w.active ? 0.3 + 0.55 * ((w.pieces || 0) / max) : 0.1;
  });
}

// ─── Imagen ───

// El canvas solo usa una fuente si ya está cargada: se piden antes (con un
// tope de 3 s, para no dejar la imagen colgada si Google Fonts no responde).
async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  // En inglés, con el símbolo de la moneda por si va en otra parte de la fuente.
  const sample = `Piezas 0123456789 €.,ºáéíóúñÁ${isEnglish ? currencySymbol : ''}`;
  const all = Promise.all([
    document.fonts.load(`500 34px ${MONO}`, sample),
    document.fonts.load(`700 34px ${MONO}`, sample),
    document.fonts.load(`88px ${DISPLAY}`, sample),
    document.fonts.load(`600 36px ${SANS}`, sample),
  ]);
  await Promise.race([all, new Promise((resolve) => setTimeout(resolve, 3000))]).catch(() => {});
}

// Recorta el texto con «…» si no cabe en el ancho dado.
function fit(g, text, maxWidth) {
  if (g.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && g.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function dottedLeader(g, from, to, y) {
  if (to - from < 12) return;
  g.save();
  g.fillStyle = 'rgba(9, 9, 11, 0.45)';
  for (let x = from; x <= to; x += 13) {
    g.beginPath();
    g.arc(x, y, 2.4, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function dashedLine(g, x0, x1, y) {
  g.save();
  g.strokeStyle = 'rgba(9, 9, 11, 0.35)';
  g.lineWidth = 3;
  g.setLineDash([12, 10]);
  g.beginPath();
  g.moveTo(x0, y);
  g.lineTo(x1, y);
  g.stroke();
  g.restore();
}

// Papel del tique con los bordes de arriba y de abajo en dientes de sierra.
function paperPath(g, x0, y0, x1, y1, tooth = 30, depth = 15) {
  g.beginPath();
  g.moveTo(x0, y0 + depth);
  for (let x = x0; x < x1; x += tooth) {
    g.lineTo(x + tooth / 2, y0);
    g.lineTo(x + tooth, y0 + depth);
  }
  g.lineTo(x1, y1 - depth);
  for (let x = x1; x > x0; x -= tooth) {
    g.lineTo(x - tooth / 2, y1);
    g.lineTo(x - tooth, y1 - depth);
  }
  g.closePath();
}

// Dibuja la cuenta y devuelve un Blob PNG.
export async function renderCard(s, ctx = {}) {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  g.textBaseline = 'alphabetic';

  g.fillStyle = RED;
  g.fillRect(0, 0, W, H);

  // Título y pie, sobre el rojo.
  g.fillStyle = INK;
  g.font = `88px ${DISPLAY}`;
  g.fillText(t('MI {year}', { year: s.year }), 120, 182);
  g.fillText(t('EN SUSHI'), 120, 274);
  g.font = `600 36px ${SANS}`;
  g.fillText(t('Cuenta tus piezas en sushimetro.app'), 120, H - 104);

  // Medidas de la cuenta: el alto depende del número de filas.
  const rows = receiptRows(s, ctx);
  const x0 = 120;
  const x1 = 960;
  const L = 184;
  const R = 896;
  const CX = W / 2;
  const areaTop = 330;
  const areaBottom = H - 170;
  const fixed = 784; // todo menos las filas
  const ROW = Math.min(64, Math.floor((areaBottom - areaTop - fixed) / Math.max(1, rows.length - 1)));
  const height = fixed + (rows.length - 1) * ROW;
  const top = Math.round(areaTop + (areaBottom - areaTop - height) / 2);

  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.28)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 28;
  g.fillStyle = PAPER;
  paperPath(g, x0, top, x1, top + height);
  g.fill();
  g.restore();

  g.fillStyle = INK;
  g.textAlign = 'center';
  g.font = `60px ${DISPLAY}`;
  g.fillText('SUSHIMETRO', CX, top + 110);
  g.font = `500 30px ${MONO}`;
  g.fillText(t('Cuenta de {year}', { year: s.year }), CX, top + 160);
  g.font = `500 26px ${MONO}`;
  g.fillStyle = 'rgba(9, 9, 11, 0.7)';
  g.fillText(s.subtitle, CX, top + 200);
  dashedLine(g, L, R, top + 240);

  rows.forEach(([label, value], i) => {
    const y = top + 306 + i * ROW;
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.font = `500 34px ${MONO}`;
    g.fillText(label, L, y);
    const labelWidth = g.measureText(label).width;
    g.textAlign = 'right';
    g.font = `700 34px ${MONO}`;
    const shown = fit(g, value, R - L - labelWidth - 60);
    g.fillText(shown, R, y);
    dottedLeader(g, L + labelWidth + 16, R - g.measureText(shown).width - 16, y - 9);
  });

  let y = top + 306 + (rows.length - 1) * ROW + 40;
  dashedLine(g, L, R, y);
  y += 62;
  g.fillStyle = INK;
  g.font = `700 44px ${MONO}`;
  g.textAlign = 'left';
  g.fillText(t('Total'), L, y);
  g.textAlign = 'right';
  g.fillText(totalLine(s), R, y);

  y += 50;
  const bars = barcodeBars(s.weeks);
  const slot = (R - L) / bars.length;
  bars.forEach((share, i) => {
    if (!share) return;
    const w = Math.max(2, share * slot);
    g.fillRect(L + i * slot + (slot - w) / 2, y, w, 120);
  });
  y += 120 + 52;

  g.textAlign = 'center';
  g.font = `500 26px ${MONO}`;
  g.fillText(t('Cada barra es una semana de tu año'), CX, y);
  y += 44;
  g.fillText(thanksLine(s), CX, y);
  y += 50;
  g.font = `700 30px ${MONO}`;
  g.fillText('sushimetro.app', CX, y);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png');
  });
}
