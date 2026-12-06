// El reproductor de «Tu año en sushi»: el resumen en diapositivas a pantalla
// completa, como una historia, que acaba con la cuenta del año.
//
// Controles: tocar a la derecha (o →) pasa, a la izquierda (o ←) vuelve,
// mantener pulsado pausa, deslizar a los lados cambia de diapositiva y hacia
// abajo cierra. El botón «atrás» del móvil también cierra. Con «reducir
// movimiento» no pasa sola ni anima nada.

import { WEEKDAY_ORDER, formatLength, formatWeight, getTitleForLevel } from './resumen.js';
import { barcodeBars, cardFileName, receiptRows, renderCard, thanksLine, totalLine } from './tarjeta.js';
import {
  MONTH_INITIALS,
  WEEKDAY_INITIALS,
  capitalize,
  formatDay,
  formatNumber,
  formatOrdinal,
  formatPercent,
  formatPrice,
  fullDay,
  monthName,
  t,
  tn,
  weekdayName,
} from './i18n.js';

const NBSP = ' ';
const n = formatNumber;

export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

// «12 piezas» / «12 pieces», sin que el número se quede solo en otra línea.
const plural = (count, one, many) => `${n(count)}${NBSP}${t(count === 1 ? one : many)}`;
// «98,7 m» y «37 kg» sin que la unidad se quede sola en otra línea.
const nb = (text) => text.replace(/ (?=\S+$)/, NBSP);
const longestWord = (text) => Math.max(...String(text).split(/\s+/).map((w) => [...w].length));
const paragraphs = (list) =>
  list.length ? `<div class="d-datos">${list.map((line) => `<p>${line}</p>`).join('')}</div>` : '';

// ─── Piezas sueltas de las diapositivas ───

// Número grande que cuenta desde 0 (o desde `from`) al aparecer. El lector de
// pantalla lee el valor final, que va aparte.
function cifra(value, text, { format = 'n', from = 0, cls = '' } = {}) {
  return (
    `<p class="d-cifra${cls ? ` ${cls}` : ''}" style="--len:${Math.max(2, [...text].length)}">` +
    `<span aria-hidden="true" data-cuenta="${value}" data-formato="${format}" data-desde="${from}">${esc(text)}</span>` +
    `<span class="visually-hidden">${esc(text)}</span></p>`
  );
}

const FORMATS = {
  n: (v) => n(Math.round(v)),
  e0: (v) => formatPrice(v, 0),
  e2: (v) => formatPrice(v, 2),
  ord: (v) => formatOrdinal(v),
};

function comparisonLines(s) {
  const out = [];
  const length = s.lengthComparison;
  const weight = s.weightComparison;
  if (length) {
    const line = length.more ? 'En fila medirían {len}: más que {what}.' : 'En fila medirían {len}: como {what}.';
    out.push(t(line, { len: nb(formatLength(s.meters)), what: t(length.what) }));
  }
  if (weight) {
    const line = length
      ? weight.more
        ? 'Y pesarían {kg}: más que {what}.'
        : 'Y pesarían {kg}: como {what}.'
      : weight.more
        ? 'Pesarían {kg}: más que {what}.'
        : 'Pesarían {kg}: como {what}.';
    out.push(t(line, { kg: nb(formatWeight(s.kg)), what: t(weight.what) }));
  }
  return out;
}

function changeLine(s) {
  const prev = s.year - 1;
  if (s.changePct === null) return s.totalUntilEnd === s.pieces ? t('Es tu primer año en Sushimetro.') : null;
  if (s.pieces === s.prevPieces) return t('Las mismas que en {prev}.', { prev });
  const pct = formatPercent(Math.abs(s.changePct));
  if (s.changePct === 0) return t('Casi las mismas que en {prev}.', { prev });
  if (s.changePct > 0) {
    return s.ongoing
      ? t('Ya llevas un {pct} más que en todo {prev}.', { pct, prev })
      : t('Un {pct} más que en {prev}.', { pct, prev });
  }
  return s.ongoing
    ? t('De momento, un {pct} menos que en {prev}.', { pct, prev })
    : t('Un {pct} menos que en {prev}.', { pct, prev });
}

// Columnas de una gráfica de barras: una sola destacada y el resto apagadas.
function barColumns(values, { labels, best, future = () => false }) {
  const max = Math.max(1, ...values);
  return values
    .map((v, i) => {
      const isFuture = future(i);
      const h = isFuture || v <= 0 ? 0 : Math.max(3, Math.round((v / max) * 100));
      const isBest = i === best;
      return (
        `<div class="barra${isBest ? ' is-mejor' : ''}${isFuture ? ' is-futura' : ''}" style="--h:${h}%;--i:${i}">` +
        `<div class="barra-pista">${h ? '<i></i>' : ''}${isBest ? `<b class="barra-valor">${n(v)}</b>` : ''}</div>` +
        `<span class="barra-eje">${labels[i]}</span></div>`
      );
    })
    .join('');
}

