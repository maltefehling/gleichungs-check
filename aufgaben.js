/* Gleichungs-Check – gemeinsame Aufgaben-Logik für Schülerseite (index.html) und Lehrerseite (lehrer.html).
   Aufbau wie Wurzel-Check und Terme-Check. Alle Aufgaben sind eigene Zufallsgeneratoren; statt Math.random() benutzen sie rand(),
   damit ein Test aus Testcode + Listennummer exakt reproduzierbar ist. */
"use strict";
const $ = id => document.getElementById(id);
let rand = Math.random;

/* ---------- Reproduzierbarer Zufall ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash32(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^ h2) >>> 0;
}

/* ---------- Hilfsfunktionen ---------- */
const R = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const eq = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

function fmt(x) {
  x = Number(x.toPrecision(12));
  const neg = x < 0; x = Math.abs(x);
  let s = x.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
  let [i, d] = s.split('.');
  if (i.length > 4) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (neg ? '−' : '') + i + (d ? ',' + d : '');
}
/* Nachsichtig bei „=“ (Schülerfeedback 4.11.2026: Rechenweg „4 · 5y + 4 · (−5) = 20y − 20“ oder „x = 12“ wurde nicht gelesen):
   gewertet wird, was nach dem letzten „=“ steht (steht danach nichts, das Stück davor). */
