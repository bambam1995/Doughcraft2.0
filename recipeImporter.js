/**
 * DoughCraft — Recipe URL & Text to Baker's Percentage Converter
 * Parses JSON-LD schema.org/Recipe or plain text recipes into DoughCraft formulas.
 */
'use strict';

const Engine = require('./public/engine.js');

const UNICODE_FRACTIONS = {
  '½': ' 1/2', '⅓': ' 1/3', '⅔': ' 2/3', '¼': ' 1/4', '¾': ' 3/4',
  '⅕': ' 1/5', '⅖': ' 2/5', '⅗': ' 3/5', '⅘': ' 4/5',
  '⅙': ' 1/6', '⅚': ' 5/6', '⅛': ' 1/8', '⅜': ' 3/8', '⅝': ' 5/8', '⅞': ' 7/8'
};

function normalizeFractions(str) {
  let out = String(str || '');
  for (const [k, v] of Object.entries(UNICODE_FRACTIONS)) {
    out = out.split(k).join(v);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function parseNumberToken(str) {
  const s = normalizeFractions(str).trim();
  if (!s) return null;

  // Handle ranges like "2 to 3" or "2-3" -> average
  const rangeMatch = s.match(/^([\d.\s\/]+)\s*(?:-|–|—|to)\s*([\d.\s\/]+)$/i);
  if (rangeMatch) {
    const a = parseSingleNum(rangeMatch[1]);
    const b = parseSingleNum(rangeMatch[2]);
    if (a !== null && b !== null) return (a + b) / 2;
  }
  return parseSingleNum(s);
}

function parseSingleNum(str) {
  const parts = str.trim().split(/\s+/);
  let total = 0;
  let found = false;
  for (const p of parts) {
    if (/^\d+\/\d+$/.test(p)) {
      const [n, d] = p.split('/').map(Number);
      if (d) { total += n / d; found = true; }
    } else if (/^\d+(\.\d+)?$/.test(p)) {
      total += Number(p);
      found = true;
    }
  }
  return found ? total : null;
}

/**
 * Classify an ingredient name into { kind: 'flour'|'preferment'|'ingredient', role, densityKey, prefType }
 */
function classifyIngredient(rawName) {
  const n = rawName.toLowerCase();

  // Preferments / Starters
  if (/(sourdough starter|active starter|fed starter|ripe starter|levain|mother starter)/i.test(n)) {
    return { kind: 'preferment', prefType: 'levain', prefHydration: 100, densityKey: 'water', cleanName: 'Active Sourdough Starter' };
  }
  if (/\bpoolish\b/i.test(n)) {
    return { kind: 'preferment', prefType: 'poolish', prefHydration: 100, densityKey: 'water', cleanName: 'Poolish' };
  }
  if (/\bbiga\b/i.test(n)) {
    return { kind: 'preferment', prefType: 'biga', prefHydration: 55, densityKey: 'bread_flour', cleanName: 'Biga' };
  }

  // Flours (ignore "for dusting" / "for work surface" later)
  if (/\bflour\b|\bsemolina\b|\btipo\s*00\b|\b00\s+flour\b/i.test(n) && !/almond flour|coconut flour|cornstarch/i.test(n)) {
    let densityKey = 'ap_flour';
    if (/whole\s*wheat|wholemeal|graham/i.test(n)) densityKey = 'whole_wheat';
    else if (/\brye\b/i.test(n)) densityKey = 'rye_flour';
    else if (/semolina|durum/i.test(n)) densityKey = 'semolina';
    else if (/00|pizzeria/i.test(n)) densityKey = 'tipo_00';
    else if (/high[- ]protein|high[- ]gluten/i.test(n)) densityKey = 'high_protein_flour';
    else if (/bread|strong/i.test(n)) densityKey = 'bread_flour';
    return { kind: 'flour', densityKey, cleanName: cleanIngredientLabel(rawName) };
  }

  // Water
  if (/\bwater\b/i.test(n) && !/rose\s*water|orange\s*blossom/i.test(n)) {
    return { kind: 'ingredient', role: 'water', densityKey: 'water', cleanName: cleanIngredientLabel(rawName) };
  }

  // Liquids & Dairy
  if (/buttermilk/i.test(n)) return { kind: 'ingredient', role: 'liquid', densityKey: 'buttermilk', cleanName: cleanIngredientLabel(rawName) };
  if (/yogurt|yoghurt/i.test(n)) return { kind: 'ingredient', role: 'liquid', densityKey: 'yogurt', cleanName: cleanIngredientLabel(rawName) };
  if (/heavy cream|whipping cream|double cream/i.test(n)) return { kind: 'ingredient', role: 'liquid', densityKey: 'heavy_cream', cleanName: cleanIngredientLabel(rawName) };
  if (/\bmilk\b/i.test(n) && !/milk powder|dry milk/i.test(n)) return { kind: 'ingredient', role: 'liquid', densityKey: 'milk', cleanName: cleanIngredientLabel(rawName) };
  if (/\bjuice\b|\bcider\b|\bbeer\b|\bcoffee\b|\btea\b/i.test(n)) return { kind: 'ingredient', role: 'liquid', densityKey: 'milk', cleanName: cleanIngredientLabel(rawName) };

  // Eggs
  if (/egg\s*yolk/i.test(n)) return { kind: 'ingredient', role: 'egg', densityKey: 'egg_yolk', cleanName: cleanIngredientLabel(rawName) };
  if (/\begg/i.test(n)) return { kind: 'ingredient', role: 'egg', densityKey: 'egg', cleanName: cleanIngredientLabel(rawName) };

  // Salt
  if (/\bsalt\b/i.test(n) && !/unsalted/i.test(n)) {
    return { kind: 'ingredient', role: 'salt', densityKey: 'salt', cleanName: cleanIngredientLabel(rawName) };
  }

  // Yeast / Leavening
  if (/\byeast\b/i.test(n)) return { kind: 'ingredient', role: 'yeast', densityKey: 'yeast', cleanName: cleanIngredientLabel(rawName) };
  if (/baking powder|baking soda/i.test(n)) return { kind: 'ingredient', role: 'yeast', densityKey: 'baking_powder', cleanName: cleanIngredientLabel(rawName) };

  // Fats
  if (/olive oil/i.test(n)) return { kind: 'ingredient', role: 'fat', densityKey: 'olive_oil', cleanName: cleanIngredientLabel(rawName) };
  if (/\bbutter\b/i.test(n) && !/buttermilk|peanut butter/i.test(n)) return { kind: 'ingredient', role: 'fat', densityKey: 'butter', cleanName: cleanIngredientLabel(rawName) };
  if (/\blard\b|shortening/i.test(n)) return { kind: 'ingredient', role: 'fat', densityKey: 'lard', cleanName: cleanIngredientLabel(rawName) };
  if (/\bghee\b/i.test(n)) return { kind: 'ingredient', role: 'fat', densityKey: 'ghee', cleanName: cleanIngredientLabel(rawName) };
  if (/\boil\b/i.test(n)) return { kind: 'ingredient', role: 'fat', densityKey: 'oil', cleanName: cleanIngredientLabel(rawName) };

  // Sugars & Sweeteners
  if (/brown sugar/i.test(n)) return { kind: 'ingredient', role: 'sugar', densityKey: 'brown_sugar', cleanName: cleanIngredientLabel(rawName) };
  if (/honey|maple syrup|molasses|agave/i.test(n)) return { kind: 'ingredient', role: 'sugar', densityKey: 'honey', cleanName: cleanIngredientLabel(rawName) };
  if (/malt/i.test(n)) return { kind: 'ingredient', role: 'sugar', densityKey: 'malt', cleanName: cleanIngredientLabel(rawName) };
  if (/\bsugar\b/i.test(n)) return { kind: 'ingredient', role: 'sugar', densityKey: 'sugar', cleanName: cleanIngredientLabel(rawName) };

  // Default: Mix-in (cheese, jalapeños, garlic, herbs, nuts, etc.)
  return { kind: 'ingredient', role: 'mixin', densityKey: 'mixin', cleanName: cleanIngredientLabel(rawName) };
}

function cleanIngredientLabel(raw) {
  let s = raw
    .replace(/\([^)]*\)/g, '')
    .replace(/,\s*(divided|optional|to taste|for dusting|at room temp.*|softened|melted|plus more.*|diced|cubed|chopped|minced|finely chopped|warm|lukewarm|cold)$/i, '')
    .replace(/^of\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return raw.trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Parse a single ingredient line into { grams, classification, raw }.
 * Prefers exact gram/oz weight if present (e.g. "3 1/2 cups (420g) bread flour").
 */
function parseIngredientLine(line) {
  const cleaned = normalizeFractions(line)
    .replace(/^[-•*▪◦\d.)\]]+\s+(?=\d|[a-zA-Z])/, (m) => /^\d+[.)]\s/.test(m) ? '' : m)
    .replace(/^[-•*▪◦]\s*/, '')
    .trim();

  if (!cleaned || cleaned.length < 3) return null;
  if (/^(ingredients|for the|instructions|directions|method|steps|notes|equipment)\b/i.test(cleaned)) return null;
  // Only skip pure dusting/greasing notes when they don't have a real leading quantity (never skip "2 eggs (1 for dough, 1 for brushing)"!)
  if (/\bfor dusting\b|\bfor greasing\b|\bto taste\b|\bnonstick spray\b/i.test(cleaned) && !/^\d/.test(cleaned)) return null;

  // 1. Check for explicit metric or oz weight anywhere in the line (especially in parentheses like "(420g)" or "(15 oz)")
  let grams = null;
  const parenGram = cleaned.match(/\(\s*(?:about\s+)?([\d.,]+(?:\s*[-–]\s*[\d.,]+)?)\s*(grams?|g|kg|ml|milliliters?)\s*\)/i);
  if (parenGram) {
    const num = parseNumberToken(parenGram[1].replace(/,/g, ''));
    const u = parenGram[2].toLowerCase();
    if (num !== null) {
      grams = u === 'kg' ? num * 1000 : num;
    }
  }

  const parenOz = !grams && cleaned.match(/\(\s*(?:about\s+)?([\d.,\/\s]+)\s*(ounces?|oz|pounds?|lbs?|lb)\s*\)/i);
  if (parenOz) {
    const num = parseNumberToken(parenOz[1].replace(/,/g, ''));
    const u = parenOz[2].toLowerCase();
    if (num !== null) {
      grams = u.startsWith('lb') || u.startsWith('pound') ? num * 453.592 : num * 28.3495;
    }
  }

  // 2. Parse leading quantity + unit + ingredient name (supports -, –, —, and "to" ranges)
  const leadRegex = /^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|—|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?)\s*(kg|kilograms?|g|grams?|oz|ounces?|lbs?|pounds?|ml|milliliters?|l|liters?|cups?|c\.|tbsp\.?|tablespoons?|T\.|tsp\.?|teaspoons?|t\.|sticks?|packets?|envelopes?|pinch(?:es)?|large|medium|small)?\b\s*(.*)$/i;
  const m = cleaned.match(leadRegex);
  if (!m) return null;

  const qty = parseNumberToken(m[1]);
  const rawUnit = (m[2] || '').toLowerCase().replace(/\.$/, '');
  const restName = (m[3] || '').trim();
  if (qty === null || !restName) return null;

  const cls = classifyIngredient(restName);

  // Convert leading qty + unit to grams if no explicit parenthetical gram weight was found
  if (grams === null) {
    const gPerCup = Engine.DENSITY_G_PER_CUP[cls.densityKey] || 150;
    if (rawUnit === 'g' || rawUnit === 'gram' || rawUnit === 'grams') {
      grams = qty;
    } else if (rawUnit === 'kg' || rawUnit === 'kilogram' || rawUnit === 'kilograms') {
      grams = qty * 1000;
    } else if (rawUnit === 'ml' || rawUnit === 'milliliter' || rawUnit === 'milliliters') {
      grams = qty * (gPerCup / 236.6);
    } else if (rawUnit === 'l' || rawUnit === 'liter' || rawUnit === 'liters') {
      grams = qty * 1000 * (gPerCup / 236.6);
    } else if (rawUnit === 'oz' || rawUnit === 'ounce' || rawUnit === 'ounces') {
      grams = qty * 28.3495;
    } else if (rawUnit === 'lb' || rawUnit === 'lbs' || rawUnit === 'pound' || rawUnit === 'pounds') {
      grams = qty * 453.592;
    } else if (rawUnit === 'cup' || rawUnit === 'cups' || rawUnit === 'c') {
      grams = qty * gPerCup;
    } else if (rawUnit === 'tbsp' || rawUnit === 'tablespoon' || rawUnit === 'tablespoons') {
      grams = qty * (gPerCup / 16);
    } else if (rawUnit === 'tsp' || rawUnit === 'teaspoon' || rawUnit === 'teaspoons') {
      grams = qty * (gPerCup / 48);
    } else if (rawUnit === 'stick' || rawUnit === 'sticks') {
      grams = qty * 113.4;
    } else if (rawUnit === 'packet' || rawUnit === 'packets' || rawUnit === 'envelope' || rawUnit === 'envelopes') {
      grams = qty * 7;
    } else if (rawUnit === 'pinch' || rawUnit === 'pinches') {
      grams = qty * 0.5;
    } else if (cls.densityKey === 'egg') {
      grams = qty * 50;
    } else if (cls.densityKey === 'egg_yolk') {
      grams = qty * 18;
    } else {
      // Count-based mix-in (e.g. "2 jalapeños", "3 cloves garlic")
      if (/jalape|pepper|chili/i.test(restName)) grams = qty * 25;
      else if (/clove|garlic/i.test(restName)) grams = qty * 5;
      else grams = qty * 30;
    }
  }

  return {
    grams: Engine.roundTo(grams, 1),
    classification: cls,
    raw: cleaned
  };
}