const table = (caption, head, rows) =>
  `<table class="d-tabla visually-hidden"><caption>${caption}</caption><thead><tr>${head
    .map((h) => `<th scope="col">${h}</th>`)
    .join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;

function monthChart(s) {
  const columns = barColumns(s.monthPieces, {
    labels: MONTH_INITIALS,
    best: s.bestMonth.index,
    future: (i) => i > s.lastMonth,
  });
  const rows = s.monthPieces
    .map((p, i) =>
      i > s.lastMonth ? '' : `<tr><th scope="row">${capitalize(monthName(i))}</th><td>${n(p)}</td><td>${n(s.monthVisits[i])}</td></tr>`
    )
    .filter(Boolean);
  return (
    `<div class="barras" aria-hidden="true">${columns}</div>` +
    table(t('Piezas y visitas por mes'), [t('Mes'), t('Piezas'), t('Visitas')], rows)
  );
}

function weekdayChart(s) {
  const columns = barColumns(
    WEEKDAY_ORDER.map((d) => s.weekdayVisits[d]),
    { labels: WEEKDAY_ORDER.map((d) => WEEKDAY_INITIALS[d]), best: WEEKDAY_ORDER.indexOf(s.favoriteWeekday.index) }
  );
  const rows = WEEKDAY_ORDER.map(
    (d) => `<tr><th scope="row">${capitalize(weekdayName(d))}</th><td>${n(s.weekdayVisits[d])}</td></tr>`
  );
  return (
    `<div class="barras barras-dias" aria-hidden="true">${columns}</div>` +
    table(t('Visitas por día de la semana'), [t('Día'), t('Visitas')], rows)
  );
}

// Calendario del año: una fila por mes y un cuadrado por semana.
function calendar(s, withStreak) {
  const byMonth = Array.from({ length: 12 }, () => []);
  s.weeks.forEach((w, i) => byMonth[w.month].push({ ...w, i }));
  const state = (w) => (w.future ? ' is-futura' : w.inStreak ? ' is-racha' : w.active ? ' is-activa' : '');
  const row = (m) =>
    `<div class="cal-fila"><span class="cal-mes">${monthName(m, { short: true })}</span>${byMonth[m]
      .map((w) => `<i class="cal-s${state(w)}" style="--i:${w.i}"></i>`)
      .join('')}</div>`;
  const column = (first) => `<div class="cal-col">${[0, 1, 2, 3, 4, 5].map((k) => row(first + k)).join('')}</div>`;
  const legend =
    `<ul class="cal-leyenda"><li><i class="cal-s is-activa"></i>${t('Con sushi')}</li>` +
    (withStreak ? `<li><i class="cal-s is-racha"></i>${t('Tu racha')}</li>` : '') +
    `<li><i class="cal-s"></i>${t('Sin sushi')}</li></ul>`;
  const rows = byMonth
    .map((weeks, m) => {
      const past = weeks.filter((w) => !w.future).length;
      const active = weeks.filter((w) => w.active).length;
      return past
        ? `<tr><th scope="row">${capitalize(monthName(m))}</th><td>${t('{a} de {b}', { a: n(active), b: n(past) })}</td></tr>`
        : '';
    })
    .filter(Boolean);
  return (
    `<div class="cal-bloque" aria-hidden="true"><div class="cal">${column(0)}${column(6)}</div>${legend}</div>` +
    table(t('Semanas con sushi por mes'), [t('Mes'), t('Semanas con sushi')], rows)
  );
}

// Una pila de platos por cada diez visitas, como en un restaurante de cinta.
function plates(visits) {
  const per = Math.max(1, Math.ceil(visits / 120));
  const total = Math.ceil(visits / per);
  const columns = [];
  for (let i = 0; i < total; i += 10) columns.push(Math.min(10, total - i));
  const html = columns
    .map(
      (count, c) =>
        `<div class="pila">${Array.from({ length: count }, (_, k) => `<i style="--i:${c * 10 + k}"></i>`).join('')}</div>`
    )
    .join('');
  const caption = per === 1 ? t('Cada plato es una visita.') : t('Cada plato son {n} visitas.', { n: n(per) });
  return `<div class="platos" aria-hidden="true">${html}</div><p class="d-nota d-pie-platos" aria-hidden="true">${caption}</p>`;
}

// Cinta de restaurante para la portada: [color del plato, color de la pieza].
const PLATES = [
  ['#FF4D4D', '#FF9B73'],
  ['#E8B923', '#FF9B73'],
  ['#B7E34A', '#F4D35E'],
  ['#9FE8D4', '#E5484D'],
  ['#A78BFA', '#FF9B73'],
  ['#F4D35E', '#E5484D'],
  ['#FF4D4D', '#F4D35E'],
  ['#9FE8D4', '#FF9B73'],
];
const conveyor = () =>
  `<div class="d-cinta" aria-hidden="true"><div class="d-cinta-pista">${[...PLATES, ...PLATES]
    .map(([plate, piece]) => `<i style="--c:${plate};--p:${piece}"></i>`)
    .join('')}</div></div>`;

// ─── El tique (también lo usa la página para su vista previa) ───

export function barcodeHtml(weeks) {
  const bars = barcodeBars(weeks)
    .map((w) => (w ? `<i style="--w:${w.toFixed(2)}"></i>` : '<i></i>'))
    .join('');
  return `<div class="ticket-barras" aria-hidden="true"><div class="tb">${bars}</div></div>`;
}

export function ticketHtml(s, ctx = {}) {
  const rows = receiptRows(s, ctx)
    .map(([label, value]) => `<div class="tf"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('');
  return (
    '<div class="ticket">' +
    '<p class="ticket-marca">Sushimetro</p>' +
    `<p class="ticket-titulo">${t(ctx.demo ? 'Cuenta de {year} (ejemplo)' : 'Cuenta de {year}', { year: s.year })}</p>` +
    `<p class="ticket-sub">${esc(s.subtitle)}</p>` +
    `<dl class="ticket-filas">${rows}</dl>` +
    `<p class="ticket-total"><span>${t('Total')}</span><span>${esc(totalLine(s))}</span></p>` +
    barcodeHtml(s.weeks) +
    `<p class="ticket-pie">${t('Cada barra es una semana de tu año')}</p>` +
    `<p class="ticket-gracias">${thanksLine(s)
      .split(/(?<=\.)\s+/)
      .map((part) => `<span>${esc(part)}</span>`)
      .join(' ')}</p>` +
    '<p class="ticket-web">sushimetro.app</p>' +
    '</div>'
  );
}

