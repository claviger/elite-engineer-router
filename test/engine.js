// Engine tests: data sanity, grade rules, and the solver against brute force on random cases.
const assert = require('assert');
const data = require('../src/data.js');
const E = require('../src/engine.js');

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok', name); };
const all = new Set(data.engineers.map(e => e.id));
const mod = k => data.modules.find(m => m.key === k);
const eng = n => data.engineers.find(e => e.name === n);

t('every engineer module exists and every module has an engineer', () => {
  const keys = new Set(data.modules.map(m => m.key));
  for (const e of data.engineers) for (const k of Object.keys(e.grades)) assert(keys.has(k), `${e.name}: ${k}`);
  for (const m of data.modules) assert(data.engineers.some(e => e.grades[m.key]), m.key);
  for (const m of data.modules) assert(data.categories.includes(m.cat), m.cat);
  assert.strictEqual(data.engineers.length, 25);
  assert.strictEqual(data.engineers.filter(e => e.region === 'Colonia').length, 4);
});

t('grade thresholds', () => {
  assert.strictEqual(E.requiredGrade(data, mod('fsd'), false), 1);
  assert.strictEqual(E.requiredGrade(data, mod('fsd'), true), 5);
  assert.strictEqual(E.requiredGrade(data, mod('scb'), true), 3); // Lori Jameson G3 is the Bubble's best
  assert.strictEqual(E.requiredGrade(data, mod('fsdi'), true), 4); // Bris Dekker
  assert.strictEqual(E.requiredGrade(data, mod('afmu'), true), 4); // Lori; Petra's G5 is in Colonia
  assert.strictEqual(E.requiredGrade(data, mod('cargo'), true), 4);
  assert.strictEqual(E.requiredGrade(data, mod('ggauss'), true), 1); // Ram Tah G1 only
});

t('eligibility respects unlocked engineers', () => {
  const [r] = E.requirements(data, [{ key: 'fsd', g5: true }], all);
  const names = r.eligible.map(id => data.engineers[id].name).sort();
  assert.deepStrictEqual(names, ['Elvira Martuuk', 'Felicity Farseer', 'Mel Brandon']);
  const bubble = new Set(data.engineers.filter(e => e.region === 'Bubble').map(e => e.id));
  const [s] = E.requirements(data, [{ key: 'scb', g5: true }], bubble);
  assert.deepStrictEqual(s.eligible.map(id => data.engineers[id].name), ['Lori Jameson']);
  const [any] = E.requirements(data, [{ key: 'scb', g5: false }], bubble);
  assert.deepStrictEqual(any.eligible.map(id => data.engineers[id].name).sort(), ['Elvira Martuuk', 'Lori Jameson']);
});

t('known route: FSD G5 from Sol goes to Felicity Farseer', () => {
  const reqs = E.requirements(data, [{ key: 'fsd', g5: true }], all);
  const res = E.solve(data, [0, 0, 0], reqs);
  assert.strictEqual(data.engineers[res.stops[0].engineer].name, 'Felicity Farseer');
  assert(res.optimal);
  assert(Math.abs(res.total - E.dist([0, 0, 0], eng('Felicity Farseer').xyz)) < 1e-9);
});

t('missing requirements are reported, not routed', () => {
  const colonia = new Set(data.engineers.filter(e => e.region === 'Colonia').map(e => e.id));
  const reqs = E.requirements(data, [{ key: 'cargo', g5: true }, { key: 'fsd', g5: false }], colonia);
  const res = E.solve(data, eng('Mel Brandon').xyz, reqs);
  assert.deepStrictEqual(res.missing.map(r => r.key), ['cargo']);
  assert.strictEqual(res.stops.length, 1);
  assert.strictEqual(res.total, 0);
});

// Brute force: every ordered subset of the relevant engineers. Returns the best { k, d } for the stop cost.
function brute(start, reqs, P, ret = false) {
  const ok = reqs.filter(r => r.eligible.length);
  const rel = [...new Set(ok.flatMap(r => r.eligible))];
  let best = { k: Infinity, d: Infinity, c: Infinity };
  const better = (k, d) => (P === Infinity ? k < best.k || (k === best.k && d < best.d - 1e-9) : d + P * k < best.c - 1e-9);
  const rec = (path, d, last) => {
    if (P !== Infinity && d + P * path.length >= best.c) return;
    if (ok.every(r => r.eligible.some(id => path.includes(id)))) {
      const dd = d + (ret ? E.dist(last, start) : 0);
      if (better(path.length, dd)) best = { k: path.length, d: dd, c: dd + P * path.length };
      return;
    }
    if (P === Infinity && path.length >= best.k) return;
    for (const id of rel) if (!path.includes(id)) rec([...path, id], d + E.dist(last, data.engineers[id].xyz), data.engineers[id].xyz);
  };
  rec([], 0, start);
  return ok.length ? best : { k: 0, d: 0 };
}

