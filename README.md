# Elite Dangerous Engineer Router

When you build a new ship you have to visit a pile of engineers. Tell this which engineers you've unlocked, which modules you want engineered and where you're starting, and it works out the fewest engineers that can do all of it and the shortest trip through them.

It's an exact search, not a heuristic. Picking engineers and ordering the trip are solved together, because one engineer often handles several of your modules. The answer is the best route for your settings, usually in a few milliseconds.

## Using it

**Use it online:** https://claviger.github.io/elite-engineer-router/

Or keep your own copy. It's one HTML file with everything built in. No install, no server, no account.

1. Download [`engineer-router.html`](engineer-router.html) (on GitHub, the **Download raw file** button above the file contents).
2. Open it in any modern browser.

Your engineer list, modules, starting system and tuning are saved in that browser's local storage, so they're still there next time.

### 1. Start

Type your starting system. The 25 engineer systems are built in. Any other system name is looked up on [EDSM](https://www.edsm.net/), which needs a connection. You can also type coordinates as `x, y, z`.

Tick **Return here at the end** if you're coming back. The route becomes a loop and the trip home counts toward the distance, so it can pick different engineers, not just a different order. From Sol with Bubble engineers, for example, Plasma Accelerator G5 + FSD G5 one way is Bill Turner then Elvira Martuuk, ending out in Khun. As a loop it's Bill Turner then Felicity Farseer, who's closer to home.

### 2. Engineers you can use

Everyone is ticked by default. Untick the engineers you haven't unlocked. **Bubble** and **Colonia** are shortcuts that select every engineer in one region and none in the other.

### 3. Modules to engineer

Tick each module you want engineered and choose what it needs:

- **Grade 5** means only engineers who offer that module at G5 count. Which blueprint you want doesn't matter, since an engineer's grade for a module is the same for every blueprint.
- **Experimental** means the module is already at G5 and only needs an experimental effect. Any engineer who works on that module can apply one, at any grade.

A few modules don't reach G5 at any Bubble engineer. For those, the best Bubble grade is good enough:

| Module | Grade that counts | Best Bubble engineers |
|---|---|---|
| Shield Cell Bank | G3 | Lori Jameson |
| FSD Interdictor | G4 | Colonel Bris Dekker |
| AFMU, Fuel Scoop, Life Support, Refinery | G4 | Lori Jameson |
| Cargo Rack | G4 | Bill Turner, Ram Tah, Tiana Fortune |
| Guardian Gauss / Plasma / Shard | G1 | Ram Tah |

Colonia engineers count whenever they meet the same bar.

### The route

Each stop shows the engineer, system, base, how far that leg is, and which of your modules to do there. A module goes to the first stop on the route that can do it. Without **Return here at the end**, the trip ends wherever the last engineer is. With it, a last card shows the leg home.

**Tuning: "One fewer engineer is worth"** sets how distance trades against extra stops. The route minimizes `distance + (that many Ly × engineers visited)`.

- The default is 1,000 Ly. Bubble legs are rarely more than a few hundred light years, so inside the Bubble this nearly always means fewest engineers first. But it won't send you 22,000 Ly to Colonia to save one stop, which a strict fewest-engineers rule happily does, since the Colonia engineers each cover a lot.
- All the way right, **Any distance**, is strict fewest engineers first, then the shortest trip among those.
- All the way left is the shortest trip however many engineers it takes.

When fewer engineers could do the job but the trip isn't worth it at your setting, the page says so.

## What it doesn't know

- Distances are straight-line light years between systems, the same numbers edtools.cc/dist gives. Your actual trip depends on your jump range and on how far each engineer's base is from the arrival star.
- It doesn't track materials or unlock requirements.
- It assumes an engineer's grade for a module applies to every blueprint of that module. That's true in the blueprint data I checked (EDSY and Coriolis). The one oddity is the launcher Ammo Capacity blueprint, which only goes to G1 anywhere.
- Odyssey on-foot engineers and suit/weapon engineering are out of scope.

## Data

- **Engineers and grades:** transcribed from [Inara's engineer list](https://inara.cz/elite/engineers/), ship modules, printed 2026-12-08. 21 Bubble and 4 Colonia engineers.
- **Coordinates:** EDSM, cross-checked against edtools.cc/dist.

If Frontier changes an engineer, edit `src/data.js` and rebuild.

## Building from source

You only need this if you're changing the code or the data. You'll need Node.js (no npm packages).

```
src/template.html   page markup, styles and UI script
src/engine.js       eligibility rules and the route search
src/data.js         engineers, coordinates and modules
tools/build.js      inlines engine and data into the template, writing engineer-router.html
test/engine.js      data checks, grade rules, and the search against brute force
```

```bash
npm run build
npm test
```

### How the search works

1. Requirements that have the same set of eligible engineers are merged, and a requirement whose set contains another's is dropped, since covering the smaller set covers it.
2. Phase 1 finds the minimum number of engineers that covers everything, with a branch and bound set cover search.
3. Phase 2 is a depth-first branch and bound over routes (open, or closed back to the start for a round trip). Every step must cover something new: distances are straight-line, so the triangle inequality holds and a stop that adds nothing never helps. It prunes with two distance lower bounds (the farthest uncovered requirement from the current position, and a sum over requirements that share no engineers), a lower bound on stops still needed, for round trips a bound from every remaining stop needing a leg in and a leg out, a memo on (engineers visited, current engineer), and by dropping any engineer that's already too far away to be on a better route.

The tests compare it against brute force on several hundred random cases at four stop-cost settings. The worst case I could build, every module type with all 25 engineers, finishes in about 1.5 seconds. If the search ever hits its node limit, the page says the route is the best found rather than the proven best.

## License

MIT. See [LICENSE](LICENSE).

Elite Dangerous game data is the property of Frontier Developments plc. This project is not endorsed by or affiliated with Frontier Developments.
