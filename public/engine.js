/**
 * DoughCraft — Isomorphic Baker's Percentage & Scaling Engine
 * Works in both Browser (window.DoughEngine) and Node.js (module.exports).
 * Core invariant: Total Flour (including preferment flour) = 100%.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DoughEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Grams per US cup (236.588 mL) for common baking ingredients
  const DENSITY_G_PER_CUP = {
    bread_flour: 120,
    ap_flour: 120,
    tipo_00: 125,
    whole_wheat: 113,
    rye_flour: 102,
    semolina: 167,
    high_protein_flour: 125,
    water: 236.6,
    milk: 244,
    buttermilk: 245,
    yogurt: 245,
    heavy_cream: 238,
    egg: 243,          // ~50g per large egg
    egg_yolk: 243,     // ~18g per large yolk
    butter: 227,       // 1 cup = 2 sticks = 227g
    olive_oil: 216,
    oil: 216,
    lard: 205,
    ghee: 205,
    sugar: 200,
    brown_sugar: 213,
    honey: 340,
    malt: 140,
    salt: 288,         // ~6g per tsp (48 tsp/cup)
    yeast: 149,        // ~3.1g per tsp
    baking_powder: 230,// ~4.8g per tsp
    kansui: 240,       // ~5g per tsp
    cocoa: 85,
    cinnamon: 125,
    mixin: 150
  };

  // Water moisture content fraction (0 to 1) for True Effective Hydration
  const WATER_FACTORS = {
    water: 1.0,
    milk: 0.87,
    buttermilk: 0.90,
    yogurt: 0.85,
    heavy_cream: 0.58,
    egg: 0.75,
    egg_yolk: 0.50,
    butter: 0.16,
    honey: 0.17,
    olive_oil: 0.0,
    oil: 0.0,
    lard: 0.0,
    ghee: 0.0,
    sugar: 0.0,
    brown_sugar: 0.0,
    salt: 0.0,
    yeast: 0.0,
    baking_powder: 0.0,
    kansui: 0.0,
    mixin: 0.0
  };

  function roundTo(val, decimals) {
    const p = Math.pow(10, decimals);
    return Math.round((val + Number.EPSILON) * p) / p;
  }

  /**
   * Convert a decimal number to a clean kitchen fraction string.
   */
  function toFraction(value) {
    if (value <= 0) return '0';
    const whole = Math.floor(value);
    const rem = value - whole;
    const fractions = [
      { v: 0, s: '' },
      { v: 0.125, s: '⅛' },
      { v: 0.25, s: '¼' },
      { v: 0.333, s: '⅓' },
      { v: 0.5, s: '½' },
      { v: 0.667, s: '⅔' },
      { v: 0.75, s: '¾' },
      { v: 0.875, s: '⅞' },
      { v: 1, s: '1' }
    ];
    let best = fractions[0];
    let minDiff = Infinity;
    for (const f of fractions) {
      const diff = Math.abs(rem - f.v);
      if (diff < minDiff) {
        minDiff = diff;
        best = f;
      }
    }
    if (best.s === '1') {
      return String(whole + 1);
    }
    if (whole === 0) {
      return best.s || 'pinch';
    }
    return best.s ? `${whole} ${best.s}` : String(whole);
  }

  /**
   * Format grams into g, oz (with lb+oz), or US volume (cups / tbsp / tsp).
   */
  function formatWeight(grams, unit, densityKey) {
    const g = Number(grams) || 0;
    if (g <= 0) {
      if (unit === 'oz') return '0 oz';
      if (unit === 'cups') return '0';
      return '0 g';
    }

    if (unit === 'oz') {
      const totalOz = g / 28.349523125;
      const roundedOz = roundTo(totalOz, 1);
      if (roundedOz >= 16) {
        const lbs = Math.floor(roundedOz / 16);
        const remOz = roundTo(roundedOz - lbs * 16, 1);
        return remOz > 0 ? `${lbs} lb ${remOz} oz` : `${lbs} lb`;
      }
      if (totalOz < 1) {
        return `${roundTo(totalOz, 2)} oz`;
      }
      return `${roundedOz} oz`;
    }

    if (unit === 'cups') {
      // Special friendly display for whole eggs & yolks
      if (densityKey === 'egg') {
        const count = roundTo(g / 50, 1);
        return `~${count} large (${Math.round(g)}g)`;
      }
      if (densityKey === 'egg_yolk') {
        const count = roundTo(g / 18, 1);
        return `~${count} yolks (${Math.round(g)}g)`;
      }

      const gPerCup = DENSITY_G_PER_CUP[densityKey] || 150;
      const cups = g / gPerCup;
      if (cups < 0.0625) {
        // Less than 1 tbsp -> use teaspoons (48 tsp = 1 cup)
        const tsp = cups * 48;
        if (tsp < 0.125) return 'pinch';
        return `${toFraction(tsp)} tsp`;
      }
      if (cups < 0.25) {
        // Between 1 tbsp and 1/4 cup -> use tablespoons (16 tbsp = 1 cup)
        const tbsp = cups * 16;
        return `${toFraction(tbsp)} tbsp`;
      }
      const frac = toFraction(cups);
      const label = (frac === '1' || frac.startsWith('¼') || frac.startsWith('⅓') || frac.startsWith('½') || frac.startsWith('⅔') || frac.startsWith('¾'))
        ? 'cup'
        : 'cups';
      return `${frac} ${label}`;
    }

    // Default: grams
    if (g < 10) return `${roundTo(g, 1)} g`;
    if (g < 30) return `${roundTo(g, 1)} g`;
    return `${Math.round(g)} g`;
  }

  /**
   * Normalize flour blend so percentages sum to exactly 100%.
   */
  function normalizeFlours(flours) {
    if (!Array.isArray(flours) || flours.length === 0) {
      return [{ id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }];
    }
    const rawSum = flours.reduce((acc, f) => acc + (Math.max(0, Number(f.pct) || 0)), 0);
    if (rawSum <= 0) {
      return flours.map((f, idx) => ({
        ...f,
        pct: idx === 0 ? 100 : 0
      }));
    }
    return flours.map((f) => ({
      ...f,
      pct: roundTo((Math.max(0, Number(f.pct) || 0) / rawSum) * 100, 2)
    }));
  }

  /**
   * Main Baker's Math Calculation Engine.
   *
   * @param {Object} formula
   * @param {Array} formula.flours - [{ id, name, pct, densityKey }]
   * @param {Array} formula.ingredients - [{ id, name, pct, role, densityKey, waterFactor? }]
   * @param {Object} formula.preferment - { type: 'none'|'levain'|'poolish'|'biga', pct, hydration }
   * @param {Object} scaling - { mode: 'balls'|'totalWeight'|'flourWeight', ballCount, ballWeight, totalWeight, flourWeight }
   */
  function calculateFormula(formula, scaling) {
    const flours = normalizeFlours(formula.flours);
    const ingredients = (formula.ingredients || []).map((ing) => {
      const pct = Math.max(0, Number(ing.pct) || 0);
      const waterFactor = ing.waterFactor !== undefined
        ? Number(ing.waterFactor)
        : (WATER_FACTORS[ing.densityKey] !== undefined
            ? WATER_FACTORS[ing.densityKey]
            : (ing.role === 'water' ? 1.0 : 0.0));
      return { ...ing, pct, waterFactor };
    });

    const nonFlourPct = ingredients.reduce((sum, i) => sum + i.pct, 0);
    const totalPct = 100 + nonFlourPct;

    // Determine Total Flour (g) based on scaling mode
    const mode = (scaling && scaling.mode) || 'balls';
    let totalFlourGrams = 500;
    let targetTotalDoughGrams = 0;

    if (mode === 'balls') {
      const count = Math.max(1, Number(scaling.ballCount) || 1);
      const weight = Math.max(10, Number(scaling.ballWeight) || 250);
      targetTotalDoughGrams = count * weight;
      totalFlourGrams = targetTotalDoughGrams / (totalPct / 100);
    } else if (mode === 'totalWeight') {
      targetTotalDoughGrams = Math.max(20, Number(scaling.totalWeight) || 1000);
      totalFlourGrams = targetTotalDoughGrams / (totalPct / 100);
    } else {
      // flourWeight
      totalFlourGrams = Math.max(10, Number(scaling.flourWeight) || 500);
      targetTotalDoughGrams = totalFlourGrams * (totalPct / 100);
    }

    // Compute overall totals for each flour and ingredient
    const totalFlours = flours.map((f) => ({
      ...f,
      grams: totalFlourGrams * (f.pct / 100)
    }));

    const totalIngredients = ingredients.map((ing) => ({
      ...ing,
      grams: totalFlourGrams * (ing.pct / 100)
    }));

    // Baker's Percentage Metrics
    const waterHydrationPct = ingredients
      .filter((i) => i.role === 'water')
      .reduce((s, i) => s + i.pct, 0);

    const effectiveHydrationPct = ingredients
      .reduce((s, i) => s + (i.pct * i.waterFactor), 0);

    const saltPct = ingredients
      .filter((i) => i.role === 'salt')
      .reduce((s, i) => s + i.pct, 0);

    const fatPct = ingredients
      .filter((i) => i.role === 'fat')
      .reduce((s, i) => s + i.pct, 0);

    const sugarPct = ingredients
      .filter((i) => i.role === 'sugar')
      .reduce((s, i) => s + i.pct, 0);

    const yeastPct = ingredients
      .filter((i) => i.role === 'yeast')
      .reduce((s, i) => s + i.pct, 0);

    // Preferment Decomposition (deducted from main flour & water so total flour = 100% and total hydration stays exact)
    const pref = formula.preferment || { type: 'none', pct: 0, hydration: 100 };
    const prefType = pref.type || 'none';
    const prefPct = prefType === 'none' ? 0 : Math.max(0, Number(pref.pct) || 0);
    const prefHydration = Math.max(40, Math.min(200, Number(pref.hydration) || 100));

    let prefermentBuild = null;
    let warnings = [];

    // Clone arrays for final dough mix
    const finalFlours = totalFlours.map((f) => ({ ...f }));
    const finalIngredients = totalIngredients.map((i) => ({ ...i }));

    if (prefType !== 'none' && prefPct > 0) {
      let prefTotalGrams = totalFlourGrams * (prefPct / 100);
      let prefFlourGrams = prefTotalGrams / (1 + prefHydration / 100);
      let prefWaterGrams = prefTotalGrams - prefFlourGrams;

      // Clamp preferment flour to max 90% of total flour
      if (prefFlourGrams > totalFlourGrams * 0.9) {
        prefFlourGrams = totalFlourGrams * 0.9;
        prefWaterGrams = prefFlourGrams * (prefHydration / 100);
        prefTotalGrams = prefFlourGrams + prefWaterGrams;
        warnings.push('Preferment capped at 90% of total flour.');
      }

      // Check available water in formula
      const totalWaterGrams = finalIngredients
        .filter((i) => i.role === 'water')
        .reduce((s, i) => s + i.grams, 0);

      if (prefWaterGrams > totalWaterGrams) {
        warnings.push('Preferment water exceeds recipe water; final dough water set to 0g.');
        prefWaterGrams = totalWaterGrams;
        prefTotalGrams = prefFlourGrams + prefWaterGrams;
      }

      // Deduct preferment flour from finalFlours (starting with primary flour)
      let remFlourToDeduct = prefFlourGrams;
      for (const f of finalFlours) {
        if (remFlourToDeduct <= 0) break;
        const take = Math.min(f.grams, remFlourToDeduct);
        f.grams -= take;
        remFlourToDeduct -= take;
      }

      // Deduct preferment water from water ingredients
      let remWaterToDeduct = prefWaterGrams;
      for (const ing of finalIngredients) {
        if (ing.role !== 'water' || remWaterToDeduct <= 0) continue;
        const take = Math.min(ing.grams, remWaterToDeduct);
        ing.grams -= take;
        remWaterToDeduct -= take;
      }

      const prefFlourPct = (prefFlourGrams / totalFlourGrams) * 100;
      const prefWaterPct = (prefWaterGrams / totalFlourGrams) * 100;

      // Seed starter or yeast note for building the preferment
      let seedNote = '';
      let yeastGrams = 0;
      if (prefType === 'levain') {
        const seedGrams = roundTo(prefFlourGrams * 0.2, 1);
        seedNote = `Scoop ${Math.round(prefTotalGrams)}g directly from your active starter — or build fresh with ${Math.round(prefFlourGrams)}g flour + ${Math.round(prefWaterGrams)}g water + ~${seedGrams}g seed starter.`;
      } else if (prefType === 'poolish') {
        yeastGrams = roundTo(Math.max(0.2, prefFlourGrams * 0.002), 1);
        seedNote = `Mix the night before (12–16h at room temp) until bubbly and domed.`;
      } else if (prefType === 'biga') {
        yeastGrams = roundTo(Math.max(0.3, prefFlourGrams * 0.005), 1);
        seedNote = `Mix into shaggy clumps and ferment 14–18h at cool room temp (62–66°F).`;
      }

      prefermentBuild = {
        type: prefType,
        pct: roundTo(prefPct, 1),
        hydration: roundTo(prefHydration, 0),
        totalGrams: prefTotalGrams,
        flourGrams: prefFlourGrams,
        waterGrams: prefWaterGrams,
        yeastGrams,
        flourPctOfTotal: roundTo(prefFlourPct, 1),
        waterPctOfTotal: roundTo(prefWaterPct, 1),
        flourName: totalFlours[0] ? totalFlours[0].name : 'Bread Flour',
        flourDensityKey: totalFlours[0] ? totalFlours[0].densityKey : 'bread_flour',
        seedNote
      };
    }

    return {
      scaling: {
        mode,
        ballCount: Number(scaling && scaling.ballCount) || 1,
        ballWeight: Number(scaling && scaling.ballWeight) || Math.round(targetTotalDoughGrams),
        totalFlourGrams,
        totalDoughGrams: targetTotalDoughGrams
      },
      metrics: {
        totalPct: roundTo(totalPct, 2),
        waterHydrationPct: roundTo(waterHydrationPct, 1),
        effectiveHydrationPct: roundTo(effectiveHydrationPct, 1),
        saltPct: roundTo(saltPct, 2),
        fatPct: roundTo(fatPct, 1),
        sugarPct: roundTo(sugarPct, 1),
        yeastPct: roundTo(yeastPct, 2),
        prefermentPct: roundTo(prefPct, 1)
      },
      totalFlours,
      totalIngredients,
      prefermentBuild,
      finalFlours,
      finalIngredients,
      warnings
    };
  }

  /**
   * Compute clock schedule for fermentation & bake steps.
   *
   * @param {Array} steps - [{ id, name, durationMin, type, notes }]
   * @param {'start'|'ready'} anchorMode
   * @param {string} anchorTimeStr - 'HH:MM' 24h string (e.g. '08:00' or '18:30')
   * @param {number} ambientTempF - Kitchen temp in °F (default 72)
   */
  function calculateSchedule(steps, anchorMode, anchorTimeStr, ambientTempF) {
    const list = Array.isArray(steps) ? steps : [];
    const totalMinutes = list.reduce((s, st) => s + (Math.max(0, Number(st.durationMin) || 0)), 0);

    const [hh, mm] = (anchorTimeStr || '08:00').split(':').map((n) => parseInt(n, 10) || 0);
    const base = new Date();
    base.setSeconds(0, 0);
    base.setHours(hh, mm, 0, 0);

    let cursorMs = base.getTime();
    if (anchorMode === 'ready') {
      cursorMs = base.getTime() - totalMinutes * 60 * 1000;
    }

    const startDay = new Date(cursorMs);
    startDay.setHours(0, 0, 0, 0);

    const scheduled = list.map((st) => {
      const dur = Math.max(0, Number(st.durationMin) || 0);
      const sDate = new Date(cursorMs);
      const eDate = new Date(cursorMs + dur * 60 * 1000);
      cursorMs = eDate.getTime();

      const dayOffset = Math.round((new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate()) - startDay) / (86400000));
      return {
        ...st,
        durationMin: dur,
        startTime: formatClockTime(sDate),
        endTime: formatClockTime(eDate),
        dayOffset
      };
    });

    // Ambient temp guidance (72°F baseline)
    const temp = Number(ambientTempF) || 72;
    let tempGuidance = 'Ideal room temp (70–74°F): follow standard bulk fermentation times.';
    let tempFactor = 1.0;
    if (temp >= 78) {
      tempFactor = 0.78;
      tempGuidance = `Warm kitchen (${temp}°F): bulk fermentation runs ~20–25% faster. Watch dough volume closely!`;
    } else if (temp >= 75) {
      tempFactor = 0.88;
      tempGuidance = `Slightly warm (${temp}°F): bulk fermentation runs ~10–15% faster.`;
    } else if (temp <= 65) {
      tempFactor = 1.3;
      tempGuidance = `Cool kitchen (${temp}°F): bulk fermentation may take 25–35% longer (or use a warm oven with light on).`;
    } else if (temp <= 68) {
      tempFactor = 1.15;
      tempGuidance = `Slightly cool (${temp}°F): bulk fermentation may take ~15% longer.`;
    }

    return {
      totalMinutes,
      totalHoursLabel: formatDuration(totalMinutes),
      startTimeLabel: scheduled.length ? scheduled[0].startTime : formatClockTime(base),
      endTimeLabel: scheduled.length ? scheduled[scheduled.length - 1].endTime : formatClockTime(base),
      tempFactor,
      tempGuidance,
      steps: scheduled
    };
  }

  function formatClockTime(date) {
    let h = date.getHours();
    const m = date.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  function formatDuration(minutes) {
    const m = Math.round(minutes);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
  }

  function fToC(f) {
    return Math.round(((Number(f) - 32) * 5) / 9);
  }

  function cToF(c) {
    return Math.round((Number(c) * 9) / 5 + 32);
  }

  // Average US grocery cost per kilogram (USD/kg) for instant batch costing
  const DEFAULT_COST_PER_KG = {
    bread_flour: 1.85,
    ap_flour: 1.40,
    tipo_00: 4.50,
    whole_wheat: 2.40,
    rye_flour: 3.50,
    semolina: 3.40,
    high_protein_flour: 2.10,
    water: 0.0,
    milk: 1.15,
    buttermilk: 2.20,
    yogurt: 4.50,
    heavy_cream: 6.50,
    egg: 7.00,          // ~$0.35 per 50g large egg (~$4.20/dozen)
    egg_yolk: 14.00,
    butter: 11.00,      // ~$5.00/lb
    olive_oil: 14.00,
    oil: 4.50,
    lard: 5.50,
    ghee: 18.00,
    sugar: 2.00,
    brown_sugar: 2.60,
    honey: 11.50,
    malt: 14.00,
    salt: 2.50,
    yeast: 22.00,
    baking_powder: 9.00,
    kansui: 12.00,
    cocoa: 16.00,
    cinnamon: 18.00,
    mixin: 12.00
  };

  /**
   * Calculate home-bakery ingredient cost, labor, overhead, and 3 pricing tiers.
   */
  function calculatePricing(calc, pricingConfig) {
    const cfg = pricingConfig || {};
    const packagingCost = Math.max(0, Number(cfg.packagingCost ?? 1.25));
    const handsOnMinutes = Math.max(0, Number(cfg.handsOnMinutes ?? 30));
    const hourlyRate = Math.max(0, Number(cfg.hourlyRate ?? 20));
    const customCosts = cfg.costPerKg || {};

    const breakdown = [];
    let ingredientCost = 0;

    const addItemCost = (name, grams, densityKey) => {
      if (!grams || grams <= 0.05) return;
      const rate = customCosts[densityKey] !== undefined
        ? Number(customCosts[densityKey])
        : (DEFAULT_COST_PER_KG[densityKey] !== undefined ? DEFAULT_COST_PER_KG[densityKey] : 4.0);
      const cost = (grams / 1000) * rate;
      ingredientCost += cost;
      breakdown.push({ name, grams: roundTo(grams, 1), cost: roundTo(cost, 2) });
    };

    (calc.totalFlours || []).forEach((f) => addItemCost(f.name, f.grams, f.densityKey));
    (calc.totalIngredients || []).forEach((i) => addItemCost(i.name, i.grams, i.densityKey));

    const laborCost = (handsOnMinutes / 60) * hourlyRate;
    const hardCost = ingredientCost + packagingCost;
    const trueCost = hardCost + laborCost;

    // Round suggested prices cleanly to nearest $0.50
    const roundHalf = (n) => Math.max(1, Math.ceil(n * 2) / 2);

    // 1. Friends & Family: covers ingredients + packaging + modest 40% kitchen buffer (never lose money)
    const friendsBatch = roundHalf(hardCost * 1.45 + Math.min(3, laborCost * 0.25));
    // 2. Cottage / Standard: covers full ingredients + packaging + labor + 25% margin
    const standardBatch = roundHalf(trueCost * 1.25);
    // 3. Artisan / Market: 3.5x hard cost OR trueCost * 1.55 (whichever is higher)
    const artisanBatch = roundHalf(Math.max(hardCost * 3.5, trueCost * 1.55));

    const unitCount = calc.scaling && calc.scaling.mode === 'balls'
      ? Math.max(1, Number(calc.scaling.ballCount) || 1)
      : 1;

    return {
      unitCount,
      ingredientCost: roundTo(ingredientCost, 2),
      packagingCost: roundTo(packagingCost, 2),
      laborCost: roundTo(laborCost, 2),
      hardCost: roundTo(hardCost, 2),
      trueCost: roundTo(trueCost, 2),
      breakdown,
      tiers: {
        friends: {
          batch: friendsBatch,
          perUnit: roundTo(friendsBatch / unitCount, 2),
          profit: roundTo(friendsBatch - hardCost, 2)
        },
        standard: {
          batch: standardBatch,
          perUnit: roundTo(standardBatch / unitCount, 2),
          profit: roundTo(standardBatch - hardCost, 2)
        },
        artisan: {
          batch: artisanBatch,
          perUnit: roundTo(artisanBatch / unitCount, 2),
          profit: roundTo(artisanBatch - hardCost, 2)
        }
      }
    };
  }

  return {
    DENSITY_G_PER_CUP,
    WATER_FACTORS,
    DEFAULT_COST_PER_KG,
    roundTo,
    toFraction,
    formatWeight,
    normalizeFlours,
    calculateFormula,
    calculateSchedule,
    calculatePricing,
    formatDuration,
    fToC,
    cToF
  };
}));