function canShareFiles() {
  try {
    return (
      !!navigator.canShare &&
      navigator.canShare({ files: [new File([new Uint8Array(1)], 'cuenta.png', { type: 'image/png' })] })
    );
  } catch {
    return false;
  }
}

// ─── Las diapositivas ───

export function buildSlides(s, ctx = {}) {
  const slides = [];
  const add = (id, theme, html, dur = 6500, extra = {}) => slides.push({ id, theme, html, dur, ...extra });
  const r = s.restaurants;
  const now = s.ongoing;
  const finePointer = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;

  // Portada
  const hello = ctx.demo
    ? t('Esto es un ejemplo con datos inventados.')
    : ctx.name
      ? t('Hola, {name}.', { name: esc(ctx.name) })
      : t('Hola.');
  add(
    'portada',
    'noche',
    `<p class="d-ante">${hello}</p>
    <h2 class="d-titulo"><span>${t('Tu')}</span><span class="d-titulo-anio">${s.year}</span><span>${t('en sushi')}</span></h2>
    <p class="d-texto">${esc(s.subtitle)}</p>
    <p class="d-pista">${finePointer ? t('Haz clic o usa las flechas para seguir') : t('Toca para seguir')}</p>
    ${conveyor()}`,
    5000
  );

  // Piezas
  const change = changeLine(s);
  add(
    'piezas',
    'rojo',
    `<p class="d-ante">${now ? t('Este año te has comido') : t('En {year} te comiste', { year: s.year })}</p>
    ${cifra(s.pieces, n(s.pieces))}
    <p class="d-unidad">${s.pieces === 1 ? t('pieza de sushi.') : t('piezas de sushi.')}</p>
    ${paragraphs(comparisonLines(s))}
    ${change ? `<p class="d-nota">${change}</p>` : ''}`
  );

  // Visitas
  const visitLines = [];
  if (s.visits >= 2) {
    visitLines.push(t('Una media de {n} por visita.', { n: plural(s.avgPerVisit, 'pieza', 'piezas') }));
    visitLines.push(t('La primera fue el {day}.', { day: fullDay(s.firstVisit.createdAt) }));
  } else if (s.firstVisit) {
    visitLines.push(t('Fue el {day}.', { day: fullDay(s.firstVisit.createdAt) }));
  }
  add(
    'visitas',
    'noche',
    `<p class="d-ante">${now ? t('Te has sentado a la mesa') : t('Te sentaste a la mesa')}</p>
    ${cifra(s.visits, n(s.visits))}
    <p class="d-unidad">${s.visits === 1 ? t('vez.') : t('veces.')}</p>
    ${paragraphs(visitLines)}
    ${plates(s.visits)}`
  );

  // Récord
  if (s.visits >= 2 && s.bestVisit) {
    const b = s.bestVisit;
    const record = [
      b.restaurant
        ? t('Fue el {day} en {place}.', { day: fullDay(b.createdAt), place: esc(b.restaurant) })
        : t('Fue el {day}.', { day: fullDay(b.createdAt) }),
    ];
    if (s.avgPerVisit > 0 && b.count >= s.avgPerVisit * 1.5) {
      record.push(t('{n} más que tu media.', { n: capitalize(plural(b.count - s.avgPerVisit, 'pieza', 'piezas')) }));
    }
    add(
      'record',
      'oro',
      `<p class="d-ante">${t('Tu mejor visita')}</p>
      ${cifra(b.count, n(b.count))}
      <p class="d-unidad">${b.count === 1 ? t('pieza de una sentada.') : t('piezas de una sentada.')}</p>
      ${paragraphs(record)}`
    );
  }

  // Meses
  if (s.visits >= 2 && s.bestMonth) {
    const m = s.bestMonth;
    const pieces = plural(m.pieces, 'pieza', 'piezas');
    const visits = plural(m.visits, 'visita', 'visitas');
    add(
      'meses',
      'noche',
      `<p class="d-ante">${t('Tu mes más sushero fue')}</p>
      <p class="d-palabra" style="--len:${longestWord(m.name)}">${capitalize(m.name)}</p>
      <p class="d-texto">${t('{pieces} en {visits}.', { pieces, visits })}</p>
      ${monthChart(s)}`,
      8000
    );
  }

  // Día de la semana
  if (s.favoriteWeekday) {
    const f = s.favoriteWeekday;
    // «Los domingos» / «Sundays».
    const days = t('Los {days}', { days: f.name.endsWith('s') ? f.name : `${f.name}s` });
    const line = now ? '{f} de tus {v} visitas han caído en {day}.' : '{f} de tus {v} visitas cayeron en {day}.';
    add(
      'dia',
      'hielo',
      `<p class="d-ante">${t('Tu día para el sushi')}</p>
      <p class="d-palabra" style="--len:${longestWord(days)}">${days}</p>
      <p class="d-texto">${t(line, { f: n(f.visits), v: n(s.visits), day: f.name })}</p>
      ${weekdayChart(s)}`,
      7500
    );
  }

  // Restaurante
  if (r.favorite && r.favorite.visits >= 2) {
    const f = r.favorite;
    const others = r.restaurants.slice(1, 3);
    const top = others.length
      ? `<ol class="d-top" start="2">${others
          .map(
            (o, i) =>
              `<li><span class="d-top-pos">${i + 2}</span><span class="d-top-nombre">${esc(o.name)}</span><span class="d-top-dato">${plural(o.visits, 'visita', 'visitas')}</span></li>`
          )
          .join('')}</ol>`
      : '';
    const visits = plural(f.visits, 'visita', 'visitas');
    const pieces = plural(f.pieces, 'pieza', 'piezas');
    const tried = now ? 'Has probado {n} restaurantes distintos.' : 'Probaste {n} restaurantes distintos.';
    add(
      'restaurante',
      'noche',
      `<p class="d-ante">${t('Tu restaurante de cabecera')}</p>
      <p class="d-nombre" style="--len:${[...f.name].length};--lw:${longestWord(f.name)}">${esc(f.name)}</p>
      <p class="d-texto">${t('{visits} y {pieces}.', { visits, pieces })}</p>
      ${top}
      ${r.distinctRestaurants >= 3 ? `<p class="d-nota">${t(tried, { n: n(r.distinctRestaurants) })}</p>` : ''}`
    );
  }

  // Dinero
  if (r.pricedVisits >= 1) {
    const big = r.totalSpent >= 100;
    const prices = { piece: formatPrice(r.avgPerPiece), visit: formatPrice(r.avgPerVisit) };
    const money = [
      r.pricedVisits >= 2
        ? t(now ? 'Sale a {piece} la pieza y {visit} por visita.' : 'Salió a {piece} la pieza y {visit} por visita.', prices)
        : t(now ? 'Sale a {piece} la pieza.' : 'Salió a {piece} la pieza.', prices),
    ];
    if (r.pricedVisits >= 2 && r.bestValue) {
      const bv = r.bestValue;
      const price = formatPrice(bv.perPiece);
      money.push(
        bv.restaurant
          ? t('Tu visita más rentable: {price} la pieza en {place}.', { price, place: esc(bv.restaurant) })
          : t('Tu visita más rentable: {price} la pieza, el {day}.', { price, day: formatDay(bv.createdAt) })
      );
    }
    add(
      'dinero',
      'wasabi',
      `<p class="d-ante">${now ? t('En sushi llevas gastados') : t('En sushi te gastaste')}</p>
      ${cifra(r.totalSpent, formatPrice(r.totalSpent, big ? 0 : 2), { format: big ? 'e0' : 'e2' })}
      ${paragraphs(money)}
      <p class="d-nota">${
        r.pricedVisits === 1
          ? t('Contando la única visita en la que apuntaste el precio.')
          : t('Contando las {n} visitas en las que apuntaste el precio.', { n: n(r.pricedVisits) })
      }</p>`
    );
  }

  // Racha
  if (s.weeksActive >= 2) {
    const st = s.longestStreak;
    if (st && st.weeks >= 2) {
      const from = new Date(Math.max(st.start, new Date(s.year, 0, 1).getTime()));
      const lastSunday = new Date(st.last);
      lastSunday.setDate(lastSunday.getDate() + 6);
      const yearEnd = new Date(s.year, 11, 31);
      const to = lastSunday > yearEnd ? yearEnd : lastSunday;
      const thisWeek = s.weeks.filter((w) => !w.future).pop();
      const live = now && thisWeek && st.last === thisWeek.start;
      const total = now
        ? t('En total, hubo sushi en {a} de {b} semanas.', { a: n(s.weeksActive), b: n(s.weeksSoFar) })
        : t('En total, hubo sushi en {a} de las {b} semanas del año.', { a: n(s.weeksActive), b: n(s.weeks.length) });
      const when = live
        ? t('Desde el {day} y sigue en marcha.', { day: formatDay(from) })
        : t('Del {from} al {to}.', { from: formatDay(from), to: formatDay(to) });
      add(
        'racha',
        'noche',
        `<p class="d-ante">${t('Tu mejor racha')}</p>
        ${cifra(st.weeks, n(st.weeks), { cls: 'd-cifra-media' })}
        <p class="d-unidad">${t('semanas seguidas con sushi.')}</p>
        <p class="d-texto">${when}</p>
        ${calendar(s, true)}
        <p class="d-nota">${total}</p>`,
        8000
      );
    } else {
      add(
        'racha',
        'noche',
        `<p class="d-ante">${t('Hubo sushi en')}</p>
        ${cifra(s.weeksActive, n(s.weeksActive), { cls: 'd-cifra-media' })}
        <p class="d-unidad">${t('semanas distintas.')}</p>
        <p class="d-texto">${t('Ninguna seguida de otra.')}</p>
        ${calendar(s, false)}`,
        7500
      );
    }
  }

  // Rango (los nombres, como en la app: Shogun, Itamae y Sushi God no se traducen)
  {
    const changed = s.rankAtStart.minPieces !== s.rank.minPieces;
    const startRank = `${t(s.rankAtStart.tier)} ${s.rankAtStart.numeral}`;
    const lead = changed
      ? t(now ? 'Empezaste el año en {rank} y ya estás en' : 'Empezaste el año en {rank} y lo cerraste en', {
          rank: startRank,
        })
      : now
        ? t('Tu rango ahora mismo')
        : t('Cerraste el año en');
    const p = s.rankProgress;
    const next = p.next
      ? t(now ? 'Te faltan {n} para {rank}.' : 'Te faltaban {n} para {rank}.', {
          n: plural(p.remaining, 'pieza', 'piezas'),
          rank: `${t(p.next.tier)} ${p.next.numeral}`,
        })
      : now
        ? t('Has llegado al rango más alto.')
        : t('Llegaste al rango más alto.');
    const level = ctx.level
      ? t(now ? 'Y vas por el nivel {n}: {title}.' : 'Hoy vas por el nivel {n}: {title}.', {
          n: n(ctx.level),
          title: t(getTitleForLevel(ctx.level).title),
        })
      : '';
    const tier = t(s.rank.tier);
    add(
      'rango',
      'noche',
      `<p class="d-ante">${lead}</p>
      <div class="rango" style="--c:${s.rank.color}">
        <div class="sello" aria-hidden="true"><span>${s.rank.numeral}</span></div>
        <p class="d-palabra rango-nombre" style="--len:${longestWord(tier)}">${tier}<span class="visually-hidden"> ${s.rank.numeral}</span></p>
        <div class="rango-barra" aria-hidden="true"><i style="--p:${p.progress}%"></i></div>
      </div>
      <p class="d-texto">${next}</p>
      ${level ? `<p class="d-nota">${level}</p>` : ''}`
    );
  }

  // Ranking global
  if (ctx.ranking) {
    const k = ctx.ranking;
    const line =
      k.position === 1
        ? t('Nadie ha comido más sushi que tú.')
        : k.percentile === 0
          ? t('Queda remontada para el año que viene.')
          : t('Vas por delante del {pct} de la gente.', { pct: formatPercent(k.percentile) });
    add(
      'ranking',
      'morado',
      `<p class="d-ante">${t('En el ranking global de Sushimetro')}</p>
      ${cifra(k.position, formatOrdinal(k.position), { format: 'ord', from: k.totalUsers })}
      <p class="d-unidad">${t('de {n}.', { n: plural(k.totalUsers, 'persona', 'personas') })}</p>
      <p class="d-texto">${line}</p>
      <p class="d-nota">${t('Puesto de hoy, contando todas tus piezas.')}</p>`
    );
  }

  // Perfil
  add(
    'perfil',
    'papel',
    `<p class="d-ante">${t('Tu perfil de {year}', { year: s.year })}</p>
    <p class="d-sello" style="--lw:${longestWord(s.persona.name)}"><span>${esc(s.persona.name)}</span></p>
    <p class="d-texto">${esc(s.persona.line)}</p>`,
    7000
  );

  // La cuenta
  const actions = [];
  if (ctx.demo) {
    if (ctx.verMio) {
      actions.push(
        `<button type="button" class="hb hb-primario" data-accion="mio" data-step="wrapped_ejemplo_mio">${
          ctx.verMio === 'login' ? t('Ver el mío con Google') : t('Ver el mío')
        }</button>`
      );
    }
  } else {
    const share = canShareFiles();
    if (share) {
      actions.push(
        `<button type="button" class="hb hb-primario" data-accion="compartir" data-step="wrapped_compartir">${t('Compartir')}</button>`
      );
    }
    actions.push(
      `<button type="button" class="hb${share ? '' : ' hb-primario'}" data-accion="guardar" data-step="wrapped_guardar">${t('Guardar imagen')}</button>`
    );
  }
  add(
    'cuenta',
    'rojo',
    `<p class="d-ante cuenta-ante">${t('Y ahora, la cuenta.')}</p>
    <div class="impresora">
      <div class="impresora-ranura" aria-hidden="true"></div>
      <div class="impresora-salida"><div class="ticket-sombra">${ticketHtml(s, ctx)}</div></div>
    </div>
    <div class="cuenta-acciones">${actions.join('')}</div>
    <button type="button" class="cuenta-repetir" data-accion="repetir">${t('Ver otra vez')}</button>
    <p class="cuenta-estado" role="status"></p>`,
    0,
    { fixed: true }
  );

  return slides;
}

