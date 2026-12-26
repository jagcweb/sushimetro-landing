/*
 * Calculadora de sushi de sushimetro.app (español e inglés, según el lang de la página).
 *
 * Las piezas por persona son las cifras orientativas del artículo del blog
 * «¿Cuántas piezas de sushi se comen en un buffet libre?»: si cambian allí,
 * hay que cambiarlas aquí. No se guarda ni se envía nada.
 */
(function () {
  'use strict';

  var EN = /^en/i.test(document.documentElement.lang);
  var RANGOS = {
    buffet: { poco: [15, 25], normal: [25, 40], mucho: [40, 60] },
    domicilio: { poco: [12, 14], normal: [14, 18], mucho: [18, 20] }
  };
  var T = EN ? {
    nadie: 'Add at least one person.',
    rango: function (a, b) { return a + '–' + b; },
    buffet: function (n) { return 'pieces for the whole table. For the first round, order about ' + n + ' and adjust from there.'; },
    domicilio: 'pieces for the whole table, if sushi is the whole meal.',
    precio: 'Enter both prices.',
    rentable: function (n) { return (n === 1 ? 'piece' : 'pieces') + ' per person: from there on, you have eaten what the buffet costs.'; }
  } : {
    nadie: 'Pon al menos una persona.',
    rango: function (a, b) { return a + '–' + b; },
    buffet: function (n) { return 'piezas para toda la mesa. En la primera ronda, pedid unas ' + n + ' y ajustad después.'; },
    domicilio: 'piezas para toda la mesa, si el sushi es toda la comida.',
    precio: 'Escribe los dos precios.',
    rentable: function (n) { return (n === 1 ? 'pieza' : 'piezas') + ' por persona: a partir de ahí ya has comido lo que cuesta el buffet.'; }
  };

  function el(id) { return document.getElementById(id); }
  function personas(id) {
    var n = parseInt(el(id).value, 10);
    return isFinite(n) && n > 0 ? Math.min(n, 99) : 0;
  }
  function precio(id) {
    var n = parseFloat(String(el(id).value).replace(',', '.'));
    return isFinite(n) && n > 0 ? n : 0;
  }
  function mostrar(num, txt, valor, texto) {
    el(num).textContent = valor;
    el(num).hidden = !valor;
    el(txt).textContent = texto;
  }

  function calcularPiezas() {
    var donde = el('donde').value === 'domicilio' ? 'domicilio' : 'buffet';
    var min = 0, max = 0;
    ['poco', 'normal', 'mucho'].forEach(function (k) {
      var n = personas(k);
      min += n * RANGOS[donde][k][0];
      max += n * RANGOS[donde][k][1];
    });
    if (!max) return mostrar('piezasNum', 'piezasTxt', '', T.nadie);
    // Primera ronda: un tercio de lo que se suele comer, como aconseja el blog.
    mostrar('piezasNum', 'piezasTxt', T.rango(min, max),
      donde === 'buffet' ? T.buffet(Math.round((min + max) / 6)) : T.domicilio);
  }

  function calcularRentable() {
    var buffet = precio('precioBuffet'), pieza = precio('precioPieza');
    if (!buffet || !pieza) return mostrar('rentableNum', 'rentableTxt', '', T.precio);
    var n = Math.ceil(buffet / pieza - 1e-9);
    mostrar('rentableNum', 'rentableTxt', String(n), T.rentable(n));
  }

  ['donde', 'poco', 'normal', 'mucho'].forEach(function (id) { el(id).addEventListener('input', calcularPiezas); });
  ['precioBuffet', 'precioPieza'].forEach(function (id) { el(id).addEventListener('input', calcularRentable); });
  calcularPiezas();
  calcularRentable();
})();