function extractDurationMinutes(text) {
  const s = String(text || '').toLowerCase();
  if (/overnight/i.test(s)) return 720;

  const hrMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/i)
    || s.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/i);
  if (hrMatch) {
    const val = hrMatch[2] ? (Number(hrMatch[1]) + Number(hrMatch[2])) / 2 : Number(hrMatch[1]);
    return Math.round(val * 60);
  }

  const minMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)/i)
    || s.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)/i);
  if (minMatch) {
    const val = minMatch[2] ? (Number(minMatch[1]) + Number(minMatch[2])) / 2 : Number(minMatch[1]);
    return Math.max(1, Math.round(val));
  }

  return 15;
}

function inferStepName(text, idx) {
  const s = String(text || '').toLowerCase();
  if (/preheat/i.test(s)) return 'Preheat Oven';
  if (/autolyse/i.test(s)) return 'Autolyse';
  if (/poolish|biga|levain|preferment/i.test(s)) return 'Build Preferment';
  if (/stretch and fold|coil fold|fold the dough/i.test(s)) return 'Stretch & Folds / Bulk';
  if (/bulk|first rise|double in size|rise until/i.test(s)) return 'Bulk Fermentation';
  if (/fridge|refrigerat|cold proof|cold retard|overnight/i.test(s)) return 'Cold Proof (Fridge)';
  if (/divide|shape|preshape|ball|roll out|braid/i.test(s)) return 'Divide & Shape';
  if (/second rise|final proof|proof/i.test(s)) return 'Final Proof';
  if (/score|slash|bake|cook|griddle|boil/i.test(s)) return 'Bake / Cook';
  if (/cool/i.test(s)) return 'Cool';
  if (idx === 0) return 'Mix Dough';
  return `Step ${idx + 1}`;
}