// ─── El reproductor ───

const ICONS = {
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pause:
    '<svg class="i-pausa" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>',
  play: '<svg class="i-seguir" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10-6.4a1 1 0 0 0 0-1.72l-10-6.4A1 1 0 0 0 8 5.6z" fill="currentColor"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

let ui = null;
let S = null; // la historia abierta
let announceTimer = 0;

// Si se recarga la página con la historia abierta, el historial conserva su
// entrada: se limpia para que «atrás» no se salga de la página.
if (history.state && history.state.historia) history.replaceState(null, '');

function buildUi() {
  const dialog = document.createElement('dialog');
  dialog.className = 'historia';
  dialog.innerHTML = `
    <div class="h-escena">
      <button type="button" class="h-flecha" data-accion="anterior">${ICONS.prev}<span class="visually-hidden">${t('Anterior')}</span></button>
      <div class="h-marco" data-tema="noche">
        <div class="h-progreso" aria-hidden="true"></div>
        <div class="h-cabeza">
          <span class="h-marca"><img src="/assets/icon-96.png" alt="" width="96" height="96" draggable="false" />Sushimetro</span>
          <button type="button" class="h-boton" data-accion="pausa" aria-label="${t('Pausar')}">${ICONS.pause}${ICONS.play}</button>
          <button type="button" class="h-boton" data-accion="cerrar" aria-label="${t('Cerrar')}">${ICONS.close}</button>
        </div>
        <div class="h-diapos"></div>
        <p class="h-anuncio visually-hidden" aria-live="polite" aria-atomic="true"></p>
      </div>
      <button type="button" class="h-flecha" data-accion="siguiente">${ICONS.next}<span class="visually-hidden">${t('Siguiente')}</span></button>
    </div>`;
  document.body.append(dialog);
  const q = (selector) => dialog.querySelector(selector);
  const parts = {
    dialog,
    marco: q('.h-marco'),
    progreso: q('.h-progreso'),
    diapos: q('.h-diapos'),
    anuncio: q('.h-anuncio'),
    pausa: q('[data-accion="pausa"]'),
    cerrar: q('[data-accion="cerrar"]'),
    anterior: q('[data-accion="anterior"]'),
    siguiente: q('[data-accion="siguiente"]'),
  };
  wire(parts);
  return parts;
}

// Texto que se anuncia al lector de pantalla al cambiar de diapositiva.
function announceText(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('[aria-hidden="true"], .d-tabla, .d-pista, button, [role="status"]').forEach((x) => x.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

function announce(text) {
  clearTimeout(announceTimer);
  ui.anuncio.textContent = '';
  announceTimer = setTimeout(() => {
    ui.anuncio.textContent = text;
  }, 80);
}

function countUp(el) {
  const st = S;
  cancelAnimationFrame(st.raf);
  const items = [...el.querySelectorAll('[data-cuenta]')].map((node) => ({
    node,
    to: Number(node.dataset.cuenta),
    from: Number(node.dataset.desde || 0),
    format: FORMATS[node.dataset.formato] || FORMATS.n,
  }));
  if (!items.length) return;
  // Mientras cuenta, si el número es más largo que el final (el puesto del
  // ranking baja desde el total de gente), la letra se encoge para que quepa.
  const paint = (it, value) => {
    const text = it.format(value);
    if (it.node.textContent !== text) it.node.textContent = text;
    const len = [...text].length;
    if (len !== it.len) {
      it.len = len;
      it.node.style.setProperty('--ahora', String(len));
    }
  };
  if (st.reduced) {
    items.forEach((it) => paint(it, it.to));
    return;
  }
  const t0 = performance.now();
  const DURATION = 1100;
  const step = (t) => {
    if (S !== st) return;
    const k = Math.min(1, (t - t0) / DURATION);
    const eased = 1 - Math.pow(1 - k, 4);
    items.forEach((it) => paint(it, k < 1 ? it.from + (it.to - it.from) * eased : it.to));
    if (k < 1) st.raf = requestAnimationFrame(step);
  };
  items.forEach((it) => paint(it, it.from));
  st.raf = requestAnimationFrame(step);
}

function show(i) {
  const st = S;
  const current = st.slides[i];
  st.index = i;
  st.slides.forEach((slide, k) => {
    slide.el.hidden = k !== i;
  });
  ui.marco.dataset.tema = current.theme;

  const segments = ui.progreso.children;
  for (let k = 0; k < segments.length; k++) {
    segments[k].classList.remove('is-activa', 'is-fija');
    segments[k].classList.toggle('is-hecha', k < i);
  }
  const segment = segments[i];
  segment.style.setProperty('--dur', `${current.dur}ms`);
  void segment.offsetWidth; // para que la barra vuelva a empezar aunque sea la misma diapositiva
  segment.classList.add(current.fixed || st.reduced ? 'is-fija' : 'is-activa');

  ui.anterior.setAttribute('aria-disabled', String(i === 0));
  ui.siguiente.setAttribute('aria-disabled', String(i === st.slides.length - 1));
  announce(t('{i} de {total}. {text}', { i: i + 1, total: st.slides.length, text: current.anuncio }));
  countUp(current.el);
}

const next = () => {
  if (S && S.index < S.slides.length - 1) show(S.index + 1);
};
const prev = () => {
  if (S) show(Math.max(0, S.index - 1));
};

function syncPause() {
  ui.marco.classList.toggle('is-pausada', S.pauses.size > 0);
  const byUser = S.pauses.has('usuario');
  ui.pausa.setAttribute('aria-label', byUser ? t('Seguir') : t('Pausar'));
  ui.pausa.classList.toggle('is-pausada', byUser);
}
const pause = (reason) => {
  if (!S) return;
  S.pauses.add(reason);
  syncPause();
};
const resume = (reason) => {
  if (!S) return;
  S.pauses.delete(reason);
  syncPause();
};
const togglePause = () => (S.pauses.has('usuario') ? resume('usuario') : pause('usuario'));

const onVisibility = () => (document.hidden ? pause('oculta') : resume('oculta'));

function setStatus(text) {
  const el = S && S.slides[S.index].el.querySelector('.cuenta-estado');
  if (el) el.textContent = text;
}

async function save() {
  const st = S;
  try {
    const blob = await st.blob;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = cardFileName(st.stats.year);
    // Dentro del diálogo: con él abierto, el resto de la página está inerte.
    ui.dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (S === st) setStatus(t('Imagen guardada.'));
  } catch {
    if (S === st) setStatus(t('No se ha podido crear la imagen. Vuelve a intentarlo.'));
  }
}

// El enlace va sin idioma: quien lo abra verá la página en el suyo.
const shareText = (s) =>
  t('Mi {year} en sushi: {pieces} en {visits}. ¿Y tú? {url}', {
    year: s.year,
    pieces: tn(s.pieces, '{n} pieza', '{n} piezas'),
    visits: tn(s.visits, '{n} visita', '{n} visitas'),
    url: 'https://sushimetro.app/wrapped/',
  });

async function share() {
  const st = S;
  try {
    // La imagen se prepara al abrir la historia: así se comparte en el mismo
    // toque (Safari no deja compartir si antes hay que esperar).
    const file =
      st.file || new File([await st.blob], cardFileName(st.stats.year), { type: 'image/png' });
    await navigator.share({ files: [file], text: shareText(st.stats) });
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    if (S === st) save();
  }
}

function teardown() {
  if (!S) return;
  cancelAnimationFrame(S.raf);
  clearTimeout(announceTimer);
  const opener = S.opener;
  S = null;
  ui.marco.classList.remove('is-pausada', 'is-retenida');
  ui.diapos.innerHTML = '';
  ui.progreso.innerHTML = '';
  ui.anuncio.textContent = '';
  document.documentElement.classList.remove('historia-abierta');
  document.removeEventListener('visibilitychange', onVisibility);
  if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
}

function closeNow() {
  if (ui.dialog.open) ui.dialog.close();
  teardown();
}

// La historia ocupa una entrada del historial: «atrás» la cierra y, al
// cerrarla de otra forma, se quita esa entrada.
function requestClose() {
  if (history.state && history.state.historia) history.back();
  else closeNow();
}

function wire(parts) {
  const { dialog, marco, progreso } = parts;

  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('[data-accion]');
    if (!button || !S) return;
    const action = button.dataset.accion;
    if (action === 'anterior') prev();
    else if (action === 'siguiente') next();
    else if (action === 'pausa') togglePause();
    else if (action === 'cerrar') requestClose();
    else if (action === 'repetir') show(0);
    else if (action === 'compartir') share();
    else if (action === 'guardar') save();
    else if (action === 'mio') {
      // En el mismo clic: si hay que entrar con Google, la ventana de Google
      // solo se abre si se pide sin esperar a nada.
      const callback = S.ctx.onVerMio;
      dialog.close();
      teardown();
      if (callback) callback();
    }
  });

  dialog.addEventListener('keydown', (e) => {
    if (!S) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    } else if (e.key === ' ' && !e.target.closest('button, a')) {
      e.preventDefault();
      togglePause();
    }
  });

  // Esc cierra el diálogo por su cuenta.
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // ya se ha vuelto a abrir (p. ej. «Ver el mío»)
    teardown();
    if (history.state && history.state.historia) history.back();
  });

  window.addEventListener('popstate', () => {
    if (dialog.open) closeNow();
  });

  progreso.addEventListener('animationend', (e) => {
    if (S && e.animationName === 'llenar' && e.target.parentElement === progreso.children[S.index]) next();
  });

  // Toques, pulsaciones largas y deslizamientos.
  let start = null;
  let holdTimer = 0;
  let holding = false;

  marco.addEventListener('pointerdown', (e) => {
    if (!S || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('button, a')) return;
    start = { x: e.clientX, y: e.clientY, moved: false };
    try {
      marco.setPointerCapture(e.pointerId);
    } catch {
      /* sin captura también funciona */
    }
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      holding = true;
      marco.classList.add('is-retenida');
      pause('hold');
    }, 200);
  });

  marco.addEventListener('pointermove', (e) => {
    if (!start || start.moved) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
      start.moved = true;
      clearTimeout(holdTimer);
    }
  });

  const finish = (e, cancelled) => {
    clearTimeout(holdTimer);
    const begin = start;
    start = null;
    const wasHolding = holding;
    if (holding) {
      holding = false;
      marco.classList.remove('is-retenida');
      resume('hold');
    }
    if (!begin || cancelled || !S) return;
    const dx = e.clientX - begin.x;
    const dy = e.clientY - begin.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (dy > 90 && dy > Math.abs(dx)) {
      requestClose();
      return;
    }
    if (begin.moved || wasHolding) return;
    const rect = marco.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };
  marco.addEventListener('pointerup', (e) => finish(e, false));
  marco.addEventListener('pointercancel', (e) => finish(e, true));
}