t('solver matches brute force on random cases, several stop costs', () => {
  let seed = 12345, checked = 0, differ = 0, loopDiffers = 0;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const keys = data.modules.map(m => m.key);
  for (let i = 0; i < 600; i++) {
    const enabled = new Set(data.engineers.filter(() => rnd() < 0.8).map(e => e.id));
    const picks = [];
    const n = 1 + Math.floor(rnd() * 7);
    while (picks.length < n) {
      const k = keys[Math.floor(rnd() * keys.length)];
      if (picks.some(p => p.key === k)) continue;
      picks.push({ key: k, g5: rnd() < 0.5 });
    }
    const starts = [[0, 0, 0], [-9530, -910, 19810], [100, -50, 30], [351.97, -373.47, -711.09], [-150, 40, -60]];
    const start = starts[Math.floor(rnd() * starts.length)];
    const reqs = E.requirements(data, picks, enabled);
    if (new Set(reqs.flatMap(r => r.eligible)).size > 8) continue; // keep brute force tractable
    checked++;
    const ks = {};
    for (const P of [Infinity, 1000, 150, 0]) {
      const res = E.solve(data, start, reqs, { stopCost: P });
      const b = brute(start, reqs, P);
      assert(res.optimal);
      const cost = (k, d) => (P === Infinity ? d : d + P * k);
      assert(Math.abs(cost(res.stops.length, res.total) - cost(b.k, b.d)) < 1e-6, `case ${i} P=${P}: solver ${res.stops.length}/${res.total} vs brute ${b.k}/${b.d} ${JSON.stringify(picks)}`);
      if (P === Infinity) { assert.strictEqual(res.stops.length, b.k, `case ${i}: stops`); assert.strictEqual(res.minStops, b.k); }
      for (const r of reqs.filter(r => r.eligible.length)) assert(res.stops.some(s => s.jobs.includes(r)), `unassigned ${r.key}`);
      ks[P] = res.stops.length;
    }
    assert(ks[Infinity] <= ks[1000] && ks[1000] <= ks[150] && ks[150] <= ks[0]);
    if (ks[Infinity] < ks[0]) differ++;
    // Round trips: same check with the leg home counted.
    let oneWaySet = '';
    for (const ret of [false, true]) for (const P of [Infinity, 1000, 0]) {
      const res = E.solve(data, start, reqs, { stopCost: P, returnToStart: ret });
      const b = brute(start, reqs, P, ret);
      const cost = (k, d) => (P === Infinity ? d : d + P * k);
      assert(res.optimal);
      assert(Math.abs(cost(res.stops.length, res.total) - cost(b.k, b.d)) < 1e-6, `case ${i} ret=${ret} P=${P}: solver ${res.stops.length}/${res.total} vs brute ${b.k}/${b.d}`);
      if (res.stops.length) assert(Math.abs(res.returnLeg - (ret ? E.dist(data.engineers[res.stops.at(-1).engineer].xyz, start) : 0)) < 1e-9);
      if (P === 1000) {
        const set = res.stops.map(s => s.engineer).sort().join(',');
        if (!ret) oneWaySet = set; else if (set !== oneWaySet) loopDiffers++;
      }
    }
  }
  console.log(`   ${checked} cases checked, ${differ} where fewest-engineers visits fewer than shortest-distance, ${loopDiffers} where a round trip picks different engineers`);
  assert(checked > 150);
});

t('stop cost: Colonia only when stops are worth any distance', () => {
  // From Sol, FSD and thrusters G5. Mel Brandon does both, but she is in Colonia; the Bubble needs two engineers.
  const picks = [{ key: 'fsd', g5: true }, { key: 'thrusters', g5: true }];
  const reqs = E.requirements(data, picks, all);
  const names = P => E.solve(data, [0, 0, 0], reqs, { stopCost: P }).stops.map(x => data.engineers[x.engineer].name);
  assert.deepStrictEqual(names(Infinity), ['Mel Brandon']);
  assert.strictEqual(names(1000).length, 2);
  assert.strictEqual(names(undefined).length, 2);
  assert(!names(1000).includes('Mel Brandon'));
});

t('stop cost 1000 picks one engineer over two nearby ones in the Bubble', () => {
  // Shield generator G5 + DSS G5: Lei Cheung does both; the distance-only route may split them.
  const bubble = new Set(data.engineers.filter(e => e.region === 'Bubble').map(e => e.id));
  const reqs = E.requirements(data, [{ key: 'sg', g5: true }, { key: 'dss', g5: true }, { key: 'sensors', g5: true }], bubble);
  const r = E.solve(data, [0, 0, 0], reqs, { stopCost: 1000 });
  assert.deepStrictEqual(r.stops.map(x => data.engineers[x.engineer].name), ['Lei Cheung']);
});

t('round trip: total includes the leg home and the route is still optimal', () => {
  const reqs = E.requirements(data, [{ key: 'fsd', g5: true }], all);
  const r = E.solve(data, [0, 0, 0], reqs, { returnToStart: true });
  const d = E.dist([0, 0, 0], eng('Felicity Farseer').xyz);
  assert.strictEqual(data.engineers[r.stops[0].engineer].name, 'Felicity Farseer');
  assert(Math.abs(r.returnLeg - d) < 1e-9 && Math.abs(r.total - 2 * d) < 1e-9);
  const none = E.solve(data, [0, 0, 0], [], { returnToStart: true });
  assert.strictEqual(none.total, 0); assert.strictEqual(none.returnLeg, 0);
});

t('big case finishes in time: every module at G5, all engineers', () => {
  const picks = data.modules.map(m => ({ key: m.key, g5: true }));
  for (const [P, ret] of [[Infinity, false], [1000, false], [0, false], [1000, true], [0, true]]) {
    const t0 = Date.now();
    const res = E.solve(data, [0, 0, 0], E.requirements(data, picks, all), { stopCost: P, returnToStart: ret });
    const ms = Date.now() - t0;
    console.log(`   stopCost ${P}${ret ? ' loop' : ''}: ${res.stops.length} stops (min ${res.minStops}), ${res.total.toFixed(1)} Ly, ${res.nodes} nodes, ${ms} ms, optimal=${res.optimal}`);
    assert(ms < 8000);
  }
});

console.log(`\n${pass} passed`);