function extractOvenTempF(allText) {
  const fMatch = allText.match(/\b([2-9]\d{2})\s*°?\s*f\b/i);
  if (fMatch) return Number(fMatch[1]);
  const cMatch = allText.match(/\b([1-4]\d{2})\s*°?\s*c\b/i);
  if (cMatch) return Engine.cToF(Number(cMatch[1]));
  return 450;
}

function extractBakeSurface(allText) {
  const s = allText.toLowerCase();
  if (/dutch oven/i.test(s)) return 'Preheated Dutch Oven';
  if (/baking steel/i.test(s)) return 'Baking Steel';
  if (/pizza stone|baking stone/i.test(s)) return 'Baking Stone';
  if (/loaf pan/i.test(s)) return 'Loaf Pan';
  if (/cast iron/i.test(s)) return 'Cast Iron Skillet';
  if (/sheet pan|baking sheet/i.test(s)) return 'Parchment Sheet Pan';
  return 'Home Oven';
}

function detectCategory(title, allText) {
  const hay = `${title} ${allText}`.toLowerCase();
  if (/pizza|focaccia|calzone/i.test(hay)) return 'pizza';
  if (/brioche|cinnamon roll|challah|babka|donut|doughnut|sweet roll|milk bread|shokupan/i.test(hay)) return 'enriched';
  if (/naan|pita|tortilla|flatbread|roti|lavash/i.test(hay)) return 'flatbread';
  if (/pasta|noodle|ramen|udon|ravioli|gnocchi/i.test(hay)) return 'pasta';
  if (/pie crust|puff pastry|choux|croissant|tart|biscuit|scone/i.test(hay)) return 'pastry';
  return 'lean';
}