function nachGleich(s) { const p = String(s).split('='); for (let i = p.length - 1; i >= 0; i--) if (p[i].trim()) return p[i]; return ''; }
function parseNum(s) {
  s = nachGleich(s).trim().replace(/[\s  ']/g, '').replace(/^[−–]/, '-').replace(/^\+/, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN;
}
const frac = (z, n) => `<span class="fr"><span>${z}</span><span>${n}</span></span>`;
const ggT = (a, b) => b ? ggT(b, a % b) : Math.abs(a);

/* ================= Gleichungen schön schreiben ================= */
const MI = '−';
const X2 = v => `${v}<sup>2</sup>`;
function glied(c, v, first) {
  const a = Math.abs(c), s = (a === 1 && v ? '' : fmt(a)) + v;
  return first ? (c < 0 ? MI : '') + s : (c < 0 ? ` ${MI} ` : ' + ') + s;
}
/* poly([3, X2('x')], [-5, 'x'], [2, '']) → „3x² − 5x + 2“ */
function poly(...gl) { let out = '', first = true; for (const [c, v] of gl) { if (!c) continue; out += glied(c, v, first); first = false; } return out || '0'; }
const pk = n => n < 0 ? `(${MI}${fmt(-n)})` : fmt(n);            // Zahl in einer Malaufgabe, negativ mit Klammer
const zf = n => (n < 0 ? MI : '') + fmt(Math.abs(n));           // Zahl mit echtem Minuszeichen
const sgn = () => pick([1, -1]);
const big = s => `<div class="big">${s}</div>`;
const KL = p => poly([1, 'x'], [p, '']);                          // x + p bzw. x − p
const op = (n, was = '') => { const z = Math.abs(n) === 1 && was ? '' : fmt(Math.abs(n)); return n < 0 ? `+ ${z}${was}` : `${MI} ${z}${was}`; };   // Umformung, die n wegschafft
const U = s => `&nbsp;&nbsp;<span class="um">| ${s}</span>`;    // Umformungsangabe hinter der Zeile
const Lm = arr => arr.length ? `L = { ${[...arr].sort((a, b) => a - b).map(zf).join(' ; ')} }` : 'L = { }';
const xi = i => `x<sub>${i}</sub>`;
/* Tipps: Array = ein Schritt je Zeile (Malte 30.11.2026, wie Kl. 8 Flächen) */
const tippHtml = h => Array.isArray(h) ? h.map(z => `<div class="tz">${z}</div>`).join('') : h;

/* ---------- Die vier Lösungswege (Landkarte aus II.3c) ---------- */
const WEGE = ['Wurzel ziehen', 'x ausklammern – Satz vom Nullprodukt', 'binomische Formel rückwärts', 'Ecke ergänzen oder abc-Formel'];
const ST = c => `<span class="stein ${c}"></span>`;
const LANDKARTE = `<div class="landkarte"><b>So wählst du den Weg:</b><div>① Ordne: Bring alles auf eine Seite. Rechts steht 0.</div><div>② Schau dir die Steine an:</div>
  <div>${ST('r')}${ST('b')} grüner Stein fehlt → <b>Wurzel ziehen</b> (auch bei „Klammer im Quadrat = Zahl“)</div>
  <div>${ST('r')}${ST('g')} blauer Stein fehlt → <b>x ausklammern – Satz vom Nullprodukt</b></div>
  <div>${ST('r')}${ST('g')}${ST('b')} alle drei → Ist es eine binomische Formel?</div>
  <div style="padding-left:2.6em">Ja → <b>binomische Formel rückwärts</b></div>
  <div style="padding-left:2.6em">Nein → <b>Ecke ergänzen oder abc-Formel</b></div>
  <div class="muted"><small>${ST('r')} rot = x² · ${ST('g')} grün = x allein · ${ST('b')} blau = Zahl allein</small></div></div>`;

/* ---------- Bausteine einer Aufgabe ----------
   Jede Aufgabe besteht aus Teilen (parts), die der Reihe nach ①②③ abgefragt werden:
   wahl   – Auswahl (Lösungsweg oder Gleichung): opts, ans (Index)
   num    – eine Zahl: label, ans, pre, post, runden
   menge  – Lösungsmenge: ans = Array (leer = keine Lösung), runden
   anzahl – zwei / eine / keine Lösung: ans = 2|1|0
   Eingabe je Teil als Text in a.v[i]: wahl → Index, num → Zahl, menge → „x1|x2“ oder „∅“, anzahl → 2|1|0 */
const wahlWeg = ans => ({ k: 'wahl', frage: 'Welcher Lösungsweg ist der geschickteste?', opts: WEGE, ans, weg: true });
const menge = (ans, runden = false) => ({ k: 'menge', frage: runden ? 'Löse. Runde auf zwei Stellen nach dem Komma.' : 'Löse. Gib die Lösungsmenge an.', ans, runden });
const TQ = o => Object.assign({ type: 'quad' }, o);
/* Fälle beim Wurzelziehen: „x + p = k“ und „x + p = −k“, je in eigener Zeile */
function zweiFaelle(p, k, links = KL(p)) {
  if (k === 0) return [`${links} = 0${p ? U(op(p)) : ''}`, `x = ${zf(-p)}`];
  return [`Fall 1: ${links} = ${fmt(k)}${p ? U(op(p)) : ''}`, `x = ${zf(k - p)}`, `Fall 2: ${links} = ${MI}${fmt(k)}${p ? U(op(p)) : ''}`, `x = ${zf(-k - p)}`];
}
/* abc-Formel Schritt für Schritt (eine Gleichung je Zeile) */
function abcWeg(a, b, c, runden = false) {
  const D = b * b - 4 * a * c, out = [`a = ${zf(a)}`, `b = ${zf(b)}`, `c = ${zf(c)}`, `D = b<sup>2</sup> ${MI} 4 · a · c`,
    `D = ${pk(b)}<sup>2</sup> ${MI} 4 · ${pk(a)} · ${pk(c)}`, `D = ${fmt(b * b)} ${4 * a * c < 0 ? '+' : MI} ${fmt(Math.abs(4 * a * c))}`, `D = ${zf(D)}`];
  if (D < 0) return out.concat(['D ist negativ – keine Lösung', 'L = { }']);
  const w = Math.sqrt(D), wTxt = Number.isInteger(w) ? fmt(w) : `${fmt(Math.round(w * 1000) / 1000)}…`;
  out.push(`√D = ${wTxt}`);
  const r = v => runden ? fmt(Math.round(v * 100) / 100) : zf(v);
  if (D === 0) return out.concat([`x = ${frac(zf(-b), fmt(2 * a))}`, `x = ${r(-b / (2 * a))}`, `L = { ${r(-b / (2 * a))} }`]);
  const x1 = (-b + w) / (2 * a), x2 = (-b - w) / (2 * a);
  return out.concat([`${xi(1)} = ${frac(`${zf(-b)} + ${wTxt}`, zf(2 * a))}`, `${xi(1)} ${runden ? '≈' : '='} ${r(x1)}`,
    `${xi(2)} = ${frac(`${zf(-b)} ${MI} ${wTxt}`, zf(2 * a))}`, `${xi(2)} ${runden ? '≈' : '='} ${r(x2)}`,
    `L = { ${[x1, x2].sort((u, v) => u - v).map(r).join(' ; ')} }`]);
}

/* ---------- Flächenbilder (Skizzen, nicht maßstabsgetreu) ----------
   Beschriftung mit weißer Kontur (paint-order), Erweiterung gelb, Bestand blau bzw. grün. */
const SVGT = (x, y, t, anchor = 'middle', size = 15) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="700" fill="#1d2b36" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="system-ui,sans-serif">${t}</text>`;
const SVGR = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#1d2b36" stroke-width="1.6" ${extra}/>`;
const svgBox = inner => `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Skizze">${inner}<text x="236" y="196" text-anchor="end" font-size="9" fill="#6b7785" font-family="system-ui,sans-serif">nicht maßstabsgetreu</text></svg>`;
function skizzePool(a, b) {   // Pool a × b oben links, um x nach rechts und unten verlängert
  return svgBox(SVGR(48, 22, 182, 150, '#fde68a') + SVGR(48, 22, 135, 105, '#7cc4ea') +
    `<line x1="183" y1="22" x2="183" y2="172" stroke="#1d2b36" stroke-dasharray="4 3"/><line x1="48" y1="127" x2="230" y2="127" stroke="#1d2b36" stroke-dasharray="4 3"/>` +
    SVGT(115, 79, 'Pool') + SVGT(115, 17, `${b} m`) + SVGT(206, 17, 'x') + SVGT(42, 79, `${a} m`, 'end') + SVGT(42, 155, 'x', 'end') +
    SVGT(206, 102, 'neu', 'middle', 12) + SVGT(115, 155, 'neu', 'middle', 12));
}
function skizzeRahmen(a, b) {   // Beet in der Mitte, Weg der Breite x rundherum
  return svgBox(SVGR(20, 22, 200, 150, '#e7dcc4') + SVGR(55, 52, 130, 90, '#86c98a') +
    SVGT(120, 104, 'Beet') + SVGT(120, 70, `${b} m`) + SVGT(178, 128, `${a} m`, 'end') +
    SVGT(37, 102, 'x') + SVGT(203, 102, 'x') + SVGT(120, 43, 'x') + SVGT(120, 163, 'x') + SVGT(26, 40, 'Kiesweg', 'start', 11));
}
function skizzeZweiQ(d) {   // kleines Quadrat x, großes Quadrat x + d
  return svgBox(SVGR(15, 85, 80, 80, '#86c98a') + SVGR(110, 40, 125, 125, '#7cc4ea') +
    SVGT(55, 130, 'klein', 'middle', 12) + SVGT(172, 108, 'groß', 'middle', 12) +
    SVGT(55, 80, 'x') + SVGT(172, 34, `x + ${d}`) + SVGT(10, 130, 'x', 'end'));
}

/* ---------- Aufgabengeneratoren ---------- */
const G = {
  /* ===== II.1a Reinquadratische Gleichungen ===== */
  reinNull() {
    let a, k; do { a = R(2, 5); k = R(2, 9); } while (a * k * k > 200);
    const c = a * k * k;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a}${X2('x')} ${MI} ${c} = 0`), parts: [wahlWeg(0), menge([-k, k])],
      hint: ['Stelle x² allein.', '① Bring die Zahl auf die andere Seite.', '② Teile durch die Zahl vor x².', '③ Ziehe die Wurzel.', 'Denk an die negative Lösung.'],
      sol: [`${a}${X2('x')} ${MI} ${c} = 0${U('+ ' + c)}`, `${a}${X2('x')} = ${c}${U(': ' + a)}`, `${X2('x')} = ${k * k}`, `Fall 1: x = ${k}`, `Fall 2: x = ${MI}${k}`, Lm([-k, k])] });
  },
  reinGleich() {
    let a, k; do { a = R(2, 6); k = R(2, 9); } while (a * k * k > 250);
    const c = a * k * k;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a}${X2('x')} = ${c}`), parts: [wahlWeg(0), menge([-k, k])],
      hint: ['① Teile durch die Zahl vor x².', '② Ziehe die Wurzel.', 'Denk an die negative Lösung.'],
      sol: [`${a}${X2('x')} = ${c}${U(': ' + a)}`, `${X2('x')} = ${k * k}`, `Fall 1: x = ${k}`, `Fall 2: x = ${MI}${k}`, Lm([-k, k])] });
  },
  reinPlus() {
    const k = R(3, 12), c = R(2, 30);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${X2('x')} + ${c} = ${c + k * k}`), parts: [wahlWeg(0), menge([-k, k])],
      hint: [`① Rechne ${MI}&nbsp;${c} auf beiden Seiten.`, '② Ziehe die Wurzel.', 'Denk an die negative Lösung.'],
      sol: [`${X2('x')} + ${c} = ${c + k * k}${U(MI + ' ' + c)}`, `${X2('x')} = ${k * k}`, `Fall 1: x = ${k}`, `Fall 2: x = ${MI}${k}`, Lm([-k, k])] });
  },
  reinKeine() {   // nur Übung
    const a = R(2, 5), k = R(2, 6), c = a * k * k;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a}${X2('x')} + ${c} = 0`), parts: [wahlWeg(0), menge([])],
      hint: ['① Stelle x² allein.', '② Schau auf die rechte Seite: Kann eine Zahl mal sich selbst etwas Negatives ergeben?'],
      sol: [`${a}${X2('x')} + ${c} = 0${U(MI + ' ' + c)}`, `${a}${X2('x')} = ${MI}${c}${U(': ' + a)}`, `${X2('x')} = ${MI}${k * k}`, 'Keine Zahl mal sich selbst ergibt etwas Negatives.', 'L = { }'] });
  },
  reinDez() {   // nur Übung
    const kk = R(2, 9), k = kk / 10, q = kk * kk / 100;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${X2('x')} ${MI} ${fmt(q)} = 0`), parts: [wahlWeg(0), menge([-k, k])],
      hint: [`Welche Zahl mal sich selbst ergibt ${fmt(q)}?`, `Probiere 0,${kk}&nbsp;·&nbsp;0,${kk}.`, 'Denk an die negative Lösung.'],
      sol: [`${X2('x')} ${MI} ${fmt(q)} = 0${U('+ ' + fmt(q))}`, `${X2('x')} = ${fmt(q)}`, `Fall 1: x = ${fmt(k)}`, `Fall 2: x = ${MI}${fmt(k)}`, Lm([-k, k])] });
  },

  /* ===== II.1b Erst umformen, dann Wurzel ===== */
  klammerQ() {
    const p = R(1, 6) * sgn(), k = R(2, 9);
    return TQ({ title: 'Löse die Gleichung.', q: big(`(${KL(p)})<sup>2</sup> = ${k * k}`), parts: [wahlWeg(0), menge([k - p, -k - p])],
      hint: ['Lass die Klammer stehen und ziehe die Wurzel.', 'Es gibt zwei Fälle:', `Fall 1: ${KL(p)} = ${k}`, `Fall 2: ${KL(p)} = ${MI}${k}`],
      sol: [`(${KL(p)})<sup>2</sup> = ${k * k}`, ...zweiFaelle(p, k), Lm([k - p, -k - p])] });
  },
  klammerFaktor() {
    let a, k; do { a = R(2, 4); k = R(2, 8); } while (a * k * k > 200);
    const p = R(1, 5) * sgn();
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a} · (${KL(p)})<sup>2</sup> = ${a * k * k}`), parts: [wahlWeg(0), menge([k - p, -k - p])],
      hint: [`① Stelle die Klammer allein: Teile durch ${a}.`, '② Ziehe die Wurzel.', '③ Rechne beide Fälle aus.'],
      sol: [`${a} · (${KL(p)})<sup>2</sup> = ${a * k * k}${U(': ' + a)}`, `(${KL(p)})<sup>2</sup> = ${k * k}`, ...zweiFaelle(p, k), Lm([k - p, -k - p])] });
  },
  klammerPlus() {   // nur Übung
    const p = R(1, 6) * sgn(), k = R(2, 8), c = R(2, 15);
    return TQ({ title: 'Löse die Gleichung.', q: big(`(${KL(p)})<sup>2</sup> ${MI} ${c} = ${zf(k * k - c)}`), parts: [wahlWeg(0), menge([k - p, -k - p])],
      hint: [`① Stelle die Klammer allein: Rechne +&nbsp;${c} auf beiden Seiten.`, '② Ziehe die Wurzel.', '③ Rechne beide Fälle aus.'],
      sol: [`(${KL(p)})<sup>2</sup> ${MI} ${c} = ${zf(k * k - c)}${U('+ ' + c)}`, `(${KL(p)})<sup>2</sup> = ${k * k}`, ...zweiFaelle(p, k), Lm([k - p, -k - p])] });
  },
  klammerKeine() {   // nur Übung
    const p = R(1, 6) * sgn(), c = R(5, 15), d = R(1, c - 1);
    return TQ({ title: 'Löse die Gleichung.', q: big(`(${KL(p)})<sup>2</sup> + ${c} = ${d}`), parts: [wahlWeg(0), menge([])],
      hint: [`① Stelle die Klammer allein: Rechne ${MI}&nbsp;${c} auf beiden Seiten.`, '② Schau auf die rechte Seite: Kann ein Quadrat negativ sein?'],
      sol: [`(${KL(p)})<sup>2</sup> + ${c} = ${d}${U(MI + ' ' + c)}`, `(${KL(p)})<sup>2</sup> = ${MI}${c - d}`, 'Ein Quadrat ist nie negativ.', 'L = { }'] });
  },

  /* ===== II.2a Satz vom Nullprodukt ===== */
  nullX() {
    const b = R(2, 12) * sgn();
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [b, 'x'])} = 0`), parts: [wahlWeg(1), menge([0, -b])],
      hint: ['Der blaue Stein fehlt.', '① Klammere x aus.', '② Setze jeden Faktor einzeln gleich 0.'],
      sol: [`${poly([1, X2('x')], [b, 'x'])} = 0`, `x · (${KL(b)}) = 0`, 'Fall 1: x = 0', `Fall 2: ${KL(b)} = 0${U(op(b))}`, `x = ${zf(-b)}`, Lm([0, -b])] });
  },
  nullGleich() {
    const a = R(2, 5), m = R(2, 9) * sgn(), am = a * m;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a}${X2('x')} = ${zf(am)}x`), parts: [wahlWeg(1), menge([0, m])],
      hint: ['① Bring alles auf eine Seite.', `② Klammere ${a}x aus.`, '③ Setze jeden Faktor einzeln gleich 0.', 'Teile nie durch x – sonst geht x&nbsp;=&nbsp;0 verloren.'],
      sol: [`${a}${X2('x')} = ${zf(am)}x${U(op(am, 'x'))}`, `${poly([a, X2('x')], [-am, 'x'])} = 0`, `${a}x · (${KL(-m)}) = 0`, `Fall 1: ${a}x = 0`, 'x = 0', `Fall 2: ${KL(-m)} = 0${U(op(-m))}`, `x = ${zf(m)}`, Lm([0, m])] });
  },
  nullFaktoren() {   // nur Übung
    let r, s; do { r = R(1, 9) * sgn(); s = R(1, 9) * sgn(); } while (r === s);
    return TQ({ title: 'Löse die Gleichung.', q: big(`(${KL(-r)}) · (${KL(-s)}) = 0`), parts: [{ k: 'menge', frage: 'Löse mit dem Satz vom Nullprodukt. Gib die Lösungsmenge an.', ans: [r, s] }],
      hint: ['Ein Produkt ist 0, wenn ein Faktor 0 ist.', 'Setze jede Klammer einzeln gleich 0.'],
      sol: [`Fall 1: ${KL(-r)} = 0${U(op(-r))}`, `x = ${zf(r)}`, `Fall 2: ${KL(-s)} = 0${U(op(-s))}`, `x = ${zf(s)}`, Lm([r, s])] });
  },

  /* ===== II.2b Binomische Formel rückwärts ===== */
  binomRueck() {
    let p, k; do { p = R(1, 7) * sgn(); k = R(1, 10); } while (k === Math.abs(p));
    const P = Math.abs(p);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} = ${k * k}`), parts: [wahlWeg(2), menge([k - p, -k - p])],
      hint: ['Prüfe, ob links eine binomische Formel steht:', `① Ist ${p * p} eine Quadratzahl?`, `② Ist das Mittelstück 2&nbsp;·&nbsp;${P}&nbsp;·&nbsp;x?`, '③ Wenn ja: Schreib links die Klammer im Quadrat.', '④ Ziehe die Wurzel und rechne beide Fälle aus.'],
      sol: [`Zahl am Ende: ${p * p} = ${P} · ${P}`, `Mittelstück: 2 · ${P} · x = ${2 * P}x ✓`, `(${KL(p)})<sup>2</sup> = ${k * k}`, ...zweiFaelle(p, k), Lm([k - p, -k - p])] });
  },
  binomNull() {   // nur Übung: eine Lösung
    const p = R(2, 9) * sgn(), P = Math.abs(p);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} = 0`), parts: [wahlWeg(2), menge([-p])],
      hint: ['① Schreib links die Klammer im Quadrat.', '② Rechts steht 0. Deshalb gibt es nur einen Fall.'],
      sol: [`Zahl am Ende: ${p * p} = ${P} · ${P}`, `Mittelstück: 2 · ${P} · x = ${2 * P}x ✓`, `(${KL(p)})<sup>2</sup> = 0`, ...zweiFaelle(p, 0), Lm([-p])] });
  },
  binomForm() {   // nur Übung: x² + 6x + 9 − 64 = 0
    let p, k; do { p = R(1, 6) * sgn(); k = R(2, 9); } while (k === Math.abs(p));
    const P = Math.abs(p);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} ${MI} ${k * k} = 0`), parts: [wahlWeg(2), menge([k - p, -k - p])],
      hint: [`① Bring ${MI}&nbsp;${k * k} nach rechts.`, '② Jetzt steht links eine binomische Formel.', '③ Schreib sie als Klammer im Quadrat.'],
      sol: [`${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} ${MI} ${k * k} = 0${U('+ ' + k * k)}`, `${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} = ${k * k}`, `Mittelstück: 2 · ${P} · x = ${2 * P}x ✓`, `(${KL(p)})<sup>2</sup> = ${k * k}`, ...zweiFaelle(p, k), Lm([k - p, -k - p])] });
  },

  /* ===== II.2c Quadratische Ergänzung (Maltes Weg: alles auf eine Seite, Ecke ergänzen und gleich wieder abziehen) ===== */
  ergaenzung() {
    let s, t; do { s = R(1, 10); t = -R(1, 10); if (rand() < .5) [s, t] = [-t, -s]; } while ((s + t) % 2 !== 0 || s + t === 0 || Math.abs(s + t) > 14);
    const b = -(s + t), q = -s * t, h = b / 2, H = Math.abs(h), R2 = h * h + q, w = Math.sqrt(R2);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [b, 'x'])} = ${q}`), parts: [wahlWeg(3),
      { k: 'num', frage: 'Wenn du die Ecke ergänzt: Welche Zahl ergänzt du und ziehst sie gleich wieder ab?', pre: 'Ecke:', ans: h * h }, menge([s, t])],
      hint: ['① Bring alles auf eine Seite. Rechts steht 0.', `② Halbes Mittelstück: ${H}`, `③ Ecke: ${H}&nbsp;·&nbsp;${H}`, '④ Ergänze die Ecke und ziehe sie gleich wieder ab.'],
      sol: [`${poly([1, X2('x')], [b, 'x'])} = ${q}${U(MI + ' ' + q)}`, `${poly([1, X2('x')], [b, 'x'], [-q, ''])} = 0`, `halbes Mittelstück: ${H}`, `Ecke: ${H} · ${H} = ${H * H}`,
        `${poly([1, X2('x')], [b, 'x'])} + ${H * H} ${MI} ${H * H} ${MI} ${q} = 0`, `(${KL(h)})<sup>2</sup> ${MI} ${R2} = 0${U('+ ' + R2)}`, `(${KL(h)})<sup>2</sup> = ${R2}`, ...zweiFaelle(h, w), Lm([s, t])] });
  },
  ergaenzNull() {
    let s, t; do { s = R(1, 10) * sgn(); t = R(1, 10) * sgn(); } while (s === t || (s + t) % 2 !== 0 || s + t === 0 || Math.abs(s + t) > 14);
    const b = -(s + t), c = s * t, h = b / 2, H = Math.abs(h), R2 = h * h - c, w = Math.sqrt(R2);
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [b, 'x'], [c, ''])} = 0`), parts: [wahlWeg(3),
      { k: 'num', frage: 'Wenn du die Ecke ergänzt: Welche Zahl ergänzt du und ziehst sie gleich wieder ab?', pre: 'Ecke:', ans: h * h }, menge([s, t])],
      hint: [`① Halbes Mittelstück: ${H}`, `② Ecke: ${H}&nbsp;·&nbsp;${H}`, '③ Ergänze die Ecke und ziehe sie gleich wieder ab.'],
      sol: [`halbes Mittelstück: ${H}`, `Ecke: ${H} · ${H} = ${H * H}`, `${poly([1, X2('x')], [b, 'x'])} + ${H * H} ${MI} ${H * H}${glied(c, '', false)} = 0`,
        `(${KL(h)})<sup>2</sup> ${MI} ${R2} = 0${U('+ ' + R2)}`, `(${KL(h)})<sup>2</sup> = ${R2}`, ...zweiFaelle(h, w), Lm([s, t])] });
  },

  /* ===== II.3a abc-Formel ===== */
  abcHalb() {   // 2x² + bx + c = 0 mit einer ganzen und einer „halben“ Lösung
    let r, h; do { r = R(1, 6) * sgn(); h = (2 * R(0, 4) + 1) * sgn(); } while (Math.abs(h + 2 * r) > 13 || h + 2 * r === 0);
    const a = 2, b = -(h + 2 * r), c = h * r;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([a, X2('x')], [b, 'x'], [c, ''])} = 0`), parts: [wahlWeg(3), menge([r, h / 2])],
      hint: ['① Lies a, b und c ab. Das Minus gehört zur Zahl.', '② Rechne D&nbsp;=&nbsp;b²&nbsp;−&nbsp;4ac aus.', '③ Setze in die abc-Formel ein. Der Nenner ist 2&nbsp;·&nbsp;a.'],
      sol: abcWeg(a, b, c) });
  },
  abcEins() {   // x² + bx + c = 0, b ungerade (Ecke wäre ein Bruch)
    let s, t; do { s = R(1, 9) * sgn(); t = R(1, 9) * sgn(); } while ((s + t) % 2 === 0 || Math.abs(s + t) > 11);
    const b = -(s + t), c = s * t;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [b, 'x'], [c, ''])} = 0`), parts: [wahlWeg(3), menge([s, t])],
      hint: ['Alle drei Steine, aber keine binomische Formel.', '① Lies a, b und c ab.', '② Rechne D&nbsp;=&nbsp;b²&nbsp;−&nbsp;4ac aus.', '③ Setze in die abc-Formel ein.'],
      sol: abcWeg(1, b, c) });
  },
  abcRund() {   // nur Übung: runden
    let b, c, D; do { b = R(1, 7) * sgn(); c = -R(1, 9); D = b * b - 4 * c; } while (Number.isInteger(Math.sqrt(D)));
    const w = Math.sqrt(D), r = v => Math.round(v * 100) / 100;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [b, 'x'], [c, ''])} = 0`), parts: [wahlWeg(3), menge([r((-b + w) / 2), r((-b - w) / 2)], true)],
      hint: ['D ist keine Quadratzahl.', 'Nimm den Taschenrechner für √D.', 'Runde erst am Schluss.'], sol: abcWeg(1, b, c, true) });
  },
  abcMinus() {   // nur Übung: a negativ
    let s, t; do { s = R(1, 8) * sgn(); t = R(1, 8) * sgn(); } while (s === t || s + t === 0);
    const b = s + t, c = -s * t;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([-1, X2('x')], [b, 'x'], [c, ''])} = 0`), parts: [wahlWeg(3), menge([s, t])],
      hint: ['Hier ist a&nbsp;=&nbsp;−1.', 'Der Nenner 2&nbsp;·&nbsp;a ist dann −2.'], sol: abcWeg(-1, b, c) });
  },

  /* ===== II.3b Anzahl der Lösungen ===== */
  diskr() {
    const fall = pick([2, 1, 0]); let a = 1, b, c;
    if (fall === 1) { const p = R(1, 7) * sgn(); b = 2 * p; c = p * p; if (rand() < .3) { a = 2; b = 4 * p; c = 2 * p * p; } }
    else if (fall === 2) { do { b = R(1, 9) * sgn(); c = R(-12, 12); } while (c === 0 || b * b - 4 * a * c <= 0); }
    else { do { b = R(1, 8) * sgn(); c = R(1, 20); } while (b * b - 4 * c >= 0); }
    const D = b * b - 4 * a * c, n = D > 0 ? 2 : D === 0 ? 1 : 0;
    return TQ({ title: 'Wie viele Lösungen hat die Gleichung?', q: big(`${poly([a, X2('x')], [b, 'x'], [c, ''])} = 0`),
      parts: [{ k: 'num', frage: 'Berechne die Diskriminante.', pre: 'D =', ans: D }, { k: 'anzahl', frage: 'Wie viele Lösungen gibt es?', ans: n }],
      hint: ['① Lies a, b und c ab.', '② Rechne D&nbsp;=&nbsp;b²&nbsp;−&nbsp;4ac aus.', 'D positiv → zwei Lösungen', 'D&nbsp;=&nbsp;0 → eine Lösung', 'D negativ → keine Lösung'],
      sol: [...abcWeg(a, b, c).slice(0, 7), D > 0 ? 'D > 0 → zwei Lösungen' : D === 0 ? 'D = 0 → eine Lösung' : 'D < 0 → keine Lösung'] });
  },

  /* ===== II.3c Den richtigen Weg wählen – erst ordnen ===== */
  ordBinom() {
    const p = R(2, 8) * sgn();
    return TQ({ title: 'Löse die Gleichung.', q: big(`${X2('x')} + ${p * p} = ${zf(-2 * p)}x`), parts: [wahlWeg(2), menge([-p])],
      hint: ['① Ordne: Bring alles auf eine Seite. Rechts steht 0.', '② Prüfe, ob es eine binomische Formel ist.'],
      sol: [`${X2('x')} + ${p * p} = ${zf(-2 * p)}x${U(op(-2 * p, 'x'))}`, `${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} = 0`, `Mittelstück: 2 · ${Math.abs(p)} · x = ${2 * Math.abs(p)}x ✓`, `(${KL(p)})<sup>2</sup> = 0`, ...zweiFaelle(p, 0), Lm([-p])] });
  },
  ordAbc() {
    let s, t; do { s = R(1, 9) * sgn(); t = R(1, 9) * sgn(); } while (s === t || s + t === 0 || Math.abs(s + t) > 9);
    const b = s + t, c = -s * t;   // x² = bx + c
    return TQ({ title: 'Löse die Gleichung.', q: big(`${X2('x')} = ${poly([b, 'x'], [c, ''])}`), parts: [wahlWeg(3), menge([s, t])],
      hint: ['① Ordne: Bring alles auf eine Seite. Rechts steht 0.', '② Schau dir die Steine an.'],
      sol: [`${X2('x')} = ${poly([b, 'x'], [c, ''])}${U(op(b, 'x'))}`, `${poly([1, X2('x')], [-b, 'x'])} = ${zf(c)}${U(op(c))}`, `${poly([1, X2('x')], [-b, 'x'], [-c, ''])} = 0`, ...abcWeg(1, -b, -c)] });
  },
  ordNull() {
    let m, n; do { m = R(1, 9) * sgn(); n = R(1, 9) * sgn(); } while (m === n);
    const b = m - n;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${poly([1, X2('x')], [m, 'x'])} = ${glied(n, "x", true)}`), parts: [wahlWeg(1), menge([0, -b])],
      hint: ['① Ordne: Bring alles auf eine Seite. Rechts steht 0.', '② Welcher Stein fehlt?'],
      sol: [`${poly([1, X2('x')], [m, 'x'])} = ${glied(n, "x", true)}${U(op(n, 'x'))}`, `${poly([1, X2('x')], [b, 'x'])} = 0`, `x · (${KL(b)}) = 0`, 'Fall 1: x = 0', `Fall 2: ${KL(b)} = 0${U(op(b))}`, `x = ${zf(-b)}`, Lm([0, -b])] });
  },
  ordWurzel() {   // nur Übung: 3x² + 2 = x² + 20
    let a, k, c; do { a = R(2, 4); k = R(2, 7); c = R(1, 12); } while ((a - 1) * k * k + c > 120);
    const d = (a - 1) * k * k + c;
    return TQ({ title: 'Löse die Gleichung.', q: big(`${a}${X2('x')} + ${c} = ${X2('x')} + ${d}`), parts: [wahlWeg(0), menge([-k, k])],
      hint: ['① Bring alle x² auf die linke Seite.', '② Bring alle Zahlen auf die rechte Seite.', '③ Stelle x² allein und ziehe die Wurzel.'],
      sol: [`${a}${X2('x')} + ${c} = ${X2('x')} + ${d}${U(MI + ' ' + X2('x'))}`, `${a - 1 === 1 ? '' : a - 1}${X2('x')} + ${c} = ${d}${U(MI + ' ' + c)}`, ...(a - 1 === 1 ? [] : [`${a - 1}${X2('x')} = ${d - c}${U(': ' + (a - 1))}`]), `${X2('x')} = ${k * k}`, `Fall 1: x = ${k}`, `Fall 2: x = ${MI}${k}`, Lm([-k, k])] });
  },
  /* ===== Nur Probeklassenarbeit (7.12.2026): Aufgabenarten der echten KA2, die es sonst nicht gibt ===== */
  abcRundA() {   // ax² + bx + c = 0 mit a = 2…4, Lösungen runden (wie KA2 Aufgabe 6)
    let a, b, c, D; do { a = R(2, 4); b = R(1, 7) * sgn(); c = -R(1, 9); D = b * b - 4 * a * c; } while (Number.isInteger(Math.sqrt(D)));
    const w = Math.sqrt(D), r = v => Math.round(v * 100) / 100;
    return TQ({ title: 'Löse mit der Lösungsformel (abc-Formel). Runde auf zwei Nachkommastellen.', q: big(`${poly([a, X2('x')], [b, 'x'], [c, ''])} = 0`),
      parts: [wahlWeg(3), menge([r((-b + w) / (2 * a)), r((-b - w) / (2 * a))], true)],
      hint: ['① Lies a, b und c ab. Das Minus gehört zur Zahl.', '② Rechne D&nbsp;=&nbsp;b²&nbsp;−&nbsp;4ac aus.', `③ Der Nenner ist 2&nbsp;·&nbsp;a&nbsp;=&nbsp;${2 * a}.`, 'Nimm den Taschenrechner für √D und runde erst am Schluss.'],
      sol: abcWeg(a, b, c, true) });
  },
  ordKlammer() {   // (x + p)² = qx + r → erst Klammer auflösen und ordnen (wie KA2 Aufgabe 8)
    let p, s, t, q, r; do { p = R(1, 5) * sgn(); s = R(1, 8) * sgn(); t = R(1, 8) * sgn(); q = 2 * p + s + t; r = p * p - s * t; } while (s === t || q === 0 || r === 0 || Math.abs(q) > 15);
    const b = 2 * p - q, c = p * p - r;   // = −(s + t) und s · t
    const rechts = poly([q, 'x'], [r, '']);
    return TQ({ title: 'Bringe die Gleichung zuerst in die Form ax² + bx + c = 0. Löse sie dann.', q: big(`(${KL(p)})<sup>2</sup> = ${rechts}`), parts: [wahlWeg(3), menge([s, t])],
      hint: ['① Löse die Klammer mit der binomischen Formel auf.', '② Bring alles auf die linke Seite. Rechts steht 0.', '③ Löse mit der abc-Formel (oder einem anderen Weg).'],
      sol: [`(${KL(p)})<sup>2</sup> = ${rechts}`, `${poly([1, X2('x')], [2 * p, 'x'], [p * p, ''])} = ${rechts}${U(op(q, 'x'))}`,
        `${poly([1, X2('x')], [b, 'x'], [p * p, ''])} = ${zf(r)}${U(op(r))}`, `${poly([1, X2('x')], [b, 'x'], [c, ''])} = 0`, ...abcWeg(1, b, c)] });
  },
  nurWahl() {   // nur Übung: schnell sortieren wie der Stein-Sortierer (ohne Rechnen)
    const g = pick(['reinNull', 'reinGleich', 'reinPlus', 'klammerQ', 'nullX', 'nullGleich', 'binomRueck', 'binomForm', 'ergaenzNull', 'abcEins', 'abcHalb', 'ordBinom', 'ordAbc', 'ordNull']);
    const t = G[g](), w = t.parts[0];
    const warum = [['Grüner Stein fehlt (oder: Klammer im Quadrat = Zahl).', '→ Wurzel ziehen'], ['Blauer Stein fehlt.', '→ x ausklammern, Satz vom Nullprodukt'],
      ['Alle drei Steine sind da.', 'Die Zahl am Ende ist eine Quadratzahl.', 'Das Mittelstück passt.', '→ binomische Formel rückwärts'], ['Alle drei Steine sind da.', 'Es ist keine binomische Formel.', '→ Ecke ergänzen oder abc-Formel']][w.ans];
    return TQ({ title: 'Nur entscheiden – nicht rechnen.', q: t.q, parts: [w], hint: ['① Ordne die Gleichung im Kopf: alles auf eine Seite.', '② Welche Steine sind dann da?'], sol: warum });
  },

  /* ===== Gleichungen aufstellen: Flächen ===== */
  rechteck() {
    const w = R(4, 12), d = R(2, 6), A = w * (w + d);
    const richtig = `x · (x + ${d}) = ${A}`, opts = shuffle([richtig, `2 · x + 2 · (x + ${d}) = ${A}`, `x · x + ${d} = ${A}`, `(x + ${d})<sup>2</sup> = ${A}`]);
    return TQ({ title: 'Flächenaufgabe', q: `<p>Neben dem Beachfeld liegt ein quadratisches Aufwärmfeld mit der Seite x. Es wird auf einer Seite um ${d}&nbsp;m verlängert. Danach ist es ${A}&nbsp;m² groß.</p>`,
      parts: [{ k: 'wahl', frage: 'Wähle die Gleichung, die zum Aufwärmfeld passt.', opts, ans: opts.indexOf(richtig) }, wahlWeg(3),
        { k: 'num', frage: 'Berechne, wie lang eine Seite des quadratischen Aufwärmfelds vor dem Verlängern war.', pre: 'x =', post: 'm', ans: w }],
      hint: ['Nach dem Verlängern ist das Feld ein Rechteck.', 'Breite: x', `Länge: x&nbsp;+&nbsp;${d}`, 'Flächeninhalt = Länge · Breite', '① Multipliziere aus.', '② Bring alles auf eine Seite.', 'Eine Länge ist nie negativ.'],
      sol: [richtig, `${poly([1, X2('x')], [d, 'x'])} = ${A}${U(MI + ' ' + A)}`, `${poly([1, X2('x')], [d, 'x'], [-A, ''])} = 0`, ...abcWeg(1, d, -A).slice(0, -1), `Nur ${w} ist eine Länge.`, `Das Aufwärmfeld hatte die Seite ${w} m.`] });
  },
  quadratRand() {
    const x = R(5, 12), r = R(1, 4), A = (x + 2 * r) ** 2;
    const richtig = `(x + ${2 * r})<sup>2</sup> = ${A}`, opts = shuffle([richtig, `(x + ${r})<sup>2</sup> = ${A}`, `${X2('x')} + ${4 * r} = ${A}`, `4 · (x + ${2 * r}) = ${A}`]);
    return TQ({ title: 'Flächenaufgabe', q: `<p>Ein quadratisches Trainingsfeld bekommt rundum einen ${r}&nbsp;m breiten Sandstreifen. Feld und Sand sind zusammen ein Quadrat mit ${A}&nbsp;m². Die Seite des Felds ohne Sand heißt x.</p>`,
      parts: [{ k: 'wahl', frage: 'Wähle die Gleichung, die zum Trainingsfeld passt.', opts, ans: opts.indexOf(richtig) }, wahlWeg(0),
        { k: 'num', frage: 'Berechne, wie lang eine Seite des Trainingsfelds ohne Sand ist.', pre: 'Seite:', post: 'm', ans: x }],
      hint: ['Der Sand liegt links UND rechts.', `Große Seite: x&nbsp;+&nbsp;${r}&nbsp;+&nbsp;${r}`, '① Lass die Klammer stehen.', '② Ziehe die Wurzel.', 'Eine Länge ist nie negativ.'],
      sol: [richtig, `Fall 1: x + ${2 * r} = ${x + 2 * r}${U(MI + ' ' + 2 * r)}`, `x = ${x}`, `Fall 2: x + ${2 * r} = ${MI}${x + 2 * r}`, `Das ergibt eine negative Länge – passt nicht.`, `Das Feld hat die Seite ${x} m.`] });
  },

  /* ===== Flächenaufgaben mit Flächenbild (7.12.2026, Malte: „wie S. 50 mit den Flächenbildern“) – eigene Kontexte und Zahlen =====
     Nur in Übung und Probeklassenarbeit (practiceGens / KA_TEILE), NICHT in SLOTS.gens: sonst ändern sich laufende Tests. */
  poolErweitern() {
    let a, b, x; do { a = R(3, 8); b = a + R(2, 6); x = R(1, 4); } while ((a + x) * (b + x) > 200);
    const A = (a + x) * (b + x), c = a * b - A, s = a + b;
    const richtig = `(${a} + x) · (${b} + x) = ${A}`, opts = shuffle([richtig, `${a} · ${b} + x = ${A}`, `(${a} + x) · ${b} = ${A}`, `2 · (${a} + x) + 2 · (${b} + x) = ${A}`]);
    return TQ({ title: 'Flächenaufgabe', sketch: skizzePool(a, b), q: `<p>Frau Berger hat einen rechteckigen Pool: ${a}&nbsp;m breit und ${b}&nbsp;m lang. Sie will ihn vergrößern: Breite und Länge werden um <b>gleich viel</b> verlängert, nämlich um x Meter. Danach ist der Pool ${A}&nbsp;m² groß.</p>`,
      parts: [{ k: 'wahl', frage: 'Wähle die Gleichung, die zum Pool passt.', opts, ans: opts.indexOf(richtig) }, wahlWeg(3),
        { k: 'num', frage: 'Um wie viele Meter werden Breite und Länge verlängert?', pre: 'x =', post: 'm', ans: x }],
      hint: ['Neue Breite: ' + a + '&nbsp;+&nbsp;x', 'Neue Länge: ' + b + '&nbsp;+&nbsp;x', 'Flächeninhalt = Breite · Länge', '① Multipliziere die Klammern aus.', '② Bring alles auf eine Seite.', 'Eine Länge ist nie negativ.'],
      sol: [richtig, `${a * b} + ${a}x + ${b}x + ${X2('x')} = ${A}`, `${poly([1, X2('x')], [s, 'x'], [a * b, ''])} = ${A}${U(MI + ' ' + A)}`, `${poly([1, X2('x')], [s, 'x'], [c, ''])} = 0`,
        ...abcWeg(1, s, c).slice(0, -1), `Nur ${x} ist eine Länge.`, `Breite und Länge werden um ${x} m verlängert.`] });
  },
  rahmenWeg() {
    let a, b, x; do { a = R(4, 10); b = a + R(0, 6); x = R(1, 3); } while (4 * x * x + 2 * (a + b) * x > 160);
    const P = 4 * x * x + 2 * (a + b) * x, B = 2 * (a + b);
    const richtig = `(${a} + 2x) · (${b} + 2x) ${MI} ${a} · ${b} = ${P}`, opts = shuffle([richtig, `(${a} + x) · (${b} + x) ${MI} ${a} · ${b} = ${P}`, `(${a} + 2x) · (${b} + 2x) = ${P}`, `2 · (${a} + 2x) + 2 · (${b} + 2x) = ${P}`]);
    return TQ({ title: 'Flächenaufgabe', sketch: skizzeRahmen(a, b), q: `<p>Ein rechteckiges Beet ist ${a}&nbsp;m breit und ${b}&nbsp;m lang. Rundherum soll ein gleich breiter Kiesweg angelegt werden. Für den Weg reicht Kies für genau ${P}&nbsp;m². Die Breite des Wegs heißt x.</p>`,
      parts: [{ k: 'wahl', frage: 'Wähle die Gleichung, die zum Weg passt.', opts, ans: opts.indexOf(richtig) }, wahlWeg(3),
        { k: 'num', frage: 'Wie breit wird der Weg?', pre: 'x =', post: 'm', ans: x }],
      hint: ['Der Weg liegt auf beiden Seiten: Die ganze Breite ist ' + a + '&nbsp;+&nbsp;2x.', 'Weg = großes Rechteck − Beet', '① Multipliziere aus und fasse zusammen.', '② Bring alles auf eine Seite.', '③ abc-Formel mit a&nbsp;=&nbsp;4.', 'Eine Breite ist nie negativ.'],
      sol: [richtig, `${a * b} + ${2 * a}x + ${2 * b}x + 4${X2('x')} ${MI} ${a * b} = ${P}`, `4${X2('x')} + ${B}x = ${P}${U(MI + ' ' + P)}`, `4${X2('x')} + ${B}x ${MI} ${P} = 0`,
        ...abcWeg(4, B, -P).slice(0, -1), `Nur ${x} ist eine Breite.`, `Der Weg wird ${x} m breit.`] });
  },
  zweiQuadrate() {
    let x, d; do { x = R(3, 10); d = R(1, 5); } while (x * x + (x + d) ** 2 > 250);
    const A = x * x + (x + d) ** 2, c = d * d - A;
    const richtig = `${X2('x')} + (x + ${d})<sup>2</sup> = ${A}`, opts = shuffle([richtig, `${X2('x')} + ${X2('x')} + ${d} = ${A}`, `(x + x + ${d})<sup>2</sup> = ${A}`, `x · (x + ${d}) = ${A}`]);
    return TQ({ title: 'Flächenaufgabe', sketch: skizzeZweiQ(d), q: `<p>Zwei quadratische Beete liegen nebeneinander. Das große Beet hat eine ${d}&nbsp;m längere Seite als das kleine. Zusammen sind beide Beete ${A}&nbsp;m² groß. Die Seite des kleinen Beets heißt x.</p>`,
      parts: [{ k: 'wahl', frage: 'Wähle die Gleichung, die zu den Beeten passt.', opts, ans: opts.indexOf(richtig) }, wahlWeg(3),
        { k: 'num', frage: 'Wie lang ist eine Seite des kleinen Beets?', pre: 'x =', post: 'm', ans: x }],
      hint: ['Kleines Beet: x · x', `Großes Beet: (x&nbsp;+&nbsp;${d}) · (x&nbsp;+&nbsp;${d})`, '① Löse die Klammer mit der binomischen Formel auf.', '② Fasse zusammen und bring alles auf eine Seite.', 'Eine Länge ist nie negativ.'],
      sol: [richtig, `${X2('x')} + ${X2('x')} + ${2 * d}x + ${d * d} = ${A}`, `2${X2('x')} + ${2 * d}x + ${d * d} = ${A}${U(MI + ' ' + A)}`, `${poly([2, X2('x')], [2 * d, 'x'], [c, ''])} = 0`,
        ...abcWeg(2, 2 * d, c).slice(0, -1), `Nur ${x} ist eine Länge.`, `Das kleine Beet hat die Seite ${x} m, das große ${x + d} m.`] });
  },

  /* ===== Wiederholung (Klasse 7): Prozente ===== */
  prozent() {
    const p = pick([10, 20, 25, 50, 75]), G0 = R(2, 15) * 20, W0 = G0 * p / 100;
    return TQ({ title: 'Wiederholung', q: `<p>Wie viel sind ${p}&nbsp;% von ${G0}&nbsp;€?</p>`, parts: [{ k: 'num', frage: 'Berechne den Betrag in Euro.', ans: W0, post: '€' }],
      hint: [`${p}&nbsp;% heißt ${p} von 100.`, `① Rechne 1&nbsp;%: ${G0}&nbsp;€ : 100`, `② Rechne mal ${p}.`], sol: [`1 % = ${G0} € : 100`, `1 % = ${fmt(G0 / 100)} €`, `${p} % = ${fmt(G0 / 100)} € · ${p}`, `${p} % = ${fmt(W0)} €`] });
  },
};

