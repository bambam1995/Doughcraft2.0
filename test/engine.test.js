const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../public/engine.js');
const { CATEGORIES, PRESETS } = require('../public/presets.js');

test('All 19 presets have valid structure, 100% flour sums, and timelines', () => {
  assert.equal(CATEGORIES.length, 6);
  assert.equal(PRESETS.length, 19);

  for (const preset of PRESETS) {
    assert.ok(preset.id && preset.name && preset.category);
    const flourSum = preset.flours.reduce((s, f) => s + f.pct, 0);
    assert.equal(flourSum, 100, `Preset ${preset.id} flour sum should be 100, got ${flourSum}`);
    assert.ok(Array.isArray(preset.timeline) && preset.timeline.length >= 3, `Preset ${preset.id} needs timeline steps`);

    const calc = Engine.calculateFormula(preset, preset.defaultScaling);
    assert.ok(calc.scaling.totalFlourGrams > 0);
    assert.ok(calc.scaling.totalDoughGrams > calc.scaling.totalFlourGrams);
  }
});

test('Dynamic scaling modes (balls, totalWeight, flourWeight) compute exact weights', () => {
  const simplePizza = {
    flours: [{ id: 'f1', name: 'Tipo 00', pct: 100, densityKey: 'tipo_00' }],
    ingredients: [
      { id: 'i1', name: 'Water', pct: 65, role: 'water', densityKey: 'water' },
      { id: 'i2', name: 'Salt', pct: 2.5, role: 'salt', densityKey: 'salt' },
      { id: 'i3', name: 'Yeast', pct: 0.5, role: 'yeast', densityKey: 'yeast' }
    ],
    preferment: { type: 'none', pct: 0, hydration: 100 }
  };
  // Total pct = 168%

  // Mode 1: Balls x Weight -> 4 x 252g = 1008g total -> 600g flour
  const byBalls = Engine.calculateFormula(simplePizza, { mode: 'balls', ballCount: 4, ballWeight: 252 });
  assert.equal(Math.round(byBalls.scaling.totalDoughGrams), 1008);
  assert.equal(Math.round(byBalls.scaling.totalFlourGrams), 600);
  assert.equal(Math.round(byBalls.totalIngredients[0].grams), 390); // 65% of 600g
  assert.equal(Engine.roundTo(byBalls.totalIngredients[1].grams, 1), 15); // 2.5% of 600g

  // Mode 2: Total Dough Weight -> 840g -> 500g flour
  const byTotal = Engine.calculateFormula(simplePizza, { mode: 'totalWeight', totalWeight: 840 });
  assert.equal(Math.round(byTotal.scaling.totalFlourGrams), 500);

  // Mode 3: Fixed Flour Weight -> 1000g flour -> 1680g total
  const byFlour = Engine.calculateFormula(simplePizza, { mode: 'flourWeight', flourWeight: 1000 });
  assert.equal(Math.round(byFlour.scaling.totalDoughGrams), 1680);
});

test('Preferment decomposition (Levain & Biga) preserves exact total flour and total hydration', () => {
  const sourdough = PRESETS.find((p) => p.id === 'country-sourdough');
  // 1000g flour, 75% water (750g), 2% salt (20g), 20% levain @ 100% hyd (200g = 100g flour + 100g water)
  const calc = Engine.calculateFormula(sourdough, { mode: 'flourWeight', flourWeight: 1000 });

  assert.ok(calc.prefermentBuild);
  assert.equal(Math.round(calc.prefermentBuild.totalGrams), 200);
  assert.equal(Math.round(calc.prefermentBuild.flourGrams), 100);
  assert.equal(Math.round(calc.prefermentBuild.waterGrams), 100);

  const finalFlourSum = calc.finalFlours.reduce((s, f) => s + f.grams, 0);
  const finalWaterSum = calc.finalIngredients.filter((i) => i.role === 'water').reduce((s, i) => s + i.grams, 0);

  assert.equal(Math.round(finalFlourSum + calc.prefermentBuild.flourGrams), 1000);
  assert.equal(Math.round(finalWaterSum + calc.prefermentBuild.waterGrams), 750);
  assert.equal(calc.metrics.waterHydrationPct, 75);
});

test('Enriched dough (Brioche) computes effective hydration from eggs, milk, and butter', () => {
  const brioche = PRESETS.find((p) => p.id === 'french-brioche');
  const calc = Engine.calculateFormula(brioche, { mode: 'flourWeight', flourWeight: 500 });
  // 50*0.75 + 15*0.87 + 40*0.16 = 37.5 + 13.05 + 6.4 = 56.95 -> 57.0%
  assert.equal(calc.metrics.waterHydrationPct, 0);
  assert.equal(calc.metrics.effectiveHydrationPct, 57);
  assert.equal(calc.metrics.fatPct, 40);
  assert.equal(calc.metrics.sugarPct, 12);
});

test('Unit conversions format g, oz/lb, and cups/tbsp/tsp cleanly', () => {
  assert.equal(Engine.formatWeight(500, 'g', 'bread_flour'), '500 g');
  assert.equal(Engine.formatWeight(10.5, 'g', 'salt'), '10.5 g');
  assert.equal(Engine.formatWeight(453.592, 'oz', 'bread_flour'), '1 lb');
  assert.equal(Engine.formatWeight(240, 'cups', 'bread_flour'), '2 cups');
  assert.equal(Engine.formatWeight(6, 'cups', 'salt'), '1 tsp');
  assert.ok(Engine.formatWeight(100, 'cups', 'egg').includes('2 large'));
});

test('Schedule calculator handles both forward (start) and backward (ready) modes', () => {
  const steps = [
    { id: '1', name: 'Mix', durationMin: 30 },
    { id: '2', name: 'Bulk', durationMin: 90 },
    { id: '3', name: 'Bake', durationMin: 30 }
  ];
  const fwd = Engine.calculateSchedule(steps, 'start', '08:00', 72);
  assert.equal(fwd.totalMinutes, 150);
  assert.equal(fwd.startTimeLabel, '8:00 AM');
  assert.equal(fwd.endTimeLabel, '10:30 AM');

  const bwd = Engine.calculateSchedule(steps, 'ready', '18:30', 78);
  assert.equal(bwd.startTimeLabel, '4:00 PM');
  assert.equal(bwd.endTimeLabel, '6:30 PM');
  assert.ok(bwd.tempFactor < 1.0);
});

test('Pricing calculator computes ingredient costs, labor, and 3 ascending price tiers', () => {
  const rolls = PRESETS.find((p) => p.id === 'cinnamon-rolls');
  const calc = Engine.calculateFormula(rolls, rolls.defaultScaling); // 12 rolls
  const pricing = Engine.calculatePricing(calc, { handsOnMinutes: 30, hourlyRate: 20, packagingCost: 1.5 });

  assert.equal(pricing.unitCount, 12);
  assert.ok(pricing.ingredientCost > 1.5);
  assert.equal(pricing.laborCost, 10);
  assert.ok(pricing.tiers.friends.batch > pricing.hardCost);
  assert.ok(pricing.tiers.standard.batch >= pricing.tiers.friends.batch);
  assert.ok(pricing.tiers.artisan.batch >= pricing.tiers.standard.batch);
});