function extractBallCount(yieldText, title, allText) {
  const sources = [yieldText || '', title || '', allText || ''];
  for (const hay of sources) {
    const yieldMatch = hay.match(/(?:yield|makes|servings)\s*:?\s*(\d+)\s*(loaves|loaf|boules|pizzas?|dough balls?|rolls?|buns?|baguettes?|tortillas?|pitas?|naan|pieces?|cookies?|biscuits?)/i);
    if (yieldMatch) return Math.max(1, Math.min(96, Number(yieldMatch[1])));
    const divideMatch = hay.match(/divide\s+into\s+(\d+)\s*(balls?|pieces?|rolls?|loaves|portions?)/i);
    if (divideMatch) return Math.max(1, Math.min(96, Number(divideMatch[1])));
    const plainMatch = hay.match(/\b(\d+)\s*(loaves|loaf|boules|pizzas?|dough balls?|rolls?|buns?|baguettes?|tortillas?|pitas?|naan)\b/i);
    if (plainMatch) return Math.max(1, Math.min(96, Number(plainMatch[1])));
  }
  return 1;
}

/**
 * Convert structured ingredient lines + instruction lines into a DoughCraft formula object.
 */
function buildFormulaFromParsed({ title, description, ingredientLines, instructionLines, yieldText, sourceUrl }) {
  const parsed = [];
  const skipped = [];

  // Parse ingredients — also split dual-purpose egg lines like "2 eggs (1 for dough, 1 for brushing)"
  for (const line of ingredientLines) {
    const res = parseIngredientLine(line);
    if (res && res.grams > 0) {
      const splitEgg = res.classification.densityKey === 'egg'
        && res.raw.match(/\(\s*(\d+(?:\.\d+)?)\s*for\s*dough\s*[,;&+]\s*(\d+(?:\.\d+)?)\s*for\s*(brushing|egg\s*wash|topping|glaze)/i);
      if (splitEgg) {
        const doughEggs = Number(splitEgg[1]) || 1;
        const brushEggs = Number(splitEgg[2]) || 1;
        parsed.push({
          grams: Engine.roundTo(doughEggs * 50, 1),
          classification: { ...res.classification, cleanName: 'Eggs (for dough)' },
          raw: res.raw
        });
        parsed.push({
          grams: Engine.roundTo(brushEggs * 50, 1),
          classification: { kind: 'ingredient', role: 'egg', densityKey: 'egg', waterFactor: 0, cleanName: 'Eggs (for brushing)' },
          raw: res.raw
        });
      } else {
        parsed.push(res);
      }
    } else if (line && line.trim()) {
      skipped.push(line.trim());
    }
  }

  const flourEntries = parsed.filter((p) => p.classification.kind === 'flour');
  if (flourEntries.length === 0) {
    throw new Error('Could not find any flour measurements in this recipe. Make sure ingredient lines include quantities (e.g. "500g bread flour" or "4 cups flour").');
  }

  const prefEntries = parsed.filter((p) => p.classification.kind === 'preferment');
  const otherEntries = parsed.filter((p) => p.classification.kind === 'ingredient');

  // True Baker's Math: if a starter/preferment is listed alongside main flour & water,
  // fold its flour & water into Total Flour (100%) and Total Water so DoughEngine deducts it cleanly back!
  let prefFlourGrams = 0;
  let prefWaterGrams = 0;
  let prefTotalGrams = 0;
  let prefType = 'none';
  let prefHydration = 100;

  if (prefEntries.length > 0) {
    prefType = prefEntries[0].classification.prefType;
    prefHydration = prefEntries[0].classification.prefHydration || 100;
    prefTotalGrams = prefEntries.reduce((s, p) => s + p.grams, 0);
    prefFlourGrams = prefTotalGrams / (1 + prefHydration / 100);
    prefWaterGrams = prefTotalGrams - prefFlourGrams;
  }

  // Merge duplicate flour types
  const mergedFlours = [];
  for (const fe of flourEntries) {
    const existing = mergedFlours.find((f) => f.densityKey === fe.classification.densityKey);
    if (existing) existing.grams += fe.grams;
    else mergedFlours.push({ name: fe.classification.cleanName, densityKey: fe.classification.densityKey, grams: fe.grams });
  }

  // Add preferment flour into primary flour to get exact Total Flour = 100%
  if (prefFlourGrams > 0 && mergedFlours.length > 0) {
    mergedFlours[0].grams += prefFlourGrams;
  }

  const totalFlourGrams = mergedFlours.reduce((s, f) => s + f.grams, 0);
  const flours = Engine.normalizeFlours(
    mergedFlours.map((f, idx) => ({
      id: `f${idx + 1}`,
      name: f.name,
      densityKey: f.densityKey,
      pct: Engine.roundTo((f.grams / totalFlourGrams) * 100, 1)
    }))
  );

  // Build ingredients list, adding preferment water into primary water row
  let addedPrefWater = false;
  const ingredients = otherEntries.map((oe, idx) => {
    let g = oe.grams;
    if (prefWaterGrams > 0 && !addedPrefWater && oe.classification.role === 'water') {
      g += prefWaterGrams;
      addedPrefWater = true;
    }
    const ingObj = {
      id: `i${idx + 1}`,
      name: oe.classification.cleanName,
      role: oe.classification.role,
      densityKey: oe.classification.densityKey,
      pct: Engine.roundTo((g / totalFlourGrams) * 100, 2)
    };
    if (oe.classification.waterFactor !== undefined) {
      ingObj.waterFactor = oe.classification.waterFactor;
    }
    return ingObj;
  });

  if (prefWaterGrams > 0 && !addedPrefWater) {
    ingredients.unshift({
      id: 'i-pref-water',
      name: 'Water',
      role: 'water',
      densityKey: 'water',
      pct: Engine.roundTo((prefWaterGrams / totalFlourGrams) * 100, 2)
    });
  }

  const preferment = prefType !== 'none'
    ? { type: prefType, pct: Engine.roundTo((prefTotalGrams / totalFlourGrams) * 100, 1), hydration: prefHydration }
    : { type: 'none', pct: 0, hydration: 100 };

  // Build timeline from instruction lines
  const cleanInstr = (instructionLines || []).map((s) => String(s || '').replace(/\s+/g, ' ').trim()).filter((s) => s.length > 4);
  const timeline = cleanInstr.length > 0
    ? cleanInstr.slice(0, 14).map((text, idx) => ({
        id: `t${idx + 1}`,
        name: inferStepName(text, idx),
        durationMin: extractDurationMinutes(text),
        type: 'mix',
        notes: text
      }))
    : [
        { id: 't1', name: 'Mix Dough', durationMin: 15, type: 'mix', notes: 'Combine ingredients until cohesive.' },
        { id: 't2', name: 'Bulk Fermentation', durationMin: 120, type: 'bulk', notes: 'Rise until puffy and nearly doubled.' },
        { id: 't3', name: 'Shape & Proof', durationMin: 60, type: 'proof', notes: 'Shape and let proof until ready to bake.' },
        { id: 't4', name: 'Bake', durationMin: 35, type: 'bake', notes: 'Bake until deep golden brown.' }
      ];

  const allText = `${title || ''} ${description || ''} ${cleanInstr.join(' ')}`;
  const ovenTempF = extractOvenTempF(allText);
  const bakeSurface = extractBakeSurface(allText);
  const category = detectCategory(title || '', allText);
  const ballCount = extractBallCount(yieldText, title, allText);

  const nonFlourPct = ingredients.reduce((s, i) => s + i.pct, 0);
  const totalDoughGrams = Math.round(totalFlourGrams * ((100 + nonFlourPct) / 100));
  const ballWeight = Math.round(totalDoughGrams / ballCount);

  const formula = {
    id: `custom-${Date.now()}`,
    name: (title || 'Imported Bread Recipe').trim(),
    category,
    isCustom: true,
    description: (description || (sourceUrl ? `Imported from ${sourceUrl}` : 'Imported recipe converted to baker\'s percentages.')).slice(0, 260),
    ovenTempF,
    bakeSurface,
    defaultScaling: {
      mode: 'balls',
      ballCount,
      ballWeight,
      totalWeight: totalDoughGrams,
      flourWeight: Math.round(totalFlourGrams)
    },
    flours,
    ingredients,
    preferment,
    timeline
  };

  const calc = Engine.calculateFormula(formula, formula.defaultScaling);
  return {
    formula,
    summary: {
      totalFlourGrams: Math.round(totalFlourGrams),
      totalDoughGrams,
      hydrationPct: calc.metrics.effectiveHydrationPct,
      preferment: preferment.type !== 'none' ? `${preferment.type} (${preferment.pct}%)` : 'Direct',
      ingredientCount: flours.length + ingredients.length,
      stepCount: timeline.length,
      skippedLines: skipped
    }
  };
}

/**
 * Parse raw pasted text (ingredients + instructions) into a DoughCraft formula.
 * Handles wrapped multi-line OCR/PDF ingredients (e.g. "4—4½ cups all-purpose\nflour").
 */
function parseRecipeText(rawText, customTitle) {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error('Please paste a recipe or upload a recipe text file.');

  let title = (customTitle || '').trim();
  let detectedYieldText = '';
  const ingredientLines = [];
  const instructionLines = [];
  let section = 'auto';
  let lastType = null;
  let pendingStepBreak = false;

  const isIngredientsHeader = (l) => /^[^a-zA-Z0-9]{0,6}\s*ingredients\b:?$/i.test(l);
  const isInstructionsHeader = (l) => /^[^a-zA-Z0-9]{0,6}\s*(instructions|directions|method|steps|preparation)\b:?$/i.test(l);
  const isMetadataLine = (l) => /^(pan size|prep time|cook time|bake time|total time|yield|servings|makes|oven|notes?)\s*:/i.test(l);
  const startsWithQty = (l) => /^[-•*▪◦]?\s*(?:\d|[½⅓⅔¼¾⅛⅜⅝⅞])/.test(normalizeFractions(l));

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isIngredientsHeader(line)) { section = 'ingredients'; lastType = null; continue; }
    if (isInstructionsHeader(line)) { section = 'instructions'; lastType = null; pendingStepBreak = true; continue; }

    // Capture Yield / Makes metadata wherever it appears in the PDF
    if (/\b(?:yield|makes|servings)\s*:/i.test(line)) {
      detectedYieldText += ' ' + line;
      continue;
    }

    // First short non-quantity line is likely the title
    if (i === 0 && line.length < 80 && !startsWithQty(line)) {
      if (!title) title = line.replace(/^#+\s*/, '');
      continue;
    }

    if (section === 'ingredients') {
      if (isMetadataLine(line)) continue;
      if (!startsWithQty(line) && ingredientLines.length > 0 && line.length < 55) {
        ingredientLines[ingredientLines.length - 1] += ' ' + line;
      } else {
        ingredientLines.push(line);
      }
      lastType = 'ingredient';
    } else if (section === 'instructions') {
      // Standalone circular step number in PDFs (e.g. "1", "2") signals a step boundary
      if (/^\d{1,2}$/.test(line)) {
        pendingStepBreak = true;
        continue;
      }
      if (isMetadataLine(line) || /^[^a-zA-Z]*[A-Z\s]{10,}[^a-zA-Z]*$/.test(line)) continue;
      const isNewNumberedOrTitled = /^\d+[.)]\s+/.test(line) || /^[A-Z][A-Za-z\s+]{2,28}\s*[—–-]\s+/.test(line);
      const cleanStep = line.replace(/^\d+[.)]\s*/, '');
      if (pendingStepBreak || isNewNumberedOrTitled || instructionLines.length === 0) {
        // Skip duplicate title/tagline lines that PDF layout put after Instructions
        if (title && cleanStep.toLowerCase() === title.toLowerCase()) continue;
        instructionLines.push(cleanStep);
        pendingStepBreak = false;
      } else {
        instructionLines[instructionLines.length - 1] += ' ' + cleanStep;
      }
      lastType = 'instruction';
    } else {
      if (isMetadataLine(line)) {
        instructionLines.push(line);
        lastType = 'instruction';
        continue;
      }
      const looksLikeIng = startsWithQty(line) && line.length < 110;
      if (looksLikeIng && !/^\d+[.)]\s+[A-Z][a-z]+\s+[a-z]+\s+[a-z]+\s+[a-z]+/.test(line)) {
        ingredientLines.push(line);
        lastType = 'ingredient';
      } else if (!startsWithQty(line) && lastType === 'ingredient' && line.length < 48 && !/[.!?]$/.test(line)) {
        ingredientLines[ingredientLines.length - 1] += ' ' + line;
      } else if (line.length > 20) {
        instructionLines.push(line.replace(/^\d+[.)]\s*/, ''));
        lastType = 'instruction';
      }
    }
  }

  return buildFormulaFromParsed({
    title: title || 'Imported Bread Recipe',
    description: '',
    ingredientLines,
    instructionLines,
    yieldText: detectedYieldText
  });
}