/* Taschenrechner: in Übung und Test erlaubt (wie im Unterricht bei der abc-Formel). */
const MIT_TR = new Set();

/* ---------- Die Aufgabenplätze: 9 zum Thema (je eine „Ich kann …“-Zeile des Kompetenzrasters)
   + 1 Wiederholung aus einem früheren Thema (review: true, farblich abgesetzt, im Test immer zuletzt).
   Reihenfolge NICHT ändern, solange Ergebnisse aus laufenden Tests eingesammelt werden.
   gens = im Test (nur Grundlagen, so in Skript und QR-Übungen ★/★★ gerechnet), practiceGens = in der Übung zusätzlich weitere Varianten.
   Bruchgleichungen (II.4a/b) gehören bewusst NICHT dazu. */
const SLOTS = [
  { area: 'II.1a Reinquadratische Gleichungen', name: 'x² allein, dann Wurzel', gens: ['reinNull', 'reinGleich', 'reinPlus'], practiceGens: ['reinNull', 'reinGleich', 'reinPlus', 'reinKeine', 'reinDez'] },
  { area: 'II.1b Erst umformen, dann Wurzel', name: 'Klammer im Quadrat', gens: ['klammerQ', 'klammerFaktor'], practiceGens: ['klammerQ', 'klammerFaktor', 'klammerPlus', 'klammerKeine'] },
  { area: 'II.2a Satz vom Nullprodukt', name: 'x ausklammern, Nullprodukt', gens: ['nullX', 'nullGleich'], practiceGens: ['nullX', 'nullGleich', 'nullFaktoren'] },
  { area: 'II.2b Binomische Formel rückwärts', name: 'Binomische Formel rückwärts', gens: ['binomRueck'], practiceGens: ['binomRueck', 'binomNull', 'binomForm'] },
  { area: 'II.2c Quadratische Ergänzung', name: 'Ecke ergänzen', gens: ['ergaenzung', 'ergaenzNull'] },
  { area: 'II.3a Lösungsformel (abc-Formel)', name: 'abc-Formel', gens: ['abcEins', 'abcHalb'], practiceGens: ['abcEins', 'abcHalb', 'abcRund', 'abcMinus'] },
  { area: 'II.3b Anzahl der Lösungen', name: 'Diskriminante', gens: ['diskr'] },
  { area: 'II.3c Den richtigen Weg wählen', name: 'Erst ordnen, dann Weg wählen', gens: ['ordBinom', 'ordAbc', 'ordNull'], practiceGens: ['ordBinom', 'ordAbc', 'ordNull', 'ordWurzel', 'nurWahl', 'nurWahl'] },
  { area: 'Gleichungen aufstellen: Flächen', name: 'Flächenaufgaben', gens: ['rechteck', 'quadratRand'], practiceGens: ['rechteck', 'quadratRand', 'poolErweitern', 'rahmenWeg', 'zweiQuadrate'] },
  { area: 'Wiederholung: Prozente (Klasse 7)', name: 'Prozentwert', gens: ['prozent'], review: true }   // bei künftigen Tests hier ein anderes altes Thema eintragen
];
/* Überschrift im Test und Probetest: das Thema verrät den Weg – deshalb nur „Quadratische Gleichungen“ (Kernkompetenz: Weg selbst erkennen) */
const testArea = s => s.review ? s.area : /^Gleichungen aufstellen/.test(s.area) ? 'Flächenaufgabe' : s.area.startsWith('II.3b') ? 'Anzahl der Lösungen' : 'Quadratische Gleichung';
const testKopf = testArea;
const CAN = [
  'reinquadratische Gleichungen lösen: x² allein stellen und die Wurzel ziehen – und erkennen, wenn es keine Lösung gibt.',
  'Gleichungen mit einer Klammer im Quadrat lösen, ohne die Klammer aufzulösen.',
  'Gleichungen ohne Zahl allein (blauer Stein fehlt) durch x ausklammern mit dem Satz vom Nullprodukt lösen.',
  'erkennen, ob links eine binomische Formel steht, und die Gleichung dann als Klammer im Quadrat lösen.',
  'Gleichungen mit quadratischer Ergänzung lösen: alles auf eine Seite, Ecke ergänzen und gleich wieder abziehen.',
  'a, b und c richtig ablesen und Gleichungen mit der abc-Formel lösen.',
  'mit der Diskriminante D = b² − 4ac entscheiden, ob es zwei, eine oder keine Lösung gibt.',
  'an den Steinen den geschicktesten Lösungsweg erkennen – auch wenn ich die Gleichung zuerst ordnen muss.',
  'zu einer Flächenaufgabe die passende Gleichung aufstellen, lösen und nur die sinnvolle Lösung angeben.',
  'den Prozentwert berechnen.'
];
const RASTER = {};
SLOTS.forEach((s, i) => [...new Set([...s.gens, ...(s.practiceGens || [])])].forEach(g => RASTER[g] = CAN[i]));

