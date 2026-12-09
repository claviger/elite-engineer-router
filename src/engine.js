// Engineer routing: which engineers can do each module, and the shortest trip through enough of them.
// Pure functions, no DOM. Works in the browser (window.RouterEngine) and in Node (module.exports).
(function (root) {
  const EPS = 1e-9;

  function dist(a, b) {
    const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Highest grade any Bubble engineer offers for a module (Colonia engineers don't count).
  function bubbleBest(data, key) {
    let g = 0;
    for (const e of data.engineers) if (e.region === 'Bubble') g = Math.max(g, e.grades[key] || 0);
    return g;
  }

  // Grade an engineer must offer for this pick.
  // Any pattern: just the experimental effect, which every engineer who works on the module can apply, so grade 1.
  // A specific pattern: G5, capped at the pattern's own max grade and at the best grade available in the Bubble.
  function requiredGrade(data, mod, pattern) {
    if (!pattern) return 1;
    const p = mod.patterns.find(x => x.name === pattern);
    const cap = p ? p.max : 5;
    const bb = bubbleBest(data, mod.key) || cap;
    return Math.max(1, Math.min(5, cap, bb));
  }

  // picks: [{ key, pattern }] (pattern '' means Any). enabled: Set of engineer ids the player can use.
  function requirements(data, picks, enabled) {
    const byKey = Object.fromEntries(data.modules.map(m => [m.key, m]));
    return picks.filter(p => byKey[p.key]).map(p => {
      const mod = byKey[p.key];
      const grade = requiredGrade(data, mod, p.pattern);
      const can = data.engineers.filter(e => (e.grades[mod.key] || 0) >= grade);
      return {
        key: mod.key, name: mod.name, pattern: p.pattern || '', grade,
        eligible: can.filter(e => enabled.has(e.id)).map(e => e.id),
        anywhere: can.map(e => e.id),
      };
    });
  }

  // Plans the trip. Each requirement needs at least one of its eligible engineers somewhere on the route.
  //
  // opts.stopCost says how many light-years one extra engineer is worth. The route minimizes
  //   distance + stopCost x number of engineers.
  //   0 is the shortest route however many engineers it takes. Infinity is the fewest engineers at any distance,
  //   then the shortest route among those. Default 1000 Ly: inside the Bubble that is nearly always fewest
  //   engineers first, but it won't fly to Colonia just to save one stop.
  //
  // Phase 1 finds the minimum number of engineers that covers everything (exact set cover search).
  // Phase 2 finds the best route (at most that many engineers when stopCost is Infinity).
  //
  // Both searches are exact branch and bound. Distances are straight-line, so the triangle inequality holds and
  // an optimal route never needs a stop that adds nothing new: every step must cover an uncovered requirement.
  function solve(data, startXyz, reqs, opts = {}) {
    const P = opts.stopCost === undefined ? 1000 : Math.max(0, Number(opts.stopCost));
    const strict = P === Infinity, W = strict ? 0 : P;
    const maxNodes = opts.maxNodes || 3e6;
    const missing = reqs.filter(r => !r.eligible.length);
    const usable = reqs.filter(r => r.eligible.length);

    // Requirements with the same eligible set are one requirement; one whose set contains another's is implied by it.
    const uniq = new Map();
    for (const r of usable) {
      const s = [...new Set(r.eligible)].sort((a, b) => a - b);
      uniq.set(s.join(','), s);
    }
    let sets = [...uniq.values()];
    sets = sets.filter(s => !sets.some(t => t !== s && t.length < s.length && t.every(x => s.includes(x))));

    const rel = [...new Set(sets.flat())];
    const m = rel.length, R = sets.length, S = m; // index m is the start
    const pos = rel.map(id => data.engineers[id].xyz).concat([startXyz]);
    const D = pos.map(a => pos.map(b => dist(a, b)));
    const cover = rel.map(id => sets.map((s, ri) => (s.includes(id) ? ri : -1)).filter(x => x >= 0));
    const elig = sets.map(s => s.map(id => rel.indexOf(id)));

    const cnt = new Int32Array(R);
    let uncovered = R;
    const visit = e => { for (const r of cover[e]) if (cnt[r]++ === 0) uncovered--; };
    const unvisit = e => { for (const r of cover[e]) if (--cnt[r] === 0) uncovered++; };
    const addsNew = e => cover[e].some(r => cnt[r] === 0);
    const bySize = [...Array(R).keys()].sort((a, b) => elig[a].length - elig[b].length);
    // Uncovered requirements with no engineer in common each need a stop of their own.
    // alive (optional) limits it to engineers that could still be on a better route; Infinity if one can't be covered.
    function stopsNeeded(alive) {
      const taken = [];
      let k = 0;
      for (const r of bySize) {
        if (cnt[r]) continue;
        let any = false, clash = false;
        for (const e of elig[r]) if (!alive || alive[e]) { any = true; if (taken[e]) clash = true; }
        if (!any) return Infinity;
        if (clash) continue;
        for (const e of elig[r]) if (!alive || alive[e]) taken[e] = true;
        k++;
      }
      return k;
    }
    let nodes = 0, aborted = false;

    // Greedy routes as starting incumbents: nearest useful engineer, and most new coverage (ties to nearest).
    function greedy(most) {
      let last = S, used = 0, d = 0;
      const p = [];
      while (uncovered > 0) {
        let pick = -1, pg = -1;
        for (let e = 0; e < m; e++) {
          if (used & (1 << e)) continue;
          const g = cover[e].filter(r => cnt[r] === 0).length;
          if (!g) continue;
          if (pick < 0 || (most && g > pg) || ((!most || g === pg) && D[last][e] < D[last][pick])) { pick = e; pg = g; }
        }
        d += D[last][pick]; p.push(pick); visit(pick); used |= 1 << pick; last = pick;
      }
      for (const e of p) unvisit(e);
      return { d, p };
    }

    // Phase 1: the fewest engineers that cover everything. Branch on the requirement with the fewest options.
    let cap = Infinity, minStops = 0;
    if (R) {
      const g1 = greedy(true);
      let bestK = g1.p.length;
      const cov = k => {
        if (uncovered === 0) { bestK = k; return; }
        if (++nodes > maxNodes) { aborted = true; return; }
        if (k + stopsNeeded() >= bestK) return;
        let r0 = -1;
        for (const r of bySize) if (!cnt[r]) { r0 = r; break; }
        for (const e of elig[r0]) {
          visit(e); cov(k + 1); unvisit(e);
          if (aborted) return;
        }
      };
      cov(0);
      minStops = bestK;
      if (strict) cap = bestK;
    }

    // Phase 2: best route by distance + W per stop, with at most `cap` stops.
    let best = Infinity, bestPath = [];
    if (R) {
      for (const g of [greedy(false), greedy(true)]) {
        const c = g.d + W * g.p.length;
        if (g.p.length <= cap && c < best) { best = c; bestPath = g.p; }
      }
    }
    const memo = new Map();
    const entry = new Float64Array(m).fill(-1), rcost = new Float64Array(R);
    const path = [];
    function dfs(last, visited, d) {
      if (uncovered === 0) {
        const c = d + W * path.length;
        if (c < best - EPS) { best = c; bestPath = path.slice(); }
        return;
      }
      if (++nodes > maxNodes) { aborted = true; return; }
      // Engineers that could still be on a better route: going straight there must not already cost too much.
      const alive = new Uint8Array(m);
      for (let e = 0; e < m; e++) alive[e] = !(visited & (1 << e)) && d + D[last][e] + W * (path.length + 1) < best - EPS ? 1 : 0;
      const kNeed = stopsNeeded(alive);
      if (kNeed === Infinity || path.length + kNeed > cap) return;
      // Lower bounds on the rest of the distance.
      // (1) The farthest uncovered requirement still needs at least one leg straight from here.
      // (2) Uncovered requirements with no engineer in common each need their own stop, and every stop costs at
      //     least the shortest leg that could arrive there (from here or from another stop still to be made).
      let lb1 = 0;
      for (let r = 0; r < R; r++) {
        if (cnt[r]) continue;
        let mn = Infinity, mi = Infinity;
        for (const e of elig[r]) {
          if (!alive[e]) continue;
          if (D[last][e] < mn) mn = D[last][e];
          if (entry[e] < 0) {
            let x = D[last][e];
            for (let o = 0; o < m; o++) if (o !== e && alive[o] && D[o][e] < x) x = D[o][e];
            entry[e] = x;
          }
          if (entry[e] < mi) mi = entry[e];
        }
        if (mn > lb1) lb1 = mn;
        rcost[r] = mi;
      }
      let lb2 = 0;
      const open = [];
      for (let r = 0; r < R; r++) if (!cnt[r]) open.push(r);
      open.sort((a, b) => rcost[b] - rcost[a]);
      const taken = [];
      for (const r of open) {
        if (elig[r].some(e => alive[e] && taken[e])) continue;
        for (const e of elig[r]) if (alive[e]) taken[e] = true;
        lb2 += rcost[r];
      }
      entry.fill(-1);
      if (d + W * (path.length + kNeed) + Math.max(lb1, lb2) >= best - EPS) return;
      const key = visited * 32 + last;
      const seen = memo.get(key);
      if (seen !== undefined && seen <= d + EPS) return;
      memo.set(key, d);
      const cands = [];
      for (let e = 0; e < m; e++) if (alive[e] && addsNew(e)) cands.push(e);
      cands.sort((a, b) => D[last][a] - D[last][b]);
      for (const e of cands) {
        path.push(e); visit(e);
        dfs(e, visited | (1 << e), d + D[last][e]);
        unvisit(e); path.pop();
        if (aborted) return;
      }
    }
    if (R && !aborted) dfs(S, 0, 0);

    // Lay out the stops and give each requirement to the first stop on the route that can do it.
    const ids = bestPath.map(i => rel[i]);
    let prev = startXyz, total = 0;
    const stops = ids.map(id => {
      const e = data.engineers[id];
      const leg = dist(prev, e.xyz);
      total += leg; prev = e.xyz;
      return { engineer: id, leg, cumulative: total, jobs: [] };
    });
    for (const r of usable) {
      const i = ids.findIndex(id => r.eligible.includes(id));
      if (i >= 0) stops[i].jobs.push(r);
    }
    return { stops, total, stopCost: P, minStops, optimal: !aborted, nodes, missing };
  }

  const api = { dist, bubbleBest, requiredGrade, requirements, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RouterEngine = api;
})(typeof self !== 'undefined' ? self : this);
