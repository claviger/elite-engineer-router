// Ship engineers and engineerable ship modules for Elite Dangerous (no Odyssey on-foot engineering).
//
// Engineers and grades: transcribed from Inara's "All engineers / Ship modules" page (inara.cz/elite/engineers/),
// printed 2026-12-08. The grade is the highest grade that engineer offers for that module.
// Coordinates: EDSM (www.edsm.net/api-v1/system), cross-checked against edtools.cc/dist.
// Blueprint (pattern) names and their max grades: EDSY (github.com/taleden/EDSY), cross-checked against
// Coriolis (github.com/EDCD/coriolis-data). Pre-engineered-only and Guardian tech broker blueprints are left out.
// Where neither source lists the blueprints for a module, it gets one generic "A specific blueprint" pattern.
(function (root) {
  const P = (name, max = 5) => ({ name, max });
  const WEAPON = ['Efficient', 'Lightweight', 'Long Range', 'Overcharged', 'Short Range', 'Sturdy'];
  const RAPID = ['Efficient', 'Focused', 'Lightweight', 'Long Range', 'Overcharged', 'Rapid Fire', 'Short Range', 'Sturdy'];
  const BALLISTIC = ['Efficient', 'High Capacity', 'Lightweight', 'Long Range', 'Overcharged', 'Rapid Fire', 'Short Range', 'Sturdy'];
  const EXPLOSIVE = ['High Capacity', 'Lightweight', 'Rapid Fire', 'Sturdy'];
  const SCANNER = ['Fast Scan', 'Lightweight', 'Long Range', 'Reinforced', 'Shielded', 'Wide Angle'];
  const MISC = ['Lightweight', 'Reinforced', 'Shielded'];
  const LAUNCHER = [P('Ammo Capacity', 1), ...MISC.map(n => P(n))];
  const ARMOUR = ['Blast Resistant', 'Heavy Duty', 'Kinetic Resistant', 'Lightweight', 'Thermal Resistant'];
  const GENERIC = [P('A specific blueprint')];
  const ps = names => names.map(n => (typeof n === 'string' ? P(n) : n));

  // key: [display name, category, patterns]
  const MODULES = {
    beam: ['Beam Laser', 'Weapons', ps(WEAPON)],
    burst: ['Burst Laser', 'Weapons', ps(RAPID)],
    pulse: ['Pulse Laser', 'Weapons', ps(RAPID)],
    cannon: ['Cannon', 'Weapons', ps(BALLISTIC)],
    frag: ['Fragment Cannon', 'Weapons', ps(['Double Shot', 'Efficient', 'High Capacity', 'Lightweight', 'Overcharged', 'Rapid Fire', 'Sturdy'])],
    mc: ['Multi-cannon', 'Weapons', ps(BALLISTIC)],
    plasma: ['Plasma Accelerator', 'Weapons', ps(RAPID)],
    rail: ['Rail Gun', 'Weapons', ps(['High Capacity', 'Lightweight', 'Long Range', 'Short Range', 'Sturdy'])],
    missile: ['Missile Rack', 'Weapons', ps(EXPLOSIVE)],
    seeker: ['Seeker Missile Rack', 'Weapons', ps(EXPLOSIVE)],
    torpedo: ['Torpedo Pylon', 'Weapons', ps(['Lightweight', 'Sturdy'])],
    mine: ['Mine Launcher', 'Weapons', ps(EXPLOSIVE)],
    ggauss: ['Guardian Gauss Cannon', 'Weapons', GENERIC],
    gplasma: ['Guardian Plasma Charger', 'Weapons', GENERIC],
    gshard: ['Guardian Shard Cannon', 'Weapons', GENERIC],
    abrasion: ['Abrasion Blaster', 'Mining tools', GENERIC],
    enzyme: ['Enzyme Missile Rack', 'Mining tools', GENERIC],
    mininglaser: ['Mining Laser', 'Mining tools', ps(['Long Range'])],
    sb: ['Shield Booster', 'Utility', ps(['Blast Resistant', 'Heavy Duty', 'Kinetic Resistant', 'Resistance Augmented', 'Thermal Resistant'])],
    chaff: ['Chaff Launcher', 'Utility', LAUNCHER],
    ecm: ['Electronic Countermeasure', 'Utility', ps(MISC)],
    heatsink: ['Heat Sink Launcher', 'Utility', LAUNCHER],
    pointdefence: ['Point Defence', 'Utility', LAUNCHER],
    fsws: ['Frame Shift Wake Scanner', 'Utility', ps(SCANNER)],
    kws: ['Kill Warrant Scanner', 'Utility', ps(SCANNER)],
    manifest: ['Manifest Scanner', 'Utility', ps(SCANNER)],
    armour: ['Armour', 'Core internals', ps(ARMOUR)],
    pp: ['Power Plant', 'Core internals', ps(['Armoured', 'Low Emissions', 'Overcharged'])],
    thrusters: ['Thrusters', 'Core internals', ps(['Clean Tuning', 'Dirty Tuning', 'Strengthening'])],
    fsd: ['Frame Shift Drive', 'Core internals', ps(['Faster Boot Sequence', 'Increased Range', 'Shielded'])],
    lifesupport: ['Life Support', 'Core internals', ps(MISC)],
    pd: ['Power Distributor', 'Core internals', ps(['Charge Enhanced', 'Engine Focused', 'High Charge Capacity', 'Shielded', 'System Focused', 'Weapon Focused'])],
    sensors: ['Sensors', 'Core internals', ps(['Lightweight', 'Long Range', 'Wide Angle'])],
    sg: ['Shield Generator', 'Optional internals', ps(['Enhanced Low Power', 'Kinetic Resistant', 'Reinforced', 'Thermal Resistant'])],
    scb: ['Shield Cell Bank', 'Optional internals', [P('Rapid Charge', 4), P('Specialised', 4)]],
    hrp: ['Hull Reinforcement Package', 'Optional internals', ps(ARMOUR)],
    mrp: ['Module Reinforcement Package', 'Optional internals', ps(['Heavy Duty'])],
    fsdi: ['Frame Shift Drive Interdictor', 'Optional internals', ps(['Expanded Capture Arc', 'Longer Range'])],
    afmu: ['Auto Field-Maintenance Unit', 'Optional internals', ps(['Shielded'])],
    fuelscoop: ['Fuel Scoop', 'Optional internals', ps(['Scoop Rate Enhanced', 'Shielded'])],
    refinery: ['Refinery', 'Optional internals', ps(['Shielded'])],
    cargo: ['Cargo Rack', 'Optional internals', [P('Extended Cargo Rack', 4)]],
    dss: ['Detailed Surface Scanner', 'Optional internals', ps(['Expanded Radius', 'Long Range'])],
    collector: ['Collector Limpet Controller', 'Limpet controllers', ps(MISC)],
    fueltransfer: ['Fuel Transfer Limpet Controller', 'Limpet controllers', ps(MISC)],
    hatchbreaker: ['Hatch Breaker Limpet Controller', 'Limpet controllers', ps(MISC)],
    prospector: ['Prospector Limpet Controller', 'Limpet controllers', ps(MISC)],
  };

  // [name, region, system, base, [x, y, z], { module: max grade }]
  const ENGINEERS = [
    ['Bill Turner', 'Bubble', 'Alioth', 'Turner Metallics Inc', [-33.65625, 72.46875, -20.65625],
      { dss: 5, plasma: 5, sensors: 5, cargo: 4, afmu: 3, fsws: 3, fuelscoop: 3, kws: 3, lifesupport: 3, manifest: 3, refinery: 3 }],
    ['Broo Tarquin', 'Bubble', 'Muang', "Broo's Legacy", [17.03125, -172.78125, -3.46875],
      { beam: 5, burst: 5, pulse: 5 }],
    ['Chloe Sedesi', 'Bubble', 'Shenve', 'Cinder Dock', [351.96875, -373.46875, -711.09375],
      { thrusters: 5, fsd: 3 }],
    ['Colonel Bris Dekker', 'Bubble', 'Sol', "Dekker's Yard", [0, 0, 0],
      { fsdi: 4, fsd: 3 }],
    ['Didi Vatermann', 'Bubble', 'Leesti', 'Vatermann LLC', [72.75, 48.75, 68.25],
      { sb: 5, sg: 3 }],
    ['Elvira Martuuk', 'Bubble', 'Khun', 'Long Sight Base', [-171.59375, 19.96875, -56.96875],
      { fsd: 5, sg: 3, thrusters: 2, scb: 1 }],
    ['Etienne Dorn', 'Colonia', 'Los', "Kraken's Retreat", [-9509.34375, -886.3125, 19820.125],
      { dss: 5, fsws: 5, kws: 5, lifesupport: 5, manifest: 5, plasma: 5, pd: 5, pp: 5, rail: 5, sensors: 5 }],
    ['Felicity Farseer', 'Bubble', 'Deciat', 'Farseer Inc', [122.625, -0.8125, -47.28125],
      { fsd: 5, dss: 3, sensors: 3, thrusters: 3, fsdi: 1, pp: 1, sb: 1 }],
    ['Hera Tani', 'Bubble', 'Kuwemaki', "The Jet's Hole", [134.65625, -226.90625, -7.8125],
      { dss: 5, pp: 5, pd: 3, sensors: 3 }],
    ['Juri Ishmaak', 'Bubble', 'Giryak', "Pater's Memorial", [14.6875, 27.65625, 108.65625],
      { abrasion: 5, dss: 5, enzyme: 5, mine: 5, mininglaser: 5, sensors: 5, fsws: 3, kws: 3, manifest: 3, missile: 3, seeker: 3, torpedo: 3 }],
    ['Lei Cheung', 'Bubble', 'Laksak', "Trader's Rest", [-21.53125, -6.3125, 116.03125],
      { dss: 5, sensors: 5, sg: 5, sb: 3 }],
    ['Liz Ryder', 'Bubble', 'Eurybia', 'Demolition Unlimited', [51.40625, -54.40625, -30.5],
      { missile: 5, seeker: 5, torpedo: 5, abrasion: 3, enzyme: 3, mine: 3, mininglaser: 3, armour: 1, hrp: 1 }],
    ['Lori Jameson', 'Bubble', 'Shinrarta Dezhra', 'Jameson Base', [55.71875, 17.59375, 27.15625],
      { dss: 5, sensors: 5, afmu: 4, fuelscoop: 4, lifesupport: 4, refinery: 4, fsws: 3, kws: 3, manifest: 3, scb: 3 }],
    ['Marco Qwent', 'Bubble', 'Sirius', 'Qwent Research Base', [6.25, -1.28125, -5.75],
      { pp: 4, pd: 3 }],
    ['Marsha Hicks', 'Colonia', 'Tir', 'The Watchtower', [-9532.9375, -923.4375, 19799.125],
      { cannon: 5, collector: 5, frag: 5, fuelscoop: 5, fueltransfer: 5, hatchbreaker: 5, mc: 5, prospector: 5, refinery: 5 }],
    ['Mel Brandon', 'Colonia', 'Luchtaine', 'The Brig', [-9523.3125, -914.46875, 19825.90625],
      { beam: 5, burst: 5, fsd: 5, fsdi: 5, pulse: 5, sb: 5, sg: 5, thrusters: 5, scb: 4 }],
    ['Petra Olmanova', 'Colonia', 'Asura', 'Sanctuary', [-9550.28125, -916.65625, 19816.1875],
      { armour: 5, afmu: 5, chaff: 5, ecm: 5, heatsink: 5, hrp: 5, mine: 5, missile: 5, mrp: 5, pointdefence: 5, seeker: 5, torpedo: 5 }],
    ['Professor Palin', 'Bubble', 'Arque', 'Abel Laboratory', [66.5, 38.0625, 61.125],
      { thrusters: 5, fsd: 3 }],
    ['Ram Tah', 'Bubble', 'Meene', 'Phoenix Base', [118.78125, -56.4375, -97.1875],
      { chaff: 5, ecm: 5, heatsink: 5, pointdefence: 5, cargo: 4, collector: 4, fueltransfer: 4, prospector: 4, hatchbreaker: 3, ggauss: 1, gplasma: 1, gshard: 1 }],
    ['Selene Jean', 'Bubble', 'Kuk', "Prospector's Rest", [-21.28125, 69.09375, -16.3125],
      { armour: 5, hrp: 5, mrp: 5 }],
    ['The Dweller', 'Bubble', 'Wyrd', 'Black Hide', [-11.625, 31.53125, -3.9375],
      { pd: 5, pulse: 4, beam: 3, burst: 3 }],
    ['The Sarge', 'Bubble', 'Beta-3 Tucani', 'The Beach', [32.25, -55.1875, 23.875],
      { cannon: 5, collector: 5, fueltransfer: 5, hatchbreaker: 5, prospector: 5, rail: 3 }],
    ['Tiana Fortune', 'Bubble', 'Achenar', "Fortune's Loss", [67.5, -119.46875, 24.84375],
      { collector: 5, fsws: 5, fueltransfer: 5, hatchbreaker: 5, kws: 5, manifest: 5, prospector: 5, sensors: 5, cargo: 4, dss: 3, fsdi: 3 }],
    ['Tod "The Blaster" McQuinn', 'Bubble', 'Wolf 397', 'Trophy Camp', [40, 79.21875, -10.40625],
      { mc: 5, rail: 5, frag: 3, cannon: 2 }],
    ['Zacariah Nemo', 'Bubble', 'Yoru', 'Nemo Cyber Party Base', [97.875, -86.90625, 64.125],
      { frag: 5, mc: 3, plasma: 2 }],
  ];

  const data = {
    modules: Object.entries(MODULES).map(([key, [name, cat, patterns]]) => ({ key, name, cat, patterns })),
    engineers: ENGINEERS.map(([name, region, system, base, xyz, grades], i) => ({ id: i, name, region, system, base, xyz, grades })),
    categories: ['Weapons', 'Utility', 'Core internals', 'Optional internals', 'Limpet controllers', 'Mining tools'],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.RouterData = data;
})(typeof self !== 'undefined' ? self : this);