function makeTask(gen) { const t = G[gen](); t.gen = gen; t.tr = MIT_TR.has(gen); t.can = RASTER[gen]; return t; }

/* Rückmeldung in der Sprache des Kompetenzrasters: nach Abschnitten geordnet, je Aufgabe der „Ich kann …“-Satz */
function rasterReport(tasks, grades, withButtons = false) {
  const sym = g => g === 2 ? '<span class="g2">✓</span>' : g === 1 ? '<span class="g1">½</span>' : '<span class="g0">✗</span>';
  const idx = tasks.map((t, i) => i).sort((a, b) => tasks[a].slot - tasks[b].slot);
  let html = '', area = '';
  for (const i of idx) {
    const t = tasks[i];
    if (SLOTS[t.slot].area !== area) { if (area) html += '</div>'; area = SLOTS[t.slot].area; html += `<div class="rarea${SLOTS[t.slot].review ? ' rev' : ''}"><div class="rhead">${SLOTS[t.slot].review ? `🔁 ${area} <span class="muted" style="font-weight:400">(nicht im Kompetenzraster)</span>` : area}</div>`; }
    html += `<div class="rrow"><span class="sy">${sym(grades[i])}</span><span class="txt">Ich kann ${t.can}</span>${withButtons && grades[i] !== 2 ? ` <button class="mini" data-i="${t.slot}">üben</button>` : ''}</div>`;
  }
  return `<div class="rreport">${html}</div></div>`;
}