/**
 * Extract schema.org/Recipe from HTML JSON-LD scripts.
 */
function extractJsonLdRecipe(html) {
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const data = JSON.parse(match[1].trim());
      const found = findRecipeNode(data);
      if (found) return found;
    } catch (e) {
      // Continue trying other JSON-LD blocks
    }
  }
  return null;
}

function findRecipeNode(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const r = findRecipeNode(item);
      if (r) return r;
    }
    return null;
  }
  const t = node['@type'];
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) {
    return node;
  }
  if (Array.isArray(node['@graph'])) {
    return findRecipeNode(node['@graph']);
  }
  return null;
}

function flattenInstructions(raw) {
  if (!raw) return [];
  if (typeof raw === 'string') {
    return raw.split(/\r?\n/).map((s) => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
  }
  const out = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') out.push(item.replace(/<[^>]+>/g, '').trim());
      else if (item && item.text) out.push(String(item.text).replace(/<[^>]+>/g, '').trim());
      else if (item && Array.isArray(item.itemListElement)) {
        out.push(...flattenInstructions(item.itemListElement));
      }
    }
  }
  return out.filter(Boolean);
}

async function importRecipeFromUrl(urlStr) {
  let parsedUrl;
  try {
    parsedUrl = new URL(urlStr);
  } catch (e) {
    throw new Error('Please enter a valid http:// or https:// recipe URL.');
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let html;
  try {
    const resp = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DoughCraft/1.0; +http://localhost:8080)',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    if (!resp.ok) {
      throw new Error(`Website returned HTTP ${resp.status}. Try copying the recipe text into the "Paste Text" tab instead.`);
    }
    html = await resp.text();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Timed out fetching that website. Try copying the recipe text into the "Paste Text" tab.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const recipe = extractJsonLdRecipe(html);
  if (!recipe || !Array.isArray(recipe.recipeIngredient) || recipe.recipeIngredient.length === 0) {
    throw new Error('No structured recipe data found on that page. Copy the ingredients & instructions into the "Paste Text" tab and it will convert immediately!');
  }

  const yieldText = Array.isArray(recipe.recipeYield) ? recipe.recipeYield.join(' ') : String(recipe.recipeYield || '');
  return buildFormulaFromParsed({
    title: recipe.name || 'Imported Recipe',
    description: typeof recipe.description === 'string' ? recipe.description.replace(/<[^>]+>/g, '').trim() : '',
    ingredientLines: recipe.recipeIngredient,
    instructionLines: flattenInstructions(recipe.recipeInstructions),
    yieldText,
    sourceUrl: parsedUrl.hostname
  });
}

module.exports = {
  parseIngredientLine,
  parseRecipeText,
  extractJsonLdRecipe,
  importRecipeFromUrl
};
