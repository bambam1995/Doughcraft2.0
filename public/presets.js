/**
 * DoughCraft — 19 Pre-Loaded Bakery-Tested Dough Presets across 6 Categories
 * Every preset includes clear, exact ingredient-order instructions & visual cues.
 * Isomorphic UMD module (Browser: window.DoughPresets, Node: module.exports)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DoughPresets = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CATEGORIES = [
    { id: 'lean', label: 'Lean Breads', icon: '🥖' },
    { id: 'pizza', label: 'Pizza', icon: '🍕' },
    { id: 'enriched', label: 'Enriched Doughs', icon: '🥐' },
    { id: 'flatbread', label: 'Flatbreads', icon: '🫓' },
    { id: 'pasta', label: 'Pasta & Noodles', icon: '🍜' },
    { id: 'pastry', label: 'Pastry', icon: '🥧' }
  ];

  const PRESETS = [
    // ==================== LEAN BREADS ====================
    {
      id: 'country-sourdough',
      name: 'Country Sourdough Boule',
      category: 'lean',
      description: 'Open-crumb artisan hearth loaf with 20% whole wheat and overnight cold retard.',
      ovenTempF: 475,
      bakeSurface: 'Preheated Dutch Oven',
      defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 885, totalWeight: 1770, flourWeight: 1000 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 80, densityKey: 'bread_flour' },
        { id: 'f2', name: 'Whole Wheat Flour', pct: 20, densityKey: 'whole_wheat' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water (80°F)', pct: 75, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'levain', pct: 20, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Build Levain', durationMin: 300, type: 'preferment', notes: 'Mix levain flour, warm water, and seed starter in a jar. Cover loosely and ferment at 75–78°F until doubled, bubbly, and domed.' },
        { id: 't2', name: 'Autolyse (Flour + Water Only)', durationMin: 45, type: 'autolyse', notes: 'ORDER: Add warm water to your mixing bowl first, then add all flours. Mix by hand just until no dry spots remain (do NOT add salt yet). Cover and rest 45 min so flour hydrates.' },
        { id: 't3', name: 'Add Starter, Then Salt', durationMin: 15, type: 'mix', notes: 'ORDER: Spread your active starter across the top of the dough and dimple/pinch it in for 2 min. Next, sprinkle the fine sea salt over the dough with a splash of water and squeeze/fold 3–5 min until smooth and cohesive.' },
        { id: 't4', name: 'Bulk Fermentation + 4 Stretch & Folds', durationMin: 240, type: 'bulk', notes: 'Keep dough covered at ~74–78°F. With wet hands, do 4 sets of stretch-and-folds (or coil folds) at 30, 60, 90, and 120 min. Let rest undisturbed until dough rises ~50–70% and looks domed and jiggly.' },
        { id: 't5', name: 'Divide, Preshape & Final Shape', durationMin: 30, type: 'shape', notes: 'Turn onto a lightly floured counter, divide if making 2 loaves, and gently round into loose balls. Rest uncovered 25 min, then stitch/roll into tight boules and place seam-side UP in floured bannetons.' },
        { id: 't6', name: 'Cold Proof (Fridge 38°F)', durationMin: 720, type: 'proof', notes: 'Cover bannetons in a bag or towel and refrigerate 12–16 hours. Cold dough scores cleanly and develops blistered crust and deeper flavor.' },
        { id: 't7', name: 'Preheat Dutch Oven (475°F)', durationMin: 45, type: 'preheat', notes: 'Place empty Dutch oven with lid on in the center rack and preheat to 475°F for a full 45 min.' },
        { id: 't8', name: 'Score & Bake Covered (475°F)', durationMin: 20, type: 'bake', notes: 'Flip cold dough onto parchment, score 1 deep 45° slash across the top, lower into hot Dutch oven, drop 2 ice cubes under the parchment for steam, and cover with lid.' },
        { id: 't9', name: 'Bake Uncovered (450°F) & Cool', durationMin: 22, type: 'bake', notes: 'Remove lid, drop oven to 450°F, and bake 20–25 min until deep mahogany brown (internal temp 205–210°F). Cool at least 1 hour before slicing.' }
      ]
    },
    {
      id: 'french-baguette',
      name: 'Classic French Baguette',
      category: 'lean',
      description: 'Crisp, shattering crust with creamy, irregular honeycomb crumb built on overnight poolish.',
      ovenTempF: 480,
      bakeSurface: 'Baking Steel + Steam Pan',
      defaultScaling: { mode: 'balls', ballCount: 3, ballWeight: 340, totalWeight: 1020, flourWeight: 600 },
      flours: [
        { id: 'f1', name: 'Bread / T65 Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water', pct: 68, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i3', name: 'Instant Yeast', pct: 0.4, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'poolish', pct: 30, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Make Overnight Poolish', durationMin: 720, type: 'preferment', notes: 'ORDER: Stir Step 1 water + pinch of instant yeast until dissolved, then stir in Step 1 flour until smooth. Cover and ferment 12–14h at cool room temp until foamy and slightly domed.' },
        { id: 't2', name: 'Autolyse (Poolish + Water + Flour)', durationMin: 30, type: 'autolyse', notes: 'ORDER: Pour remaining water into the bowl, scrape in all of the bubbly poolish, and swirl to loosen. Add remaining flour and mix just until shaggy (hold back salt & final yeast). Rest 30 min.' },
        { id: 't3', name: 'Add Yeast & Salt, Then Knead', durationMin: 10, type: 'mix', notes: 'ORDER: Sprinkle instant yeast and fine sea salt over the dough. Knead 5–7 min by hand or mixer on medium-low until smooth, elastic, and slightly tacky.' },
        { id: 't4', name: 'Bulk Fermentation (2 Folds)', durationMin: 120, type: 'bulk', notes: 'Cover and ferment 2 hours at ~74°F, performing 1 gentle stretch-and-fold at 40 min and another at 80 min to build tension.' },
        { id: 't5', name: 'Divide, Preshape & Shape Baguettes', durationMin: 35, type: 'shape', notes: 'Divide gently into equal pieces, preshape into loose cylinders, and rest covered 20 min. Flatten gently, fold top third down, bottom third up, seal seam, and roll into 16" tapered logs.' },
        { id: 't6', name: 'Final Proof on Couche', durationMin: 50, type: 'proof', notes: 'Proof seam-side up on a heavily floured linen couche or pleated parchment for 45–60 min until puffy and a gentle poke springs back slowly.' },
        { id: 't7', name: 'Preheat Baking Steel & Steam Pan (480°F)', durationMin: 45, type: 'preheat', notes: 'Preheat baking steel on middle rack and an empty metal/cast-iron pan on the bottom rack for 45 min.' },
        { id: 't8', name: 'Score & Bake with Steam', durationMin: 22, type: 'bake', notes: 'Transfer seam-side down, make 5 overlapping shallow slashes down the center, slide onto steel, and immediately pour 1 cup boiling water into the bottom steam pan. Bake 20–24 min until deep golden.' }
      ]
    },
    {
      id: 'artisan-ciabatta',
      name: 'Artisan Ciabatta',
      category: 'lean',
      description: 'High-hydration slipper bread with cavernous open crumb and aromatic Italian biga.',
      ovenTempF: 475,
      bakeSurface: 'Baking Steel / Stone',
      defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 460, totalWeight: 920, flourWeight: 500 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water (Bassinage)', pct: 82, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Extra Virgin Olive Oil', pct: 2.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i3', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i4', name: 'Instant Yeast', pct: 0.5, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'biga', pct: 35, hydration: 55 },
      timeline: [
        { id: 't1', name: 'Make Overnight Biga', durationMin: 840, type: 'preferment', notes: 'ORDER: Dissolve Step 1 pinch of yeast in cool Step 1 water, then mix in Step 1 flour just until shaggy clumps form (do not knead smooth). Cover and ferment 14–16h at 62–66°F.' },
        { id: 't2', name: 'Mix Base Dough, Then Bassinage Water & Oil', durationMin: 15, type: 'mix', notes: 'ORDER: Tear biga into chunks in the bowl with 80% of the remaining water, remaining flour, and yeast. Mix until smooth, add salt, then slowly trickle in the last 20% water a splash at a time until glossy and slapping the bowl. Drizzle in olive oil LAST.' },
        { id: 't3', name: 'Bulk Fermentation + 3 Wet-Hand Coil Folds', durationMin: 150, type: 'bulk', notes: 'Transfer to an oiled tub. Perform 3 gentle wet-hand coil folds at 30, 60, and 90 min. Let rise until doubled, bubbly, and wobbly.' },
        { id: 't4', name: 'Turn Out & Cut Slippers (Do Not Degas)', durationMin: 15, type: 'shape', notes: 'Flour the counter generously, tip dough out gently without punching down, flour the top, and cut straight into 2 rectangles with a bench scraper.' },
        { id: 't5', name: 'Final Proof', durationMin: 45, type: 'proof', notes: 'Lift carefully onto heavily floured parchment, dimple lightly if uneven, cover loosely, and rest 40–45 min.' },
        { id: 't6', name: 'Preheat Steel & Steam Tray (475°F)', durationMin: 45, type: 'preheat', notes: 'Preheat baking steel/stone and a bottom steam pan to 475°F.' },
        { id: 't7', name: 'Bake with Steam', durationMin: 22, type: 'bake', notes: 'Slide parchment onto steel, add 1 cup boiling water to steam pan for first 10 min, then bake until crisp, blistered, and golden brown.' }
      ]
    },

    // ==================== PIZZA (Tailored for Ooni Halo Core 4.8 Qt Spiral Mixer) ====================
    {
      id: 'neapolitan-pizza',
      name: 'Neapolitan Pizza',
      category: 'pizza',
      description: 'Classic AVPN-inspired Tipo 00 dough mixed on the Ooni Halo Core 4.8 Qt spiral mixer for airy leopard-spotted crust.',
      ovenTempF: 850,
      bakeSurface: 'Pizza Oven / Max Broiler Steel',
      defaultScaling: { mode: 'balls', ballCount: 4, ballWeight: 260, totalWeight: 1040, flourWeight: 626 },
      flours: [
        { id: 'f1', name: 'Tipo 00 Pizza Flour', pct: 100, densityKey: 'tipo_00' }
      ],
      ingredients: [
        { id: 'i1', name: 'Cold Water', pct: 63, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Fine Sea Salt', pct: 2.8, role: 'salt', densityKey: 'salt' },
        { id: 'i3', name: 'Instant Dry Yeast', pct: 0.2, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Ooni Halo Core: Combine & Pick-Up (Speed 3 / 15%)', durationMin: 2, type: 'mix', notes: 'SETUP: Fit Spiral Dough Hook, Breaker Bar & Splash Guard on your Ooni Halo Core 4.8 Qt. ORDER: 1) Pour cold water into the bowl first. 2) Add Tipo 00 flour and instant yeast on top (hold back salt). 3) Mix on Speed 3 (15% / ~85 RPM) for 1–2 min until a shaggy mass forms with no loose dry flour.' },
        { id: 't2', name: 'Ooni Halo Core: Add Salt & Knead (Speed 5–6 / 25–30%)', durationMin: 9, type: 'mix', notes: 'ORDER: Sprinkle fine sea salt through the splash guard spout while running. Increase to Speed 5–6 (25–30% / ~111–123 RPM) and knead 8–10 min until dough climbs the spiral hook, pulls cleanly away from the bowl walls, and feels smooth and satiny.' },
        { id: 't3', name: 'In-Bowl Rest & Final Polish (Speed 3 / 15%)', durationMin: 11, type: 'mix', notes: 'Turn off the Ooni Halo Core and let dough rest right in the covered bowl for 10 min to relax the gluten. Then run Speed 3 (15% / ~85 RPM) for 30–60 seconds to tighten into a glossy pumpkin.' },
        { id: 't4', name: 'Room Temp Bulk Rest', durationMin: 120, type: 'bulk', notes: 'Tilt head back, remove dough into a lightly oiled container, cover tightly, and rest 2 hours at 70–72°F.' },
        { id: 't5', name: 'Cold Ferment (Fridge 38–40°F)', durationMin: 1440, type: 'proof', notes: 'Refrigerate in an airtight oiled container for 24–48 hours for deep flavor and easy hand-stretching.' },
        { id: 't6', name: 'Divide, Ball & Warm Up', durationMin: 240, type: 'shape', notes: 'Divide into equal balls, tuck seams tightly underneath, place in a covered dough box, and let warm at room temp 3–4 hours until puffy and relaxed.' },
        { id: 't7', name: 'Preheat Pizza Oven / Baking Steel', durationMin: 45, type: 'preheat', notes: 'Heat pizza oven to 850–900°F (90s bake) OR home oven with top-rack baking steel at max temp (550°F) for 45–60 min.' },
        { id: 't8', name: 'Hand-Stretch & Bake', durationMin: 10, type: 'bake', notes: 'Press from the center outward leaving a 1" puffy rim (never use a rolling pin). Top lightly with crushed San Marzano tomatoes & fresh mozzarella and bake until blistered.' }
      ]
    },
    {
      id: 'ny-pizza',
      name: 'New York Style Pizza',
      category: 'pizza',
      description: 'Foldable, crisp-bottomed NY slice mixed on the Ooni Halo Core 4.8 Qt with olive oil added last.',
      ovenTempF: 550,
      bakeSurface: 'Baking Steel (550°F)',
      defaultScaling: { mode: 'balls', ballCount: 3, ballWeight: 320, totalWeight: 960, flourWeight: 570 },
      flours: [
        { id: 'f1', name: 'High-Protein Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Cool Water', pct: 62, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Extra Virgin Olive Oil', pct: 2.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i3', name: 'Sugar (or Diastatic Malt)', pct: 1.5, role: 'sugar', densityKey: 'sugar' },
        { id: 'i4', name: 'Fine Sea Salt', pct: 2.5, role: 'salt', densityKey: 'salt' },
        { id: 'i5', name: 'Instant Dry Yeast', pct: 0.4, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Ooni Halo Core: Combine & Pick-Up (Speed 3 / 15%)', durationMin: 2, type: 'mix', notes: 'SETUP: Spiral Dough Hook + Breaker Bar + Splash Guard on your Ooni Halo Core 4.8 Qt. ORDER: 1) Pour cool water into the bowl. 2) Add bread flour, instant yeast, and sugar/malt (hold back salt and olive oil). 3) Run Speed 3 (15% / ~85 RPM) for 1–2 min until shaggy.' },
        { id: 't2', name: 'Ooni Halo Core: Add Salt, Knead, Then Oil Last (Speed 5–6)', durationMin: 9, type: 'mix', notes: 'ORDER: 1) Add fine sea salt through the spout and bump to Speed 5–6 (25–30% / ~111–123 RPM) for 6 min until smooth. 2) Drop to Speed 3–4 (15–20%) and slowly drizzle in olive oil LAST, mixing 2–3 min until fully absorbed and silky.' },
        { id: 't3', name: 'In-Bowl Rest & Polish (Speed 3 / 15%)', durationMin: 11, type: 'mix', notes: 'Rest 10 min in the covered mixer bowl, then pulse 30–45 seconds on Speed 3 (15%) for a tight, smooth finish.' },
        { id: 't4', name: 'Divide & Ball Immediately', durationMin: 10, type: 'shape', notes: 'Divide into equal portions, shape into tight smooth balls, and place each in a lightly oiled container or dough tray.' },
        { id: 't5', name: 'Cold Ferment (24–72h)', durationMin: 1440, type: 'proof', notes: 'Refrigerate 24–72 hours (48h is the sweet spot) for crisp, blistered NY crust and classic pizzeria flavor.' },
        { id: 't6', name: 'Counter Temper Before Stretching', durationMin: 120, type: 'proof', notes: 'Take dough balls out of the fridge 2 hours before dinner so the gluten relaxes.' },
        { id: 't7', name: 'Preheat Baking Steel (550°F)', durationMin: 60, type: 'preheat', notes: 'Preheat baking steel on the upper-middle rack at 550°F for a full hour.' },
        { id: 't8', name: 'Stretch, Top & Bake', durationMin: 15, type: 'bake', notes: 'Stretch thin on a semolina-dusted peel, top with sauce and low-moisture shredded mozzarella, and bake 6–7 min (optional 45s broil at the end).' }
      ]
    },
    {
      id: 'detroit-pizza',
      name: 'Detroit Style Pan Pizza',
      category: 'pizza',
      description: 'Cloud-like 72% hydration focaccia crumb mixed on the Ooni Halo Core 4.8 Qt with caramelized cheese frico edges.',
      ovenTempF: 500,
      bakeSurface: '10×14" Steel Detroit Pan',
      defaultScaling: { mode: 'balls', ballCount: 1, ballWeight: 560, totalWeight: 560, flourWeight: 314 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Cool Water (Hold 10% for Bassinage)', pct: 72, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Olive Oil', pct: 3.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i3', name: 'Fine Sea Salt', pct: 2.5, role: 'salt', densityKey: 'salt' },
        { id: 'i4', name: 'Instant Yeast', pct: 0.8, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Ooni Halo Core: Initial Mix (Speed 3 / 15%)', durationMin: 2, type: 'mix', notes: 'SETUP: Spiral Dough Hook + Breaker Bar + Splash Guard on your Ooni Halo Core 4.8 Qt. ORDER: 1) Pour 90% of the water into the bowl (reserve 10% for Step 2). 2) Add bread flour and instant yeast. 3) Run Speed 3 (15% / ~85 RPM) for 2 min until combined.' },
        { id: 't2', name: 'Ooni Halo Core: Salt, Bassinage Water & Oil (Speed 6–7 / 30–35%)', durationMin: 10, type: 'mix', notes: 'ORDER: 1) Add salt and increase to Speed 6 (30% / ~123 RPM) for 5 min until strong gluten forms. 2) Trickle in the reserved 10% water a splash at a time at Speed 6–7 (30–35%) until absorbed and slapping the bowl. 3) Drop to Speed 3–4 (15–20%) and drizzle in olive oil LAST for 2 min.' },
        { id: 't3', name: 'Bulk Fermentation (1 Coil Fold)', durationMin: 120, type: 'bulk', notes: 'Transfer to an oiled bowl, cover, and rise 2 hours at room temp, doing 1 gentle wet-hand coil fold at 30 min.' },
        { id: 't4', name: 'Press into Generously Oiled Pan', durationMin: 10, type: 'shape', notes: 'Coat your Detroit pan generously with 2–3 tbsp olive oil. Place dough inside, flip to coat in oil, and gently press toward the corners (if it snaps back, rest 10 min and press again).' },
        { id: 't5', name: 'Final Pan Proof', durationMin: 90, type: 'proof', notes: 'Cover pan and proof 1.5 hours until puffy, airy, and filling every corner.' },
        { id: 't6', name: 'Preheat Oven (500°F)', durationMin: 30, type: 'preheat', notes: 'Preheat oven to 500°F (place baking steel on lower-middle rack if you have one for an extra-crisp bottom).' },
        { id: 't7', name: 'Cheese Edges, Sauce Stripes & Bake', durationMin: 15, type: 'bake', notes: 'Layer cubed brick/mozzarella cheese all the way to the pan walls, add pepperoni, spoon 2–3 racing stripes of sauce on top, and bake 13–15 min until edges are dark lacy frico.' }
      ]
    },
    {
      id: 'sicilian-pizza',
      name: 'Sicilian Sheet Pan Pizza',
      category: 'pizza',
      description: 'Thick, crisp-bottomed, airy half-sheet pan pizza mixed on the Ooni Halo Core 4.8 Qt.',
      ovenTempF: 475,
      bakeSurface: 'Oiled Half-Sheet Pan (13×18")',
      defaultScaling: { mode: 'balls', ballCount: 1, ballWeight: 950, totalWeight: 950, flourWeight: 537 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water', pct: 68, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Olive Oil', pct: 4.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i3', name: 'Sugar', pct: 2.0, role: 'sugar', densityKey: 'sugar' },
        { id: 'i4', name: 'Fine Sea Salt', pct: 2.2, role: 'salt', densityKey: 'salt' },
        { id: 'i5', name: 'Instant Yeast', pct: 0.7, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Ooni Halo Core: Combine & Pick-Up (Speed 3 / 15%)', durationMin: 2, type: 'mix', notes: 'SETUP: Spiral Dough Hook + Breaker Bar + Splash Guard on your Ooni Halo Core 4.8 Qt. ORDER: 1) Pour water into the bowl first. 2) Add bread flour, instant yeast, and sugar (hold salt and olive oil). 3) Run Speed 3 (15% / ~85 RPM) for 2 min until shaggy.' },
        { id: 't2', name: 'Ooni Halo Core: Add Salt, Knead, Then Oil Last (Speed 5–6)', durationMin: 10, type: 'mix', notes: 'ORDER: 1) Add fine sea salt and knead on Speed 5–6 (25–30% / ~111–123 RPM) for 6–7 min until smooth and elastic. 2) Drop to Speed 3–4 (15–20%) and drizzle in olive oil LAST for 2–3 min until glossy and pulling clean from the bowl.' },
        { id: 't3', name: 'Bulk Fermentation', durationMin: 90, type: 'bulk', notes: 'Cover in an oiled bowl and let rise 1.5 hours until doubled.' },
        { id: 't4', name: 'Press into Oiled Sheet Pan', durationMin: 15, type: 'shape', notes: 'Spread 3 tbsp olive oil across a 13×18" sheet pan. Turn dough out and gently dimple toward the corners (rest 10 min if resisting, then finish stretching).' },
        { id: 't5', name: 'Final Pan Rise', durationMin: 75, type: 'proof', notes: 'Cover loosely and proof 60–75 min until visibly puffy and bubbly.' },
        { id: 't6', name: 'Preheat Oven (475°F)', durationMin: 30, type: 'preheat', notes: 'Preheat lower-middle rack to 475°F.' },
        { id: 't7', name: 'Par-Bake & Finish', durationMin: 20, type: 'bake', notes: 'Spread a thin layer of sauce and par-bake 6 min so the crust stays crisp; add cheese & toppings and bake 12–14 min until golden and bubbling.' }
      ]
    },

    // ==================== ENRICHED DOUGHS ====================
    {
      id: 'french-brioche',
      name: 'Rich French Brioche',
      category: 'enriched',
      description: 'Feathery, golden, butter-laden brioche (40% butter, 50% eggs) for loaves or burger buns.',
      ovenTempF: 375,
      bakeSurface: 'Loaf Pan or Sheet Pan',
      defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 550, totalWeight: 1100, flourWeight: 500 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Whole Eggs (Cold)', pct: 50, role: 'egg', densityKey: 'egg', waterFactor: 0.75 },
        { id: 'i2', name: 'Whole Milk', pct: 15, role: 'liquid', densityKey: 'milk', waterFactor: 0.87 },
        { id: 'i3', name: 'Unsalted Butter (Soft)', pct: 40, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i4', name: 'Granulated Sugar', pct: 12, role: 'sugar', densityKey: 'sugar' },
        { id: 'i5', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i6', name: 'Instant Yeast (OSM)', pct: 1.4, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Mix Base Dough FIRST (Hold Back ALL Butter!)', durationMin: 12, type: 'mix', notes: 'ORDER: Combine flour, sugar, salt, instant yeast, milk, and cold eggs in the mixer bowl — do NOT add butter yet! Mix on medium 8–10 min until the dough pulls cleanly away from the bowl and passes the windowpane test.' },
        { id: 't2', name: 'Add Soft Butter Gradually', durationMin: 12, type: 'mix', notes: 'ORDER: With mixer on medium-low, add cool-soft butter 1 tablespoon at a time, waiting until each piece disappears before adding the next. Mix until glossy, silky, and slapping the sides of the bowl.' },
        { id: 't3', name: 'Room Temp Bulk Kickstart', durationMin: 60, type: 'bulk', notes: 'Cover and rest 1 hour at ~74°F until slightly puffy.' },
        { id: 't4', name: 'Overnight Chill (Firms Butter for Shaping)', durationMin: 600, type: 'proof', notes: 'Deflate gently, cover tightly, and chill 8–12 hours in the fridge. Cold brioche shapes effortlessly without sticking.' },
        { id: 't5', name: 'Shape Cold & Final Proof', durationMin: 120, type: 'proof', notes: 'Divide and shape cold into loaves or buns, place in buttered pans, and proof 2 hours in a warm spot (75–78°F) until doubled and wobbly.' },
        { id: 't6', name: 'Preheat Oven (375°F) & Egg Wash', durationMin: 20, type: 'preheat', notes: 'Preheat to 375°F and gently brush tops with beaten egg + 1 tbsp milk.' },
        { id: 't7', name: 'Bake Golden (190°F Internal)', durationMin: 28, type: 'bake', notes: 'Bake 18–22 min for buns or 28–32 min for loaves until deep golden (190°F inside); tent with foil if browning fast.' }
      ]
    },
    {
      id: 'cinnamon-rolls',
      name: 'Bakery Cinnamon Rolls',
      category: 'enriched',
      description: 'Ultra-soft, pillowy sweet rolls with milk, butter, and egg enrichment.',
      ovenTempF: 350,
      bakeSurface: '9×13" Baking Pan',
      defaultScaling: { mode: 'balls', ballCount: 12, ballWeight: 85, totalWeight: 1020, flourWeight: 500 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 50, densityKey: 'bread_flour' },
        { id: 'f2', name: 'All-Purpose Flour', pct: 50, densityKey: 'ap_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Warm Whole Milk', pct: 55, role: 'liquid', densityKey: 'milk', waterFactor: 0.87 },
        { id: 'i2', name: 'Unsalted Butter (Soft)', pct: 18, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i3', name: 'Whole Eggs', pct: 15, role: 'egg', densityKey: 'egg', waterFactor: 0.75 },
        { id: 'i4', name: 'Granulated Sugar', pct: 12, role: 'sugar', densityKey: 'sugar' },
        { id: 'i5', name: 'Fine Sea Salt', pct: 1.8, role: 'salt', densityKey: 'salt' },
        { id: 'i6', name: 'Instant Yeast', pct: 1.5, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Mix Wet + Dry First, Then Knead in Butter', durationMin: 12, type: 'mix', notes: 'ORDER: 1) Whisk warm milk (105–110°F), sugar, and instant yeast; let sit 5 min. 2) Whisk in eggs. 3) Add flours and salt and knead 4 min into a soft dough. 4) Knead in soft butter 1 tbsp at a time for 5–6 min until smooth and pillowy.' },
        { id: 't2', name: 'First Rise (Bulk)', durationMin: 75, type: 'bulk', notes: 'Cover in a greased bowl and rise 60–75 min at ~75°F until doubled.' },
        { id: 't3', name: 'Roll, Fill with Cinnamon Butter & Slice', durationMin: 20, type: 'shape', notes: 'Roll into a 12×18" rectangle, spread softened butter + brown sugar + cinnamon filling edge-to-edge, roll tightly into a log, and slice into 12 rolls using unflavored dental floss.' },
        { id: 't4', name: 'Second Rise in Greased Pan', durationMin: 55, type: 'proof', notes: 'Place in a greased 9×13" pan, cover, and proof 45–55 min until puffy and touching. Bakery trick: pour ⅓ cup warm heavy cream over the rolls right before baking!' },
        { id: 't5', name: 'Preheat Oven (350°F)', durationMin: 15, type: 'preheat', notes: 'Preheat center rack to 350°F.' },
        { id: 't6', name: 'Bake & Frost Warm', durationMin: 25, type: 'bake', notes: 'Bake 23–27 min until light golden (190°F center). Spread cream cheese frosting while warm so it melts into the swirls.' }
      ]
    },
    {
      id: 'braided-challah',
      name: 'Braided Challah',
      category: 'enriched',
      description: 'Tender, subtly sweet dairy-free braided loaf with honey, oil, and rich egg sheen.',
      ovenTempF: 350,
      bakeSurface: 'Parchment Sheet Pan',
      defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 540, totalWeight: 1080, flourWeight: 590 },
      flours: [
        { id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Warm Water', pct: 35, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Whole Eggs', pct: 25, role: 'egg', densityKey: 'egg', waterFactor: 0.75 },
        { id: 'i3', name: 'Neutral Oil', pct: 10, role: 'fat', densityKey: 'oil', waterFactor: 0.0 },
        { id: 'i4', name: 'Honey or Sugar', pct: 10, role: 'sugar', densityKey: 'honey', waterFactor: 0.17 },
        { id: 'i5', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i6', name: 'Instant Yeast', pct: 1.2, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Whisk Wet First, Then Add Flour & Salt', durationMin: 10, type: 'mix', notes: 'ORDER: 1) Whisk warm water, honey/sugar, and yeast together. 2) Whisk in eggs and oil until emulsified. 3) Add bread flour and salt and knead 8–10 min until smooth, firm, and not sticky (firm dough holds crisp braids).' },
        { id: 't2', name: 'Bulk Fermentation', durationMin: 90, type: 'bulk', notes: 'Cover in an oiled bowl for 90 min, punching down gently at 45 min, until doubled.' },
        { id: 't3', name: 'Divide & Braid (4- or 6-Strand)', durationMin: 20, type: 'shape', notes: 'Divide dough into equal strands, roll into 16" tapered ropes (rest 5 min if shrinking back), pinch tops together, and braid snugly.' },
        { id: 't4', name: 'Final Proof & Double Egg Wash', durationMin: 60, type: 'proof', notes: 'Place on parchment sheet pan, brush with beaten egg now, cover loosely, and proof 50–60 min until puffy. Brush a second time right before baking and sprinkle sesame or poppy seeds.' },
        { id: 't5', name: 'Preheat Oven (350°F)', durationMin: 20, type: 'preheat', notes: 'Preheat center rack to 350°F.' },
        { id: 't6', name: 'Bake Deep Golden (190°F)', durationMin: 32, type: 'bake', notes: 'Bake 30–35 min until deep mahogany golden and 190°F in the center; cool on a rack.' }
      ]
    },

    // ==================== FLATBREADS ====================
    {
      id: 'garlic-naan',
      name: 'Garlic Butter Naan',
      category: 'flatbread',
      description: 'Blistered, chewy-soft yogurt flatbreads cooked screaming hot in cast iron.',
      ovenTempF: 500,
      bakeSurface: 'Dry Cast Iron Skillet (High Heat)',
      defaultScaling: { mode: 'balls', ballCount: 8, ballWeight: 95, totalWeight: 760, flourWeight: 400 },
      flours: [
        { id: 'f1', name: 'All-Purpose Flour', pct: 100, densityKey: 'ap_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Warm Water', pct: 55, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Plain Yogurt', pct: 25, role: 'liquid', densityKey: 'yogurt', waterFactor: 0.85 },
        { id: 'i3', name: 'Ghee or Melted Butter', pct: 5.0, role: 'fat', densityKey: 'ghee', waterFactor: 0.0 },
        { id: 'i4', name: 'Sugar', pct: 2.0, role: 'sugar', densityKey: 'sugar' },
        { id: 'i5', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i6', name: 'Instant Yeast', pct: 1.0, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Bloom Yeast, Add Yogurt & Ghee, Then Flour', durationMin: 8, type: 'mix', notes: 'ORDER: 1) Stir warm water, sugar, and instant yeast; rest 5 min. 2) Whisk in plain yogurt and melted ghee/butter. 3) Stir in flour and salt, then knead 5–6 min into a soft, slightly tacky dough.' },
        { id: 't2', name: 'Bulk Rise', durationMin: 60, type: 'bulk', notes: 'Cover in a lightly oiled bowl and rise 1 hour until doubled and puffy.' },
        { id: 't3', name: 'Divide & Rest Balls', durationMin: 15, type: 'shape', notes: 'Divide into equal balls, roll smooth, and rest covered 15 min so they roll thin without springing back.' },
        { id: 't4', name: 'Preheat Dry Cast Iron Skillet', durationMin: 10, type: 'preheat', notes: 'Heat a dry cast-iron skillet over medium-high until wisps of smoke appear.' },
        { id: 't5', name: 'Roll Thin & Blister-Cook', durationMin: 15, type: 'bake', notes: 'Roll each ball ⅛" thick, lay in the hot dry skillet 60–90s until big bubbles puff up, flip and cook 45s until charred spots form. Brush hot naan with garlic butter & cilantro.' }
      ]
    },
    {
      id: 'pocket-pita',
      name: 'Pocket Pita Bread',
      category: 'flatbread',
      description: 'Puffy, hollow-pocket Mediterranean flatbreads baked on blistering hot steel.',
      ovenTempF: 500,
      bakeSurface: 'Baking Steel / Stone (500°F)',
      defaultScaling: { mode: 'balls', ballCount: 8, ballWeight: 85, totalWeight: 680, flourWeight: 395 },
      flours: [
        { id: 'f1', name: 'All-Purpose Flour', pct: 80, densityKey: 'ap_flour' },
        { id: 'f2', name: 'Whole Wheat Flour', pct: 20, densityKey: 'whole_wheat' }
      ],
      ingredients: [
        { id: 'i1', name: 'Warm Water', pct: 65, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Olive Oil', pct: 3.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i3', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i4', name: 'Sugar', pct: 1.0, role: 'sugar', densityKey: 'sugar' },
        { id: 'i5', name: 'Instant Yeast', pct: 1.0, role: 'yeast', densityKey: 'yeast' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Mix Wet + Dry, Knead Smooth', durationMin: 8, type: 'mix', notes: 'ORDER: 1) Stir warm water, sugar, and yeast. 2) Add olive oil, then add all flours and salt. 3) Knead 6–8 min until smooth, supple, and no longer sticky.' },
        { id: 't2', name: 'Bulk Rise', durationMin: 60, type: 'bulk', notes: 'Cover in an oiled bowl and rise 1 hour until doubled.' },
        { id: 't3', name: 'Divide, Ball & Rest', durationMin: 20, type: 'shape', notes: 'Divide into equal tight balls, cover with a damp towel, and rest 20 min.' },
        { id: 't4', name: 'Preheat Baking Steel (500°F)', durationMin: 40, type: 'preheat', notes: 'Blistering bottom heat is the secret to ballooning pockets — preheat steel/stone a full 40 min.' },
        { id: 't5', name: 'Roll ¼" Evenly & Bake', durationMin: 12, type: 'bake', notes: 'Roll balls into even ¼"-thick rounds (no thin spots or tears), bake 2–3 at a time for 3 min until fully puffed like balloons, then wrap in a clean towel to stay soft.' }
      ]
    },
    {
      id: 'flour-tortillas',
      name: 'Sonoran Flour Tortillas',
      category: 'flatbread',
      description: 'Flaky, stretchy, translucent griddled tortillas with lard or butter.',
      ovenTempF: 450,
      bakeSurface: 'Hot Comal / Cast Iron Griddle',
      defaultScaling: { mode: 'balls', ballCount: 12, ballWeight: 55, totalWeight: 660, flourWeight: 370 },
      flours: [
        { id: 'f1', name: 'All-Purpose Flour', pct: 100, densityKey: 'ap_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Hot Water (115°F)', pct: 55, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Lard or Unsalted Butter', pct: 20, role: 'fat', densityKey: 'lard', waterFactor: 0.0 },
        { id: 'i3', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
        { id: 'i4', name: 'Baking Powder', pct: 1.0, role: 'yeast', densityKey: 'baking_powder' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Rub Fat into Dry FIRST, Then Add Hot Water', durationMin: 8, type: 'mix', notes: 'ORDER: 1) Whisk flour, salt, and baking powder. 2) Rub lard or cold butter into the flour with your fingertips until it feels like damp sand. 3) Pour in hot water (115°F) and knead 3–4 min until smooth and pliable.' },
        { id: 't2', name: 'Rest Dough (Relax Gluten)', durationMin: 30, type: 'autolyse', notes: 'Cover tightly and rest 30 min — do not skip this or tortillas will shrink when rolled.' },
        { id: 't3', name: 'Divide & Rest Testales', durationMin: 15, type: 'shape', notes: 'Divide into smooth balls (testales) and rest covered 15 min.' },
        { id: 't4', name: 'Roll Paper-Thin & Griddle Hot', durationMin: 20, type: 'bake', notes: 'Roll each ball almost translucent and cook on a hot dry comal/skillet 30–45s per side until puffy with golden-brown freckles. Keep stacked in a towel.' }
      ]
    },

    // ==================== PASTA & NOODLES ====================
    {
      id: 'fresh-egg-pasta',
      name: 'Fresh Egg Pasta (Sfoglia)',
      category: 'pasta',
      description: 'Silky, golden Italian egg dough for tagliatelle, ravioli, and lasagna sheets.',
      ovenTempF: 212,
      bakeSurface: 'Salted Boiling Water',
      defaultScaling: { mode: 'balls', ballCount: 4, ballWeight: 120, totalWeight: 480, flourWeight: 298 },
      flours: [
        { id: 'f1', name: 'Tipo 00 Pasta Flour', pct: 100, densityKey: 'tipo_00' }
      ],
      ingredients: [
        { id: 'i1', name: 'Whole Eggs', pct: 46, role: 'egg', densityKey: 'egg', waterFactor: 0.75 },
        { id: 'i2', name: 'Extra Egg Yolks', pct: 12, role: 'egg', densityKey: 'egg_yolk', waterFactor: 0.50 },
        { id: 'i3', name: 'Extra Virgin Olive Oil', pct: 2.0, role: 'fat', densityKey: 'olive_oil' },
        { id: 'i4', name: 'Fine Sea Salt', pct: 1.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Flour Well, Whisk Eggs & Knead Firmly', durationMin: 10, type: 'mix', notes: 'ORDER: Mound flour and salt on the counter and make a wide well. Crack whole eggs, yolks, and olive oil into the center. Scramble with a fork while slowly pulling flour from the inner wall, then knead firmly 8–10 min until smooth and springy.' },
        { id: 't2', name: 'Wrap Tightly & Hydrate Rest', durationMin: 45, type: 'autolyse', notes: 'Wrap tightly in plastic and rest 45 min at room temp so flour fully absorbs the egg moisture.' },
        { id: 't3', name: 'Laminate, Roll Thin & Cut', durationMin: 20, type: 'shape', notes: 'Pass through pasta roller settings 1→6 (folding in thirds twice on setting 1 for silky gluten), dust lightly with semolina, and cut ribbons or fill ravioli.' },
        { id: 't4', name: 'Boil Fresh Pasta', durationMin: 3, type: 'bake', notes: 'Drop into generously salted rolling boiling water for 2–3 min until tender with al dente bite.' }
      ]
    },
    {
      id: 'semolina-pasta',
      name: 'Semolina Hand Pasta',
      category: 'pasta',
      description: 'Egg-free Southern Italian semolina dough with firm al dente bite for orecchiette, cavatelli, or extrusion.',
      ovenTempF: 212,
      bakeSurface: 'Salted Boiling Water',
      defaultScaling: { mode: 'balls', ballCount: 4, ballWeight: 110, totalWeight: 440, flourWeight: 295 },
      flours: [
        { id: 'f1', name: 'Semolina Rimacinata', pct: 100, densityKey: 'semolina' }
      ],
      ingredients: [
        { id: 'i1', name: 'Warm Water', pct: 48, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Fine Sea Salt', pct: 1.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Combine Semolina + Salt, Add Warm Water', durationMin: 10, type: 'mix', notes: 'ORDER: Mix semolina and salt in a bowl, pour in warm water gradually while stirring with a fork, then knead firmly 8–10 min until smooth, warm, and velvety golden.' },
        { id: 't2', name: 'Wrap & Rest', durationMin: 30, type: 'autolyse', notes: 'Wrap tightly and rest 30 min at room temp so the semolina relaxes.' },
        { id: 't3', name: 'Shape Orecchiette / Cavatelli', durationMin: 25, type: 'shape', notes: 'Roll ½" ropes, cut ½" pillows, and drag each piece with a butter knife or thumb on a wooden board.' },
        { id: 't4', name: 'Boil Al Dente', durationMin: 4, type: 'bake', notes: 'Boil 3–5 min in heavily salted water until tender with a firm chew.' }
      ]
    },
    {
      id: 'alkaline-ramen',
      name: 'Alkaline Ramen Noodles',
      category: 'pasta',
      description: 'Snappy, springy low-hydration ramen noodles with kansui (baked baking soda) alkalinity.',
      ovenTempF: 212,
      bakeSurface: 'Boiling Water (60–90s)',
      defaultScaling: { mode: 'balls', ballCount: 4, ballWeight: 135, totalWeight: 540, flourWeight: 384 },
      flours: [
        { id: 'f1', name: 'High-Protein Bread Flour', pct: 95, densityKey: 'high_protein_flour' },
        { id: 'f2', name: 'Whole Wheat (Optional)', pct: 5, densityKey: 'whole_wheat' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water', pct: 38, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Kansui / Baked Baking Soda', pct: 1.5, role: 'mixin', densityKey: 'kansui' },
        { id: 'i3', name: 'Fine Sea Salt', pct: 1.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Dissolve Kansui & Salt in Water FIRST', durationMin: 10, type: 'mix', notes: 'ORDER: 1) Dissolve kansui (baked baking soda) and salt completely in the water. 2) Drizzle slowly over the flours while rubbing with fingers into crumbly pebbles. 3) Press firmly into a dry, shaggy block (it will feel very stiff — do NOT add extra water).' },
        { id: 't2', name: 'Rest in Sealed Zip Bag', durationMin: 45, type: 'autolyse', notes: 'Seal in a zip bag for 45 min so the low hydration equalizes evenly through the flour.' },
        { id: 't3', name: 'Press, Laminate & Cut Noodles', durationMin: 20, type: 'shape', notes: 'Step on the bagged dough to flatten, pass through a pasta roller, fold and sheet 3 times until silky and uniform, roll thin, dust with cornstarch, and cut.' },
        { id: 't4', name: 'Cold Age (Optional Overnight)', durationMin: 120, type: 'proof', notes: 'Resting noodles in the fridge 2–24h dramatically improves snap and aroma.' },
        { id: 't5', name: 'Flash Boil & Serve Immediately', durationMin: 2, type: 'bake', notes: 'Boil 60–90 seconds in plenty of water, shake dry vigorously, and drop straight into hot ramen broth.' }
      ]
    },

    // ==================== PASTRY ====================
    {
      id: 'pie-crust',
      name: 'All-Butter Pie Crust (Pâte Brisée)',
      category: 'pastry',
      description: 'Shatteringly flaky, tender all-butter crust built on the classic 3-2-1-inspired ratio.',
      ovenTempF: 400,
      bakeSurface: '9" Pie Plate',
      defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 260, totalWeight: 520, flourWeight: 250 },
      flours: [
        { id: 'f1', name: 'All-Purpose Flour', pct: 100, densityKey: 'ap_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Very Cold Unsalted Butter', pct: 75, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i2', name: 'Ice Water', pct: 28, role: 'water', densityKey: 'water' },
        { id: 'i3', name: 'Granulated Sugar', pct: 3.0, role: 'sugar', densityKey: 'sugar' },
        { id: 'i4', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Cut Cold Butter into Dry, Then Drizzle Ice Water', durationMin: 10, type: 'mix', notes: 'ORDER: 1) Whisk flour, sugar, and salt. 2) Toss in ½" cubes of fridge-cold butter and smash flat between fingers into walnut-sized flakes. 3) Sprinkle ice water 1 tbsp at a time, tossing with a fork ONLY until dough holds together when squeezed (visible butter streaks = flaky layers!).' },
        { id: 't2', name: 'Shape Discs & Chill Firm', durationMin: 120, type: 'proof', notes: 'Press into 1 or 2 flat discs without overworking, wrap tightly, and chill at least 2 hours (or overnight).' },
        { id: 't3', name: 'Roll, Fit, Crimp & Re-Chill', durationMin: 15, type: 'shape', notes: 'Roll ⅛" thick on a lightly floured surface, fit gently into pie plate without stretching, crimp edges, and chill 20 min in the freezer/fridge before baking.' },
        { id: 't4', name: 'Preheat Oven (400°F)', durationMin: 20, type: 'preheat', notes: 'Preheat with a heavy baking sheet on the lower rack to crisp the bottom crust.' },
        { id: 't5', name: 'Blind Bake or Filled Bake', durationMin: 40, type: 'bake', notes: 'For blind baking: line with parchment + pie weights and bake 20 min, then remove weights 10 min. For filled pies: bake 45–55 min until deep golden and bubbling.' }
      ]
    },
    {
      id: 'puff-pastry',
      name: 'Classic Puff Pastry (Pâte Feuilletée)',
      category: 'pastry',
      description: 'Hundreds of crisp laminated butter layers — includes both détrempe and lock-in beurrage butter.',
      ovenTempF: 400,
      bakeSurface: 'Parchment Sheet Pan',
      defaultScaling: { mode: 'totalWeight', ballCount: 1, ballWeight: 916, totalWeight: 916, flourWeight: 400 },
      flours: [
        { id: 'f1', name: 'All-Purpose Flour', pct: 60, densityKey: 'ap_flour' },
        { id: 'f2', name: 'Bread Flour', pct: 40, densityKey: 'bread_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Cold Water', pct: 52, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Butter (Détrempe Mix-in)', pct: 10, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i3', name: 'Butter (Lock-in Beurrage)', pct: 65, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i4', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Mix Détrempe Base (Hold Back Lock-in Butter!) & Chill', durationMin: 45, type: 'mix', notes: 'ORDER: Mix flours, salt, the 10% détrempe butter, and cold water just into a smooth square (keep the 65% lock-in butter separate!). Pound the lock-in butter between parchment into a flat 6×6" square. Chill both 30 min.' },
        { id: 't2', name: 'Lock-in Butter + Turns 1 & 2', durationMin: 20, type: 'shape', notes: 'Roll détrempe around the cold-but-pliable butter block and seal completely. Roll into a long rectangle, fold into thirds like a letter (Turn 1), rotate 90°, roll and fold again (Turn 2).' },
        { id: 't3', name: 'Chill Between Turns', durationMin: 45, type: 'proof', notes: 'Wrap and chill 45 min so butter stays firm (55–60°F) and never melts into the dough.' },
        { id: 't4', name: 'Turns 3 & 4 + Chill', durationMin: 60, type: 'shape', notes: 'Complete 2 more letter folds (Turns 3 & 4), then wrap and chill 45 min.' },
        { id: 't5', name: 'Turns 5 & 6 + Final Chill', durationMin: 60, type: 'proof', notes: 'Complete final 2 folds (729 buttery layers!) and chill at least 1 hour before cutting and shaping.' },
        { id: 't6', name: 'Preheat Oven (400°F)', durationMin: 20, type: 'preheat', notes: 'Always bake puff pastry straight from fridge-cold for explosive steam lift.' },
        { id: 't7', name: 'Bake Deep Golden & Crisp', durationMin: 22, type: 'bake', notes: 'Bake 20–25 min until tall, deeply caramelized, and crisp all the way through.' }
      ]
    },
    {
      id: 'pate-a-choux',
      name: 'Pâte à Choux (Éclairs & Cream Puffs)',
      category: 'pastry',
      description: 'Cooked stovetop panade pastry that puffs hollow with crisp shells for profiteroles and éclairs.',
      ovenTempF: 400,
      bakeSurface: 'Parchment / Perforated Mat',
      defaultScaling: { mode: 'totalWeight', ballCount: 16, ballWeight: 42, totalWeight: 672, flourWeight: 133 },
      flours: [
        { id: 'f1', name: 'Bread / AP Flour', pct: 100, densityKey: 'ap_flour' }
      ],
      ingredients: [
        { id: 'i1', name: 'Water', pct: 100, role: 'water', densityKey: 'water' },
        { id: 'i2', name: 'Whole Milk', pct: 60, role: 'liquid', densityKey: 'milk', waterFactor: 0.87 },
        { id: 'i3', name: 'Unsalted Butter', pct: 80, role: 'fat', densityKey: 'butter', waterFactor: 0.16 },
        { id: 'i4', name: 'Whole Eggs (Beaten)', pct: 160, role: 'egg', densityKey: 'egg', waterFactor: 0.75 },
        { id: 'i5', name: 'Granulated Sugar', pct: 4.0, role: 'sugar', densityKey: 'sugar' },
        { id: 'i6', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' }
      ],
      preferment: { type: 'none', pct: 0, hydration: 100 },
      timeline: [
        { id: 't1', name: 'Boil Liquid + Butter, Then Cook Flour (Panade)', durationMin: 8, type: 'mix', notes: 'ORDER: 1) Bring water, milk, butter, salt, and sugar to a full rolling boil in a saucepan (butter must be completely melted). 2) Take off heat, dump ALL flour in at once, and stir vigorously with a wooden spoon. 3) Return to medium heat and cook 2 min, stirring constantly, until a thin film coats the pan bottom.' },
        { id: 't2', name: 'Cool 3 Min, Then Beat in Eggs Gradually', durationMin: 8, type: 'mix', notes: 'ORDER: Transfer panade to a mixer bowl and beat 2–3 min until warm (not piping hot so eggs do not scramble). Add beaten eggs a little at a time, mixing fully after each addition, until glossy batter falls off the spatula in a smooth "V" ribbon.' },
        { id: 't3', name: 'Pipe & Preheat Oven (400°F)', durationMin: 20, type: 'preheat', notes: 'Pipe mounds or éclairs onto parchment; dab any pointy tops flat with a wet fingertip.' },
        { id: 't4', name: 'Bake Puff (400°F — Keep Door Closed!)', durationMin: 18, type: 'bake', notes: 'Bake 18 min at 400°F without opening the oven door (opening early collapses the shells).' },
        { id: 't5', name: 'Dry Out Shells (350°F)', durationMin: 15, type: 'bake', notes: 'Drop oven to 350°F and bake 12–15 min more until deep golden, crisp, and hollow. Poke a tiny steam vent in the bottom of each shell while hot.' }
      ]
    }
  ];

  return {
    CATEGORIES,
    PRESETS
  };
}));