/* ---------- Probeklassenarbeit (Malte 7.12.2026, wie in der Physik-App) ----------
   Aufbau wie die echte KA2: Teil A1 ohne Taschenrechner, Teil A2 mit Taschenrechner (siehe KA_TEILE).
   Nur Ergebnisfelder: Die Frage „Welcher Lösungsweg?“ entfällt (in der Klassenarbeit sieht man den Weg im Heft). */
const STERNE = { 1: '★', 2: '★★', 3: '★★★' };
const GEN_SLOT = {}; SLOTS.forEach((s, i) => [...s.gens, ...(s.practiceGens || [])].forEach(g => { if (!(g in GEN_SLOT)) GEN_SLOT[g] = i; }));
GEN_SLOT.klammerKeine = 1; GEN_SLOT.ergaenzung = 4;
/* Seit 7.12.2026 (Malte): Probe getrennt nach Teil A1 / Teil A2 – genau wie die echte KA2 aufgebaut (gleiche Aufgabenarten,
   gleiche Punkte, gleiche Reihenfolge), aber jedes Mal neue Zahlen und leicht variierte Gleichungsformen („a|b“ = eine davon). */
const KA_TEILE = {
  A1: [['reinGleich|reinNull|reinPlus', 1, 1], ['reinKeine', 1, 1], ['klammerQ', 2, 1], ['nullFaktoren', 1, 1], ['nullX|nullX|nullGleich', 2, 2], ['binomNull', 2, 2]],
  A2: [['ergaenzNull', 3, 2, 'Löse mit der quadratischen Ergänzung.'], ['abcRundA', 3, 2], ['diskr', 1, 2], ['diskr', 1, 2], ['ordKlammer', 3, 3], ['poolErweitern', 4, 3]],
};
GEN_SLOT.abcRundA = GEN_SLOT.abcRund; GEN_SLOT.ordKlammer = GEN_SLOT.ordAbc; RASTER.abcRundA = RASTER.abcRund; RASTER.ordKlammer = RASTER.ordAbc;
const kaMax = teil => (teil === 'AB' ? ['A1', 'A2'] : [teil]).reduce((s, k) => s + KA_TEILE[k].reduce((u, x) => u + x[1], 0), 0);
function probeKATasks(teil = 'AB') {
  rand = Math.random;
  const out = [];
  for (const k of teil === 'AB' ? ['A1', 'A2'] : [teil]) {
    let diskrN = null;
    for (const [gens, pkt, niv, auftrag] of KA_TEILE[k]) {
      const g = pick(gens.split('|'));
      let t; do { t = makeTask(g); } while (g === 'diskr' && diskrN !== null && t.parts[1].ans === diskrN);   // zwei verschiedene Fälle wie in der KA
      if (g === 'diskr') diskrN = t.parts[1].ans;
      t.parts = t.parts.filter(p => !p.weg);
      if (auftrag) t.title = auftrag;
      out.push(Object.assign(t, { slot: GEN_SLOT[g], niv, pkt, kaTeil: k }));
    }
  }
  return out;
}
/* Punkte einer Probe-Aufgabe: anteilig nach richtigen Teilen; angesehene Lösung = 0 Punkte */
function probePunkte(t, a, gesehen) {
  if (gesehen) return 0;
  const r = partResults(t, a);
  return t.pkt * r.filter(x => x === true).length / r.length;
}