// Abre la historia. ctx: { name, level, ranking, demo, verMio, onVerMio }.
export function openStory(stats, ctx = {}) {
  if (!ui) ui = buildUi();
  if (S) teardown();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = buildSlides(stats, ctx);

  ui.diapos.innerHTML = slides
    .map((slide) => `<section class="diapo d-${slide.id}" hidden><div class="d-cuerpo">${slide.html}</div></section>`)
    .join('');
  [...ui.diapos.children].forEach((el, i) => {
    slides[i].el = el;
    slides[i].anuncio = announceText(el);
  });
  ui.progreso.innerHTML = slides.map(() => '<div class="h-seg"><i></i></div>').join('');
  ui.pausa.hidden = reduced;
  ui.dialog.setAttribute('aria-label', t('Tu {year} en sushi', { year: stats.year }));

  S = {
    stats,
    ctx,
    slides,
    index: 0,
    pauses: new Set(),
    reduced,
    raf: 0,
    blob: null,
    file: null,
    opener: document.activeElement,
  };
  syncPause();

  if (!ctx.demo) {
    const st = S;
    st.blob = renderCard(stats, ctx);
    st.blob
      .then((blob) => {
        st.file = new File([blob], cardFileName(stats.year), { type: 'image/png' });
      })
      .catch(() => {});
  }

  document.documentElement.classList.add('historia-abierta');
  document.addEventListener('visibilitychange', onVisibility);
  if (!(history.state && history.state.historia)) history.pushState({ historia: true }, '');
  if (!ui.dialog.open) ui.dialog.showModal();
  show(0);
  (reduced ? ui.cerrar : ui.pausa).focus();
}
