const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../public/engine.js');
const Importer = require('../recipeImporter.js');

test('parseIngredientLine prefers parenthetical gram weights over cup estimates', () => {
  const flour = Importer.parseIngredientLine('3 1/2 cups (420g) bread flour');
  assert.equal(flour.grams, 420);
  assert.equal(flour.classification.kind, 'flour');
  assert.equal(flour.classification.densityKey, 'bread_flour');

  const starter = Importer.parseIngredientLine('1/2 cup (113g) active sourdough starter');
  assert.equal(starter.grams, 113);
  assert.equal(starter.classification.kind, 'preferment');
  assert.equal(starter.classification.prefType, 'levain');
});

test('parseRecipeText converts Jalapeno Cheddar Sourdough accurately and round-trips through DoughEngine', () => {
  const sample = `
Jalapeno Cheddar Sourdough Loaf

Ingredients:
500g bread flour
350g warm water
100g active sourdough starter
10g fine sea salt
100g sharp cheddar cheese, cubed
60g diced jalapenos

Instructions:
1. Mix flour, warm water, and active starter. Rest 30 minutes for autolyse.
2. Add salt and perform 4 stretch and folds over 2 hours, laminating in cheddar and jalapenos.
3. Cold proof in the refrigerator overnight (12 hours).
4. Preheat Dutch oven to 450°F for 45 minutes, then bake 20 minutes covered and 20 minutes uncovered.
  `;

  const res = Importer.parseRecipeText(sample);
  assert.equal(res.formula.name, 'Jalapeno Cheddar Sourdough Loaf');
  assert.equal(res.formula.ovenTempF, 450);
  assert.equal(res.formula.bakeSurface, 'Preheated Dutch Oven');
  assert.equal(res.formula.preferment.type, 'levain');
  assert.equal(res.formula.timeline.length, 4);

  // Round-trip through DoughEngine at original total dough weight (1120g)
  // Should yield back ~500g bread flour, ~350g water, ~100g active starter, ~10g salt, ~100g cheddar, ~60g jalapenos!
  const calc = Engine.calculateFormula(res.formula, res.formula.defaultScaling);
  assert.equal(Math.round(calc.finalFlours[0].grams), 500);
  assert.equal(Math.round(calc.prefermentBuild.totalGrams), 100);
  const waterRow = calc.finalIngredients.find((i) => i.role === 'water');
  const saltRow = calc.finalIngredients.find((i) => i.role === 'salt');
  assert.equal(Math.round(waterRow.grams), 350);
  assert.equal(Math.round(saltRow.grams), 10);
});

test('extractJsonLdRecipe finds schema.org Recipe inside @graph', () => {
  const html = `<html><head><script type="application/ld+json">
  {"@context":"https://schema.org","@graph":[{"@type":"WebPage"},{"@type":"Recipe","name":"Test Bread","recipeIngredient":["500g bread flour","350g water","10g salt"]}]}
  </script></head></html>`;
  const rec = Importer.extractJsonLdRecipe(html);
  assert.ok(rec);
  assert.equal(rec.name, 'Test Bread');
  assert.equal(rec.recipeIngredient.length, 3);
});

test('parseRecipeText imports full Homemade Hawaiian Rolls PDF with split eggs and 12-roll yield', () => {
  const pdfText = `
🛒 Ingredients
¾ cup warm whole milk
(about 110°F)
2¼ tsp active dry yeast (1
packet)
¼ cup honey or pure
maple syrup
2 eggs (1 for dough, 1 for
brushing)
¼ cup melted butter (or
coconut oil)
½ cup unsweetened
pineapple juice
1 tsp salt
4–4½ cups all-purpose
flour
🍳 Instructions
Pan Size: 9×13-inch baking dish Serve warm with salted butter
🍍 TROPICAL BAKERY FAVORITE 🌺
Homemade Hawaiian Rolls
Yield: 12 rolls • Prep: ~25 mins • Rise: ~2 hrs • Bake: 20–25 mins at 350°F
Activate the yeast — Combine warm milk, yeast,
and honey. Let sit 10 minutes until foamy.
1
Add wet ingredients — Mix in pineapple juice,
melted butter, 1 egg, and salt.
2
Add flour — Stir in 3½ cups of flour, adding more
as needed (up to 4½ cups) until a soft dough
forms. Knead 8–10 minutes until smooth.
3
Bake — Preheat oven to 350°F. Whisk remaining
egg with 1 tbsp water, brush tops, and bake 20–
25 minutes until golden.
4
  `;

  const res = Importer.parseRecipeText(pdfText, 'Homemade Hawaiian Rolls');
  assert.equal(res.formula.defaultScaling.ballCount, 12);
  assert.equal(res.formula.ovenTempF, 350);

  const eggRows = res.formula.ingredients.filter((i) => i.densityKey === 'egg');
  assert.equal(eggRows.length, 2, 'Should split into dough egg + brushing egg');
  assert.ok(eggRows.some((e) => e.name.toLowerCase().includes('dough')));
  assert.ok(eggRows.some((e) => e.name.toLowerCase().includes('brushing')));

  // Verify scaling from 12 rolls -> 24 rolls doubles eggs from 1+1 to 2+2!
  const doubled = Engine.calculateFormula(res.formula, {
    ...res.formula.defaultScaling,
    ballCount: 24
  });
  const doubledDoughEgg = doubled.finalIngredients.find((i) => i.name.toLowerCase().includes('dough'));
  const doubledBrushEgg = doubled.finalIngredients.find((i) => i.name.toLowerCase().includes('brushing'));
  assert.equal(Engine.roundTo(doubledDoughEgg.grams / 50, 1), 2);
  assert.equal(Engine.roundTo(doubledBrushEgg.grams / 50, 1), 2);
});