/* Übung: echter Zufall. slotIdx = null → alle Plätze; sonst n Aufgaben eines Platzes */
function practiceTasks(slotIdx = null, n = 5) {
  rand = Math.random;
  const gens = s => s.practiceGens || s.gens;
  if (slotIdx === null) return shuffle(SLOTS.map((s, i) => Object.assign(makeTask(pick(s.gens)), { slot: i })).filter(t => !SLOTS[t.slot].review))
    .concat(SLOTS.map((s, i) => s.review ? Object.assign(makeTask(pick(s.gens)), { slot: i }) : null).filter(Boolean));   // Probetest wie der Test: Wiederholung zuletzt
  const pool = gens(SLOTS[slotIdx]);
  return shuffle(Array.from({ length: n }, (_, k) => Object.assign(makeTask(k < pool.length ? pool[k] : pick(pool)), { slot: slotIdx })));
}

/* Test: Aufgabentyp hängt nur vom Testcode ab (gleich für die ganze Klasse),
   die Zahlen hängen von Testcode + Listennummer ab (jeder bekommt andere). */
function testTasks(code, nr) {
  const out = SLOTS.map((s, i) => {
    rand = mulberry32(hash32(`typ|${code}|${i}`));
    const gen = pick(s.gens);
    rand = mulberry32(hash32(`zahl|${code}|${nr}|${i}`));
    return Object.assign(makeTask(gen), { slot: i });
  });
  rand = Math.random;
  return out;
}

/* Reihenfolge im Test (gleich für die ganze Klasse, hängt am Testcode): gemischt, damit die Position den Lösungsweg nicht verrät.
   Antworten und Bewertungen bleiben nach Platz (SLOTS) geordnet – nur die Anzeige folgt dieser Reihenfolge. Wiederholung immer zuletzt. */
function testOrder(code) {
  rand = mulberry32(hash32(`reihe|${code}`));
  const o = shuffle(SLOTS.map((s, i) => i).filter(i => !SLOTS[i].review)).concat(SLOTS.map((s, i) => i).filter(i => SLOTS[i].review));
  rand = Math.random;
  return o;
}
const kurz = s => s.review ? '🔁' : s.area.split(' ')[0].replace('Gleichungen', 'Fläche');

/* ---------- Bewerten ----------
   a = { v: [Text je Teil] }. Teil richtig/falsch/leer; Aufgabe: alle Teile richtig = 2 (1 Punkt),
   genau ein Teil falsch (bei mindestens zwei Teilen) = 1 (½ Punkt), sonst 0; ganz leer = −1. */
const nahe = (v, s, runden) => runden ? Math.abs(v - s) <= 0.011 : eq(v, s);
function partEmpty(p, v) { return v == null || String(v).trim() === '' || (p.k === 'menge' && String(v).replace(/[|\s]/g, '') === ''); }
function gradePart(p, v) {
  if (partEmpty(p, v)) return null;
  v = String(v);
  if (p.k === 'wahl' || p.k === 'anzahl') return +v === p.ans;
  if (p.k === 'num') { const x = parseNum(v); return !isNaN(x) && nahe(x, p.ans, p.runden); }
  if (p.k === 'menge') {
    if (v === '∅') return p.ans.length === 0;
    const xs = v.split('|').map(s => s.trim()).filter(Boolean).map(parseNum);
    if (xs.some(isNaN)) return false;
    const u = xs.filter((x, i) => !xs.slice(0, i).some(y => nahe(x, y, p.runden)));   // doppelt eingetragen zählt einmal
    return u.length === p.ans.length && p.ans.every(s => u.some(x => nahe(x, s, p.runden)));
  }
  return false;
}
function partResults(t, a) { return t.parts.map((p, i) => gradePart(p, a && a.v ? a.v[i] : null)); }
function grade(t, a) {
  if (!a || !a.v) return -1;
  const r = partResults(t, a);
  if (r.every(x => x === null)) return -1;
  const ok = r.filter(x => x === true).length, k = r.length;
  return ok === k ? 2 : (k >= 2 && ok === k - 1) ? 1 : 0;
}
const points = g => g === 2 ? 1 : g === 1 ? 0.5 : 0;
const fmtPts = p => String(p).replace('.', ',');
/* Note linear (Realschule): volle Punktzahl = 1,0, halbe Punktzahl = 3,5, null Punkte = 6,0; auf eine Dezimale gerundet */
const noteFor = (pts, max = SLOTS.length) => Math.round((6 - 5 * pts / max) * 10 + 1e-9) / 10;
const fmtNote = n => n.toFixed(1).replace('.', ',');

/* Antwort lesbar machen (für Lehrerseite und Ergebnisanzeige) */
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NUMS = '①②③④';
function partText(p, v) {
  if (partEmpty(p, v)) return '—';
  v = String(v);
  if (p.k === 'wahl') return p.opts[+v] || '—';
  if (p.k === 'anzahl') return ['keine Lösung', 'eine Lösung', 'zwei Lösungen'][+v] || '—';
  if (p.k === 'num') return `${p.pre ? p.pre + ' ' : ''}${escH(v)}${p.post ? ' ' + p.post : ''}`;
  if (v === '∅') return 'L = { }';
  return `L = { ${v.split('|').map(s => s.trim()).filter(Boolean).map(escH).join(' ; ')} }`;
}
function partCorrect(p) {
  if (p.k === 'wahl') return p.opts[p.ans];
  if (p.k === 'anzahl') return ['keine Lösung', 'eine Lösung', 'zwei Lösungen'][p.ans];
  if (p.k === 'num') return `${p.pre ? p.pre + ' ' : ''}${zf(p.ans)}${p.post ? ' ' + p.post : ''}`;
  return Lm(p.ans);
}
function answerText(t, a) {
  const r = partResults(t, a || {});
  return t.parts.map((p, i) => `${t.parts.length > 1 ? NUMS[i] + ' ' : ''}${partText(p, a && a.v ? a.v[i] : null)}${r[i] === null ? '' : r[i] ? ' ✓' : ' ✗'}`).join('<br>');
}
function correctText(t) { return t.parts.map((p, i) => `${t.parts.length > 1 ? NUMS[i] + ' ' : ''}${partCorrect(p)}`).join('<br>'); }
/* Was bei ½ fehlt */
function halfTip(t, a) {
  const r = partResults(t, a), i = r.findIndex(x => x !== true);
  if (i < 0) return '';
  const p = t.parts[i];
  return p.weg ? 'Gerechnet hast du richtig – aber der Lösungsweg war nicht der geschickteste.' : p.k === 'wahl' ? 'Die Gleichung war nicht die passende.' : p.k === 'menge' ? 'Der Weg stimmt – aber die Lösungsmenge noch nicht.' : `Teil ${NUMS[i]} stimmt noch nicht.`;
}

/* ---------- Testcode: 4 Zufallsziffern + 1 Prüfziffer (fängt Tippfehler ab) ---------- */
function codeCheckDigit(d4) { const w = [3, 7, 9, 1]; return String([...d4].reduce((s, c, i) => s + (+c) * w[i], 0) % 10); }
function newTestCode() { const d = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); return d + codeCheckDigit(d); }
function validCode(c) { return /^\d{5}$/.test(c) && codeCheckDigit(c.slice(0, 4)) === c[4]; }

/* ---------- Schülernummer: 3 Ziffern, die letzte ist Prüfziffer ----------
   Gültig, wenn (3·d1 + 7·d2 + d3) mod 10 = 0. Das ergibt 90 mögliche Nummern (genug für eine Klasse)
   und fängt Zahlendreher und einzelne Tippfehler ab. Die Nummer verrät nichts über die Klassenliste. */
function pruefNr(n) {   // nur zum ERZEUGEN neuer Nummern (26 · Platz · Prüfziffer)
  const s = String(n).trim();
  if (/^[1-9]\d{4}$/.test(s)) return (3 * +s[0] + 7 * +s[1] + 3 * +s[2] + 7 * +s[3] + +s[4]) % 10 === 0;
  if (!/^[1-9]\d\d$/.test(s)) return false;
  return (3 * +s[0] + 7 * +s[1] + +s[2]) % 10 === 0;
}
/* Seit 7.12.2026 (Malte: „Schalte alle Nummern frei“): Beim Anmelden und Einsammeln gilt JEDE Nummer mit 3 bis 5 Ziffern,
   auch ohne passende Prüfziffer. Tippfehler fängt die Rückfrage „Stimmt das?“ ab. */
function validNr(n) { return /^[1-9]\d{2,4}$/.test(String(n).trim()); }
const ALL_NRS = Array.from({ length: 900 }, (_, i) => i + 100).filter(pruefNr);
/* Seit 7.12.2026 (Malte, wie Flächen-Check Kl. 8): Nummer = 26 (Schuljahr 26/27) · Platz in der NACH VORNAMEN sortierten Klassenliste (2 Ziffern) · Prüfziffer.
   Beispiel Platz 7 → 2607x. Ziffern 3 und 4 = Platz. Die Prüfziffer fängt Tippfehler ab. */
const NR_JAHR = 26;
const nrFuerPlatz = p => { const a = (NR_JAHR * 100 + p) * 10; for (let d = 0; d < 10; d++) if (pruefNr(a + d)) return a + d; };
const platzVonNr = n => n >= 10000 ? Math.floor(n / 10) % 100 : Math.floor(n / 10) - 10;
function randomNrs(count) { return Array.from({ length: Math.min(count, 99) }, (_, i) => nrFuerPlatz(i + 1)); }

/* ---------- Übungsstatistik (bleibt auf dem Schülergerät, bis sie per QR gezeigt wird) ----------
   { dev, rounds, drills, tasks, correct, days: ['2026-10-18', …], minutes, last } */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function encPractice(p) {
  if (!p) return '';
  return [p.dev, p.rounds, p.drills, p.tasks, p.correct, p.days.length, Math.round(p.minutes), (p.last || '').replace(/-/g, '')].join('.');
}
function decPractice(s) {
  if (!s) return null;
  const [dev, rounds, drills, tasks, correct, days, minutes, last] = s.split('.');
  return { dev, rounds: +rounds, drills: +drills, tasks: +tasks, correct: +correct, days: +days, minutes: +minutes,
    last: last ? `${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}` : '' };
}

/* ---------- Ergebnis-Übertragung per QR-Code ----------
   Test:  GC1|code|nr|tabs|minuten|antworten|übung|prüfsumme  (die Lehrerseite bewertet anhand der Antworten selbst neu)
   Übung: GU1|nr|übung|prüfsumme                               (Übungsnachweis, auch von einem anderen Gerät) */
const SALT = 'Untersee-Gleichung';
/* Stand der Aufgaben: bei jeder Änderung an Generatoren/SLOTS erhöhen (und ?v= in index.html/lehrer.html anpassen).
   Steckt im Ergebnis-Code, damit die Lehrerseite merkt, wenn ein Schülergerät eine andere Fassung hatte. */
const APPV = '20261130d';
const sig = s => hash32(SALT + '|' + s).toString(36).toUpperCase().padStart(7, '0').slice(-5);
function encAnswers(answers) {
  const e = x => encodeURIComponent(String(x == null ? '' : x).trim()).replace(/!/g, '%21').replace(/~/g, '%7E');
  return answers.map(a => !a || !a.v ? '' : a.v.map(e).join('~')).join('!');
}
function decAnswers(s) {
  return s.split('!').map(x => x === '' ? null : { v: x.split('~').map(decodeURIComponent) });
}
function makePayload(code, nr, tabs, minutes, answers, practice) {
  const body = ['GC1.' + APPV, code, nr, tabs, minutes, encAnswers(answers), encPractice(practice)].join('|');
  return body + '|' + sig(body);
}
function makePracticePayload(nr, practice) {
  const body = ['GU1', nr, encPractice(practice)].join('|');
  return body + '|' + sig(body);
}
function parsePayload(txt) {
  const p = String(txt).trim().split('|');
  if (/^GC1(\.|$)/.test(p[0]) && p.length === 8) {
    const body = p.slice(0, 7).join('|');
    return { kind: 'test', version: p[0].split('.')[1] || '', code: p[1], nr: +p[2], tabs: +p[3], minutes: +p[4], answers: decAnswers(p[5]), practice: decPractice(p[6]), valid: sig(body) === p[7] };
  }
  if (p[0] === 'GU1' && p.length === 4) {
    const body = p.slice(0, 3).join('|');
    return { kind: 'practice', nr: +p[1], practice: decPractice(p[2]), valid: sig(body) === p[3] };
  }
  return null;
}
/* Kurzcode zum Abtippen (ohne Antworten und Übung): Nr-Bewertungen-Tabwechsel-Prüfsumme, z. B. 26073-222120222202-0-K3F9A */
function makeShortCode(code, nr, tabs, grades) {
  const g = grades.map(x => Math.max(0, x)).join('');
  return `${nr}-${g}-${tabs}-${sig(`S|${code}|${nr}|${g}|${tabs}`)}`;
}
function parseShortCode(txt, code) {
  const m = String(txt).trim().toUpperCase().replace(/\s/g, '').match(new RegExp(`^(\\d{3}|\\d{5})-([012]{${SLOTS.length}})-(\\d{1,3})-([0-9A-Z]{5})$`));
  if (!m) return null;
  const [, nr, g, tabs, s] = m;
  return { nr: +nr, grades: [...g].map(Number), tabs: +tabs, valid: sig(`S|${code}|${+nr}|${g}|${+tabs}`) === s };
}
