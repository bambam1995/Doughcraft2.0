/**
 * DoughCraft — Dark Editorial Frontend Controller
 * Connects DoughEngine + DoughPresets + Express JSON Backend + Live Web Audio Timers.
 */
(function () {
  'use strict';

  const Engine = window.DoughEngine;
  const { CATEGORIES, PRESETS } = window.DoughPresets;

  const ROLE_OPTIONS = [
    { value: 'water', label: 'Water' },
    { value: 'liquid', label: 'Liquid (Milk/Yogurt)' },
    { value: 'egg', label: 'Eggs / Yolks' },
    { value: 'salt', label: 'Salt' },
    { value: 'yeast', label: 'Yeast / Leavening' },
    { value: 'fat', label: 'Fat (Butter/Oil)' },
    { value: 'sugar', label: 'Sugar / Sweetener' },
    { value: 'mixin', label: 'Mix-in / Spice' }
  ];

  const FLOUR_DENSITY_OPTIONS = [
    { value: 'bread_flour', label: 'Bread Flour' },
    { value: 'ap_flour', label: 'All-Purpose' },
    { value: 'tipo_00', label: 'Tipo 00' },
    { value: 'whole_wheat', label: 'Whole Wheat' },
    { value: 'rye_flour', label: 'Rye Flour' },
    { value: 'semolina', label: 'Semolina' },
    { value: 'high_protein_flour', label: 'High-Protein' }
  ];

  const ROLE_TO_DENSITY = {
    water: 'water',
    liquid: 'milk',
    egg: 'egg',
    salt: 'salt',
    yeast: 'yeast',
    fat: 'butter',
    sugar: 'sugar',
    mixin: 'mixin'
  };

  let serverState = {
    preferences: { unit: 'g', tempUnit: 'F', ambientTempF: 72 },
    customRecipes: [],
    bakerLogs: []
  };

  let activeCategory = 'lean';
  let activeFormula = null;
  let isModified = false;
  let scaling = { mode: 'balls', ballCount: 2, ballWeight: 885, totalWeight: 1770, flourWeight: 1000 };
  let checkedSheetIds = new Set();
  let useActiveStarter = true;
  let isEditorOpen = false;
  let isPricingOpen = false;

  let scheduleMode = 'start';
  let scheduleTime = '08:00';
  let timers = {};
  const TIMER_STORAGE_KEY = 'doughcraft_timers_v1';

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function showToast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s';
      setTimeout(() => el.remove(), 320);
    }, 2800);
  }

  function formatTemp(tempF) {
    if (serverState.preferences.tempUnit === 'C') return `${Engine.fToC(tempF)}°C`;
    return `${Math.round(tempF)}°F`;
  }

  function getCategoryLabel(catId) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? found.label : catId;
  }

  function formatTimerClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.46);
      });
    } catch (e) {}
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || 'Request failed');
    }
    return res.json();
  }

  async function loadInitialData() {
    try {
      serverState = await apiJson('/api/state');
    } catch (e) {
      showToast('Could not load server state, using defaults');
    }
    loadTimersFromStorage();
    syncPreferencesUI();
    selectFormula(PRESETS[0]);
    renderAll();
  }

  async function persistPreferences() {
    try {
      await apiJson('/api/preferences', {
        method: 'PUT',
        body: JSON.stringify(serverState.preferences)
      });
    } catch (e) {}
  }

  function getAllFormulas() {
    return [...PRESETS, ...serverState.customRecipes];
  }

  function selectFormula(formula) {
    activeFormula = clone(formula);
    isModified = false;
    checkedSheetIds.clear();
    if (formula.defaultScaling) {
      scaling = clone(formula.defaultScaling);
    }
    syncScalingInputs();
    renderCategoryBar();
    renderPresetStrip();
    renderCalculator();
    renderTimeline();
  }

  function syncPreferencesUI() {
    document.querySelectorAll('#unit-toggle .micro-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.unit === serverState.preferences.unit);
    });
    const tempBtn = document.getElementById('btn-temp-toggle');
    tempBtn.textContent = serverState.preferences.tempUnit === 'C' ? '°C' : '°F';
    document.querySelectorAll('.temp-unit-label').forEach((el) => {
      el.textContent = serverState.preferences.tempUnit === 'C' ? '°C' : '°F';
    });
    const ambInput = document.getElementById('ambient-temp-input');
    const ambF = serverState.preferences.ambientTempF || 72;
    ambInput.value = serverState.preferences.tempUnit === 'C' ? Engine.fToC(ambF) : ambF;

    const pCfg = serverState.preferences.pricing || {};
    document.getElementById('input-price-handson').value = pCfg.handsOnMinutes ?? 30;
    document.getElementById('input-price-rate').value = pCfg.hourlyRate ?? 20;
    document.getElementById('input-price-pack').value = pCfg.packagingCost ?? 1.25;
  }

  function syncScalingInputs() {
    document.querySelectorAll('#scale-mode-toggle .micro-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === scaling.mode);
    });
    document.getElementById('scaling-inputs-balls').classList.toggle('hidden', scaling.mode !== 'balls');
    document.getElementById('scaling-inputs-total').classList.toggle('hidden', scaling.mode !== 'totalWeight');
    document.getElementById('scaling-inputs-flour').classList.toggle('hidden', scaling.mode !== 'flourWeight');

    document.getElementById('input-ball-count').value = scaling.ballCount;
    document.getElementById('input-ball-weight').value = Math.round(scaling.ballWeight);
    document.getElementById('input-total-weight').value = Math.round(scaling.totalWeight);
    document.getElementById('input-flour-weight').value = Math.round(scaling.flourWeight);
  }

  // ==================== CATEGORY & STYLE BUTTONS ====================
  function renderCategoryBar() {
    const bar = document.getElementById('category-bar');
    const items = [
      ...CATEGORIES,
      { id: 'custom', label: `Saved (${serverState.customRecipes.length})` }
    ];
    bar.innerHTML = items.map((c) => `
      <button class="cat-link ${activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">
        ${c.label}
      </button>
    `).join('');

    bar.querySelectorAll('.cat-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderCategoryBar();
        renderPresetStrip();
      });
    });
  }

  function renderPresetStrip() {
    const strip = document.getElementById('preset-strip');
    const list = activeCategory === 'custom'
      ? serverState.customRecipes
      : getAllFormulas().filter((f) => f.category === activeCategory);

    if (list.length === 0) {
      strip.innerHTML = `<span class="muted">No saved formulas yet. Customize any dough and click Save Formula.</span>`;
      return;
    }

    strip.innerHTML = list.map((f) => {
      const isSelected = activeFormula && activeFormula.id === f.id;
      return `
        <button class="style-btn ${isSelected ? 'active' : ''}" data-formula-id="${f.id}">
          ${escapeHtml(f.name)}
        </button>
      `;
    }).join('');

    strip.querySelectorAll('.style-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = getAllFormulas().find((x) => x.id === btn.dataset.formulaId);
        if (found) selectFormula(found);
      });
    });
  }

  // ==================== MAIN HYDRATION SLIDER HELPER ====================
  function getPrimaryLiquidIngredient() {
    if (!activeFormula || !activeFormula.ingredients) return null;
    return activeFormula.ingredients.find((i) => i.role === 'water')
      || activeFormula.ingredients.find((i) => i.role === 'liquid')
      || null;
  }

  // ==================== RENDERING: CALCULATOR ====================
  function renderCalculator() {
    if (!activeFormula) return;
    const unit = serverState.preferences.unit || 'g';
    const calc = Engine.calculateFormula(activeFormula, scaling);

    scaling.totalWeight = Math.round(calc.scaling.totalDoughGrams);
    scaling.flourWeight = Math.round(calc.scaling.totalFlourGrams);

    // Recipe name & modified badge
    document.getElementById('active-recipe-title').textContent = activeFormula.name;
    document.getElementById('active-recipe-modified').classList.toggle('hidden', !isModified);

    // Hydration slider & readout — thumb ALWAYS matches displayed effective hydration %
    const effHyd = calc.metrics.effectiveHydrationPct;
    const watHyd = calc.metrics.waterHydrationPct;
    const primaryLiq = getPrimaryLiquidIngredient();
    const hydSliderBlock = document.getElementById('hydration-slider-block');
    const hydSlider = document.getElementById('main-hydration-slider');

    if (primaryLiq) {
      hydSliderBlock.classList.remove('hidden');
      const minHyd = effHyd < 55 ? 35 : 55;
      const maxHyd = effHyd > 90 ? 110 : 90;
      const midHyd = Math.round((minHyd + maxHyd) / 2);
      hydSlider.min = String(minHyd);
      hydSlider.max = String(maxHyd);
      hydSlider.value = String(Math.max(minHyd, Math.min(maxHyd, Math.round(effHyd))));

      const ticks = hydSliderBlock.querySelectorAll('.slider-ticks span');
      if (ticks.length === 3) {
        ticks[0].textContent = `${minHyd}% Stiff`;
        ticks[1].textContent = `${midHyd}% Sweet spot`;
        ticks[2].textContent = `${maxHyd}% Wet`;
      }
    } else {
      hydSliderBlock.classList.add('hidden');
    }

    document.getElementById('hud-hydration').textContent = `${Math.round(effHyd)}%`;
    document.getElementById('hud-hydration-sub').textContent =
      Math.abs(effHyd - watHyd) > 0.5
        ? (watHyd > 0 ? `(total • ${watHyd}% water)` : `(from milk, juice & eggs)`)
        : '';

    // Warnings
    const warnEl = document.getElementById('calc-warnings');
    if (calc.warnings.length > 0) {
      warnEl.textContent = '⚠️ ' + calc.warnings.join(' ');
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }

    // Callout box
    document.getElementById('callout-lead').textContent =
      calc.prefermentBuild
        ? (calc.prefermentBuild.type === 'levain' && useActiveStarter ? 'Active starter.' : `Make the ${calc.prefermentBuild.type} first.`)
        : 'Method note.';
    document.getElementById('callout-body').textContent = activeFormula.description || '';
    document.getElementById('active-oven-temp').textContent = `🔥 ${formatTemp(activeFormula.ovenTempF || 450)}`;
    document.getElementById('active-bake-surface').textContent = activeFormula.bakeSurface || 'Oven';
    document.getElementById('hud-preferment-summary').textContent = calc.prefermentBuild
      ? (calc.prefermentBuild.type === 'levain' && useActiveStarter
          ? `Active Starter ${calc.prefermentBuild.pct}%`
          : `${capitalize(calc.prefermentBuild.type)} ${calc.prefermentBuild.pct}% (${calc.prefermentBuild.hydration}% hyd)`)
      : 'Direct Dough';

    // Footer summary
    if (scaling.mode === 'balls') {
      document.getElementById('ledger-footer-left').textContent =
        `${scaling.ballCount} ${scaling.ballCount === 1 ? 'BALL' : 'BALLS'} × ${Math.round(scaling.ballWeight)}G`;
    } else if (scaling.mode === 'flourWeight') {
      document.getElementById('ledger-footer-left').textContent =
        `${Math.round(calc.scaling.totalFlourGrams)}G TOTAL FLOUR (100%)`;
    } else {
      document.getElementById('ledger-footer-left').textContent =
        `${Math.round(calc.scaling.totalFlourGrams)}G FLOUR • ${calc.metrics.totalPct}% TOTAL`;
    }
    document.getElementById('ledger-footer-right').textContent =
      `${Math.round(calc.scaling.totalDoughGrams).toLocaleString()}G TOTAL`;

    renderScaleLedger(calc, unit);
    renderPricing(calc);
    renderFormulaEditor(calc, unit);
    renderInstructions(calc);
  }

  function formatMoney(n) {
    return `$${Number(n || 0).toFixed(2)}`;
  }

  function renderPricing(calc) {
    const pCfg = serverState.preferences.pricing || { handsOnMinutes: 30, hourlyRate: 20, packagingCost: 1.25 };
    const p = Engine.calculatePricing(calc, pCfg);
    const unitWord = p.unitCount > 1 ? `each (${p.unitCount} pcs)` : 'whole batch';

    document.getElementById('price-friends-batch').textContent = formatMoney(p.tiers.friends.batch);
    document.getElementById('price-friends-unit').textContent = `${formatMoney(p.tiers.friends.perUnit)} ${unitWord}`;
    document.getElementById('price-friends-profit').textContent = `+${formatMoney(p.tiers.friends.profit)} above ingredients/pack`;

    document.getElementById('price-standard-batch').textContent = formatMoney(p.tiers.standard.batch);
    document.getElementById('price-standard-unit').textContent = `${formatMoney(p.tiers.standard.perUnit)} ${unitWord}`;
    document.getElementById('price-standard-profit').textContent = `+${formatMoney(p.tiers.standard.profit)} above ingredients/pack`;

    document.getElementById('price-artisan-batch').textContent = formatMoney(p.tiers.artisan.batch);
    document.getElementById('price-artisan-unit').textContent = `${formatMoney(p.tiers.artisan.perUnit)} ${unitWord}`;
    document.getElementById('price-artisan-profit').textContent = `+${formatMoney(p.tiers.artisan.profit)} above ingredients/pack`;

    document.getElementById('price-cost-ingredients').textContent = `INGREDIENTS: ${formatMoney(p.ingredientCost)}`;
    document.getElementById('price-cost-pack').textContent = `PACKAGING/OVEN: ${formatMoney(p.packagingCost)}`;
    document.getElementById('price-cost-labor').textContent = `YOUR TIME: ${formatMoney(p.laborCost)}`;

    document.getElementById('pricing-breakdown-list').innerHTML = p.breakdown.map((b) => `
      <div class="pricing-breakdown-row">
        <span>${escapeHtml(b.name)} (${b.grams}g)</span>
        <span>${formatMoney(b.cost)}</span>
      </div>
    `).join('');
  }

  function formatBigAmountHtml(grams, unit, densityKey) {
    // Always show intuitive egg count for whole eggs & egg yolks (scales with roll/batch count!)
    if (densityKey === 'egg') {
      const count = Engine.roundTo(grams / 50, 1);
      const label = count === 1 ? 'egg' : 'eggs';
      const weightNote = unit === 'oz' ? Engine.formatWeight(grams, 'oz', 'egg') : `${Math.round(grams)}g`;
      return `${count}<span class="unit-suffix">${label} (${weightNote})</span>`;
    }
    if (densityKey === 'egg_yolk') {
      const count = Engine.roundTo(grams / 18, 1);
      const label = count === 1 ? 'yolk' : 'yolks';
      const weightNote = unit === 'oz' ? Engine.formatWeight(grams, 'oz', 'egg_yolk') : `${Math.round(grams)}g`;
      return `${count}<span class="unit-suffix">${label} (${weightNote})</span>`;
    }

    const formatted = Engine.formatWeight(grams, unit, densityKey);
    if (unit === 'g' && formatted.endsWith(' g')) {
      const num = formatted.slice(0, -2);
      return `${num}<span class="unit-suffix">g</span>`;
    }
    if (unit === 'oz' && !formatted.includes('lb') && formatted.endsWith(' oz')) {
      const num = formatted.slice(0, -3);
      return `${num}<span class="unit-suffix">oz</span>`;
    }
    return formatted;
  }

  function renderScaleLedger(calc, unit) {
    document.getElementById('unit-cups-note').classList.toggle('hidden', unit !== 'cups');

    const pb = calc.prefermentBuild;
    const isLevain = pb && pb.type === 'levain';
    const starterToggleWrap = document.getElementById('active-starter-toggle-wrap');
    starterToggleWrap.classList.toggle('hidden', !isLevain);
    document.getElementById('chk-active-starter').checked = useActiveStarter;

    const showStep1Build = pb && (!isLevain || !useActiveStarter);
    const prefSection = document.getElementById('sheet-preferment-section');
    const prefRowsEl = document.getElementById('sheet-preferment-rows');

    if (showStep1Build) {
      prefSection.classList.remove('hidden');
      const label = pb.type === 'levain'
        ? `STEP 1 — BUILD FRESH LEVAIN (${pb.hydration}% HYDRATION)`
        : `STEP 1 — MAKE ${pb.type.toUpperCase()} (${pb.hydration}% HYDRATION)`;
      document.getElementById('sheet-pref-title').textContent = label;
      document.getElementById('sheet-pref-instruction').textContent = pb.seedNote || '';
      document.getElementById('sheet-final-title').textContent = `STEP 2 — FINAL DOUGH (ADD YOUR READY ${pb.type.toUpperCase()})`;

      const prefItems = [
        { id: 'pref-flour', name: pb.flourName, pct: `${pb.flourPctOfTotal}%`, grams: pb.flourGrams, densityKey: pb.flourDensityKey },
        { id: 'pref-water', name: 'Water', pct: `${pb.waterPctOfTotal}%`, grams: pb.waterGrams, densityKey: 'water' }
      ];
      if (pb.yeastGrams && pb.yeastGrams > 0) {
        prefItems.push({
          id: 'pref-yeast',
          name: 'Instant Yeast',
          sub: 'Pinch for overnight fermentation',
          pct: 'pinch',
          grams: pb.yeastGrams,
          densityKey: 'yeast'
        });
      }
      prefRowsEl.innerHTML = prefItems.map((item) => buildLedgerRowHtml(item, unit)).join('');
    } else {
      prefSection.classList.add('hidden');
    }

    const finalItems = [];
    // Flours first — editable inline (flour type + %) so you can use whatever flour you have!
    calc.finalFlours.forEach((f, idx) => {
      const formulaFlour = activeFormula.flours[idx];
      if (f.grams > 0.05 || (formulaFlour && formulaFlour.pct >= 0)) {
        finalItems.push({
          id: `final-f-${idx}`,
          isFlour: true,
          flourIdx: idx,
          canRemoveFlour: activeFormula.flours.length > 1,
          formulaPct: formulaFlour ? Engine.roundTo(Number(formulaFlour.pct) || 0, 1) : 0,
          name: f.name,
          sub: showStep1Build ? 'Remaining flour' : '',
          pct: `${Engine.roundTo((f.grams / calc.scaling.totalFlourGrams) * 100, 1)}%`,
          grams: f.grams,
          densityKey: f.densityKey
        });
      }
    });

    // Water & Liquids
    calc.finalIngredients.filter((i) => i.role === 'water' || i.role === 'liquid' || i.role === 'egg').forEach((ing, idx) => {
      if (ing.grams > 0.05) {
        finalItems.push({
          id: `final-liq-${idx}`,
          name: ing.name,
          sub: (showStep1Build && ing.role === 'water') ? 'Remaining water' : '',
          pct: `${Engine.roundTo((ing.grams / calc.scaling.totalFlourGrams) * 100, 1)}%`,
          grams: ing.grams,
          densityKey: ing.densityKey
        });
      }
    });

    // Active Sourdough Starter or Ready Poolish/Biga
    if (pb) {
      finalItems.push({
        id: 'final-ripe-pref',
        name: isLevain && useActiveStarter ? 'Active Sourdough Starter' : `Ready ${capitalize(pb.type)}`,
        sub: isLevain && useActiveStarter ? `Fed & bubbly (${pb.hydration}% hydration)` : 'All from Step 1',
        pct: `${pb.pct}%`,
        grams: pb.totalGrams,
        densityKey: 'water'
      });
    }

    // Salt, Yeast, Fats, Sugars, Mix-ins
    calc.finalIngredients.forEach((ing, origIdx) => {
      if (ing.role === 'water' || ing.role === 'liquid' || ing.role === 'egg') return;
      if (ing.grams > 0.05) {
        finalItems.push({
          id: `final-oth-${origIdx}`,
          isMixin: ing.role === 'mixin',
          ingIdx: origIdx,
          formulaPct: Engine.roundTo(Number(activeFormula.ingredients[origIdx].pct) || 0, 1),
          name: ing.name,
          sub: ing.role === 'mixin' ? 'Fold in during stretch & folds or lamination' : '',
          pct: `${Engine.roundTo((ing.grams / calc.scaling.totalFlourGrams) * 100, 2)}%`,
          grams: ing.grams,
          densityKey: ing.densityKey
        });
      }
    });

    const finalRowsEl = document.getElementById('sheet-final-rows');
    finalRowsEl.innerHTML = finalItems.map((item) => buildLedgerRowHtml(item, unit)).join('');

    // Inline flour type swap (merges automatically if you pick the same flour as another row!)
    finalRowsEl.querySelectorAll('[data-inline-flour-select]').forEach((sel) => {
      sel.addEventListener('click', (e) => e.stopPropagation());
      sel.addEventListener('change', (e) => {
        e.stopPropagation();
        const idx = parseInt(sel.dataset.inlineFlourSelect, 10);
        const newKey = sel.value;
        const opt = FLOUR_DENSITY_OPTIONS.find((o) => o.value === newKey);
        const newName = opt ? (opt.label.endsWith('Flour') || opt.label === 'Tipo 00' || opt.label === 'Semolina' ? opt.label : `${opt.label} Flour`) : newKey;

        activeFormula.flours[idx].densityKey = newKey;
        activeFormula.flours[idx].name = newName;

        // Merge duplicate flours automatically (e.g., changing Whole Wheat -> Bread Flour merges to 100% Bread Flour!)
        const merged = [];
        for (const fl of activeFormula.flours) {
          const existing = merged.find((m) => m.densityKey === fl.densityKey);
          if (existing) {
            existing.pct = Engine.roundTo((Number(existing.pct) || 0) + (Number(fl.pct) || 0), 2);
          } else {
            merged.push({ ...fl });
          }
        }
        activeFormula.flours = Engine.normalizeFlours(merged);
        isModified = true;
        renderCalculator();
        showToast(`Switched flour to ${newName}`);
      });
    });

    // Inline one-click remove secondary flour -> auto-normalizes remaining flour(s) to 100%
    finalRowsEl.querySelectorAll('[data-inline-flour-remove]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeFormula.flours.length <= 1) return;
        const idx = parseInt(btn.dataset.inlineFlourRemove, 10);
        const removedName = activeFormula.flours[idx].name;
        activeFormula.flours.splice(idx, 1);
        activeFormula.flours = Engine.normalizeFlours(activeFormula.flours);
        isModified = true;
        renderCalculator();
        showToast(`Removed ${removedName} — remaining flour scaled to 100%`);
      });
    });

    // Inline flour percentage editor (auto-balances 2-flour blends to 100%, or normalizes 3+)
    finalRowsEl.querySelectorAll('[data-inline-flour-pct]').forEach((inp) => {
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('change', (e) => {
        e.stopPropagation();
        const idx = parseInt(inp.dataset.inlineFlourPct, 10);
        const val = Math.max(0, Math.min(100, Number(inp.value) || 0));
        if (activeFormula.flours.length === 2) {
          const otherIdx = idx === 0 ? 1 : 0;
          activeFormula.flours[idx].pct = val;
          activeFormula.flours[otherIdx].pct = Engine.roundTo(100 - val, 1);
        } else if (activeFormula.flours.length === 1) {
          activeFormula.flours[0].pct = 100;
        } else {
          activeFormula.flours[idx].pct = val;
          activeFormula.flours = Engine.normalizeFlours(activeFormula.flours);
        }
        isModified = true;
        renderCalculator();
      });
    });

    // Inline mix-in % editor and remove button
    finalRowsEl.querySelectorAll('[data-inline-mixin-pct]').forEach((inp) => {
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('change', (e) => {
        e.stopPropagation();
        const idx = parseInt(inp.dataset.inlineMixinPct, 10);
        activeFormula.ingredients[idx].pct = Math.max(0.1, Math.min(200, Number(inp.value) || 1));
        isModified = true;
        renderCalculator();
      });
    });

    finalRowsEl.querySelectorAll('[data-inline-mixin-remove]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.inlineMixinRemove, 10);
        const removed = activeFormula.ingredients[idx].name;
        activeFormula.ingredients.splice(idx, 1);
        isModified = true;
        renderCalculator();
        showToast(`Removed ${removed}`);
      });
    });

    document.querySelectorAll('.ledger-row').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.dataset.sheetId;
        if (checkedSheetIds.has(id)) checkedSheetIds.delete(id);
        else checkedSheetIds.add(id);
        row.classList.toggle('checked', checkedSheetIds.has(id));
      });
    });
  }

  function buildLedgerRowHtml(item, unit) {
    const isChecked = checkedSheetIds.has(item.id);
    let nameHtml = `<span class="ledger-name">${escapeHtml(item.name)}</span>`;
    let pctHtml = `<span class="ledger-pct">${item.pct}</span>`;

    if (item.isFlour) {
      const hasCurrent = FLOUR_DENSITY_OPTIONS.some((o) => o.value === item.densityKey);
      const opts = FLOUR_DENSITY_OPTIONS.map((o) => {
        const displayLabel = (o.label.endsWith('Flour') || o.label === 'Tipo 00' || o.label === 'Semolina')
          ? o.label
          : `${o.label} Flour`;
        return `<option value="${o.value}" ${item.densityKey === o.value ? 'selected' : ''}>${escapeHtml(displayLabel)}</option>`;
      }).join('');
      const customOpt = hasCurrent ? '' : `<option value="${escapeAttr(item.densityKey || 'bread_flour')}" selected>${escapeHtml(item.name)}</option>`;
      const removeBtn = item.canRemoveFlour
        ? `<button type="button" class="ledger-remove-flour" data-inline-flour-remove="${item.flourIdx}" title="Remove this flour and use 100% of the other flour">remove</button>`
        : '';
      nameHtml = `
        <select class="ledger-flour-select" data-inline-flour-select="${item.flourIdx}" title="Swap flour type based on what you have">
          ${customOpt}${opts}
        </select>
      `;
      pctHtml = item.canRemoveFlour
        ? `<span class="ledger-pct-editor">
             <input type="number" class="ledger-pct-input" data-inline-flour-pct="${item.flourIdx}" min="0" max="100" step="5" value="${item.formulaPct}" title="Edit flour % (auto-balances to 100%)" />%
           </span>
           ${removeBtn}`
        : `<span class="ledger-pct">${item.pct}</span>`;
    } else if (item.isMixin) {
      pctHtml = `
        <span class="ledger-pct-editor">
          <input type="number" class="ledger-pct-input" data-inline-mixin-pct="${item.ingIdx}" min="0.1" max="200" step="1" value="${item.formulaPct}" title="Edit mix-in %" />%
        </span>
        <button type="button" class="ledger-remove-flour" data-inline-mixin-remove="${item.ingIdx}" title="Remove mix-in">remove</button>
      `;
    }

    return `
      <div class="ledger-row ${isChecked ? 'checked' : ''}" data-sheet-id="${item.id}" title="Tap to check off">
        <div class="ledger-row-left">
          <div class="ledger-name-line">
            ${nameHtml}
            ${pctHtml}
          </div>
          ${item.sub ? `<span class="ledger-sub">${escapeHtml(item.sub)}</span>` : ''}
        </div>
        <div class="ledger-amount">${formatBigAmountHtml(item.grams, unit, item.densityKey)}</div>
      </div>
    `;
  }

  // ==================== FORMULA EDITOR DRAWER ====================
  function renderFormulaEditor(calc, unit) {
    const flourList = document.getElementById('flour-list');
    flourList.innerHTML = activeFormula.flours.map((f, idx) => {
      const calcF = calc.totalFlours[idx] || { grams: 0 };
      const opts = FLOUR_DENSITY_OPTIONS.map((o) =>
        `<option value="${o.value}" ${f.densityKey === o.value ? 'selected' : ''}>${o.label}</option>`
      ).join('');
      return `
        <div class="ing-row flour-row">
          <input type="text" data-flour-field="name" data-idx="${idx}" value="${escapeAttr(f.name)}" placeholder="Flour name" />
          <select data-flour-field="densityKey" data-idx="${idx}">${opts}</select>
          <div class="pct-input-wrap">
            <input type="number" data-flour-field="pct" data-idx="${idx}" min="0" max="100" step="1" value="${f.pct}" />
            <span>%</span>
          </div>
          <div class="ing-weight-preview">${Engine.formatWeight(calcF.grams, unit, f.densityKey)}</div>
          <button class="btn-icon-del" data-del-flour="${idx}" ${activeFormula.flours.length <= 1 ? 'disabled' : ''}>✕</button>
        </div>
      `;
    }).join('');

    const rawFlourSum = activeFormula.flours.reduce((s, f) => s + (Number(f.pct) || 0), 0);
    const sumBar = document.getElementById('flour-sum-bar');
    if (Math.abs(rawFlourSum - 100) > 0.1) {
      document.getElementById('flour-sum-text').textContent = `Flours sum to ${Engine.roundTo(rawFlourSum, 1)}% (auto-normalized to 100%).`;
      sumBar.classList.remove('hidden');
    } else {
      sumBar.classList.add('hidden');
    }

    const pref = activeFormula.preferment || { type: 'none', pct: 0, hydration: 100 };
    document.getElementById('pref-type').value = pref.type || 'none';
    const showPref = pref.type && pref.type !== 'none';
    document.getElementById('pref-pct-wrap').classList.toggle('hidden', !showPref);
    document.getElementById('pref-hyd-wrap').classList.toggle('hidden', !showPref);
    if (showPref) {
      document.getElementById('pref-pct').value = pref.pct || 20;
      document.getElementById('pref-pct-val').textContent = `${pref.pct || 20}%`;
      document.getElementById('pref-hyd').value = pref.hydration || 100;
      document.getElementById('pref-hyd-val').textContent = `${pref.hydration || 100}%`;
    }
    const seedNoteEl = document.getElementById('pref-seed-note');
    if (calc.prefermentBuild && calc.prefermentBuild.seedNote) {
      seedNoteEl.textContent = calc.prefermentBuild.seedNote;
      seedNoteEl.classList.remove('hidden');
    } else {
      seedNoteEl.classList.add('hidden');
    }

    const ingList = document.getElementById('ingredient-list');
    ingList.innerHTML = activeFormula.ingredients.map((ing, idx) => {
      const calcI = calc.totalIngredients[idx] || { grams: 0 };
      const roleOpts = ROLE_OPTIONS.map((r) =>
        `<option value="${r.value}" ${ing.role === r.value ? 'selected' : ''}>${r.label}</option>`
      ).join('');
      return `
        <div class="ing-row">
          <input type="text" data-ing-field="name" data-idx="${idx}" value="${escapeAttr(ing.name)}" placeholder="Ingredient" />
          <select data-ing-field="role" data-idx="${idx}">${roleOpts}</select>
          <div class="pct-input-wrap">
            <input type="number" data-ing-field="pct" data-idx="${idx}" min="0" max="300" step="0.1" value="${ing.pct}" />
            <span>%</span>
          </div>
          <div class="ing-weight-preview">${Engine.formatWeight(calcI.grams, unit, ing.densityKey)}</div>
          <button class="btn-icon-del" data-del-ing="${idx}">✕</button>
        </div>
      `;
    }).join('');

    bindIngredientEditorEvents();
  }

  function bindIngredientEditorEvents() {
    document.querySelectorAll('[data-flour-field]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = parseInt(el.dataset.idx, 10);
        const field = el.dataset.flourField;
        activeFormula.flours[idx][field] = field === 'pct' ? Math.max(0, Number(el.value) || 0) : el.value;
        isModified = true;
        renderCalculator();
      });
    });

    document.querySelectorAll('[data-del-flour]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeFormula.flours.length <= 1) return;
        activeFormula.flours.splice(parseInt(btn.dataset.delFlour, 10), 1);
        isModified = true;
        renderCalculator();
      });
    });

    document.querySelectorAll('[data-ing-field]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = parseInt(el.dataset.idx, 10);
        const field = el.dataset.ingField;
        if (field === 'pct') {
          activeFormula.ingredients[idx].pct = Math.max(0, Number(el.value) || 0);
        } else if (field === 'role') {
          activeFormula.ingredients[idx].role = el.value;
          activeFormula.ingredients[idx].densityKey = ROLE_TO_DENSITY[el.value] || 'mixin';
          delete activeFormula.ingredients[idx].waterFactor;
        } else {
          activeFormula.ingredients[idx][field] = el.value;
        }
        isModified = true;
        renderCalculator();
      });
    });

    document.querySelectorAll('[data-del-ing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFormula.ingredients.splice(parseInt(btn.dataset.delIng, 10), 1);
        isModified = true;
        renderCalculator();
      });
    });
  }

  // ==================== INLINE STEP-BY-STEP INSTRUCTIONS ====================
  function renderInstructions(calc) {
    const listEl = document.getElementById('recipe-instructions-list');
    if (!listEl || !activeFormula) return;

    const pb = calc.prefermentBuild;
    const isLevain = pb && pb.type === 'levain';
    const mixins = (activeFormula.ingredients || []).filter((i) => i.role === 'mixin');
    const mixinBannerHtml = mixins.length > 0
      ? `<div class="mixin-instr-note"><strong>When to add mix-ins (${escapeHtml(mixins.map((m) => m.name).join(', '))}):</strong> Gently fold or laminate them into the dough during your 2nd stretch-and-fold (or right after kneading comes together) so they don't tear the gluten early.</div>`
      : '';

    const visibleSteps = (activeFormula.timeline || []).map((st) => {
      if (st.type === 'preferment' && isLevain && useActiveStarter) {
        return {
          ...st,
          name: 'Scoop Active Sourdough Starter',
          durationMin: 5,
          notes: `Use ${Math.round(pb.totalGrams)}g of your fed, bubbly active starter straight from the jar.`
        };
      }
      return st;
    });

    listEl.innerHTML = mixinBannerHtml + visibleSteps.map((st, idx) => {
      const { key, state } = getOrInitTimer(st);
      const displaySec = state.running && state.endTs
        ? Math.max(0, Math.ceil((state.endTs - Date.now()) / 1000))
        : state.remainingSec;

      return `
        <div class="instr-step ${state.done ? 'instr-done' : ''}">
          <button class="instr-num" data-instr-done="${escapeAttr(key)}" title="Mark step done">
            ${state.done ? '✓' : idx + 1}
          </button>
          <div>
            <div class="instr-title-row">
              <span class="instr-title">${escapeHtml(st.name)}</span>
              <span class="instr-dur-badge">${Engine.formatDuration(st.durationMin)}</span>
            </div>
            <p class="instr-text">${escapeHtml(st.notes || '')}</p>
          </div>
          <button class="instr-timer-btn ${state.running ? 'running' : ''}" data-instr-timer="${escapeAttr(key)}">
            ${state.running ? `⏸ ${formatTimerClock(displaySec)}` : '▶ Timer'}
          </button>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-instr-done]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = timers[btn.dataset.instrDone];
        if (!t) return;
        t.done = !t.done;
        if (t.done) { t.running = false; t.endTs = null; }
        saveTimersToStorage();
        renderInstructions(Engine.calculateFormula(activeFormula, scaling));
        renderTimeline();
        updateActiveTimerHUD();
      });
    });

    listEl.querySelectorAll('[data-instr-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.instrTimer;
        const t = timers[key];
        if (!t) return;
        if (t.running) {
          t.remainingSec = Math.max(0, Math.ceil((t.endTs - Date.now()) / 1000));
          t.running = false;
          t.endTs = null;
        } else {
          if (t.remainingSec <= 0) t.remainingSec = t.totalSec;
          t.running = true;
          t.done = false;
          t.endTs = Date.now() + t.remainingSec * 1000;
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
          showToast('Timer started');
        }
        saveTimersToStorage();
        renderInstructions(Engine.calculateFormula(activeFormula, scaling));
        renderTimeline();
        updateActiveTimerHUD();
      });
    });
  }

  // ==================== TIMELINE & TIMERS ====================
  function loadTimersFromStorage() {
    try { timers = JSON.parse(localStorage.getItem(TIMER_STORAGE_KEY)) || {}; }
    catch (e) { timers = {}; }
  }

  function saveTimersToStorage() {
    try { localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timers)); } catch (e) {}
  }

  function getStepTimerKey(stepId) {
    return `${activeFormula ? activeFormula.id : 'default'}::${stepId}`;
  }

  function getOrInitTimer(step) {
    const key = getStepTimerKey(step.id);
    const totalSec = Math.max(60, (Number(step.durationMin) || 1) * 60);
    if (!timers[key]) {
      timers[key] = { remainingSec: totalSec, totalSec, running: false, endTs: null, done: false };
    }
    return { key, state: timers[key] };
  }

  function renderTimeline() {
    if (!activeFormula) return;
    const ambF = serverState.preferences.ambientTempF || 72;
    const sched = Engine.calculateSchedule(activeFormula.timeline || [], scheduleMode, scheduleTime, ambF);

    document.getElementById('timeline-total-dur').textContent = `TOTAL: ${sched.totalHoursLabel.toUpperCase()}`;
    document.getElementById('timeline-window').textContent = `${sched.startTimeLabel} → ${sched.endTimeLabel}`;
    document.getElementById('temp-guidance-banner').textContent = sched.tempGuidance;

    const container = document.getElementById('timeline-steps-list');
    container.innerHTML = sched.steps.map((st, idx) => {
      const { key, state } = getOrInitTimer(st);
      const displaySec = state.running && state.endTs
        ? Math.max(0, Math.ceil((state.endTs - Date.now()) / 1000))
        : state.remainingSec;

      const dayTag = st.dayOffset > 0 ? `<span class="step-day-tag">DAY +${st.dayOffset}</span>` : '';
      return `
        <div class="timeline-step ${state.done ? 'step-done' : ''}">
          <div class="step-clock">
            <strong>${st.startTime}</strong>
            <span class="muted">to ${st.endTime}</span>
            ${dayTag}
          </div>
          <div>
            <div class="step-body-top">
              <input type="text" data-step-field="name" data-idx="${idx}" value="${escapeAttr(st.name)}" />
              <input type="number" class="step-dur-input" data-step-field="durationMin" data-idx="${idx}" min="1" max="4320" value="${st.durationMin}" />
              <span class="muted">min</span>
              <button class="btn-icon-del" data-del-step="${idx}">✕</button>
            </div>
            <input type="text" data-step-field="notes" data-idx="${idx}" value="${escapeAttr(st.notes || '')}" placeholder="Notes..." />
          </div>
          <div class="step-timer-box">
            <div class="timer-readout" data-readout="${escapeAttr(key)}">${formatTimerClock(displaySec)}</div>
            <div class="timer-controls">
              <button class="btn-outline btn-xs" data-timer-action="toggle" data-key="${escapeAttr(key)}">
                ${state.running ? 'Pause' : 'Start'}
              </button>
              <button class="btn-outline btn-xs" data-timer-action="plus5" data-key="${escapeAttr(key)}">+5m</button>
              <button class="btn-outline btn-xs" data-timer-action="reset" data-key="${escapeAttr(key)}" data-dur="${st.durationMin}">↺</button>
              <button class="btn-outline btn-xs" data-timer-action="done" data-key="${escapeAttr(key)}">${state.done ? '✓' : 'Done'}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-step-field]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = parseInt(el.dataset.idx, 10);
        const field = el.dataset.stepField;
        const step = activeFormula.timeline[idx];
        if (field === 'durationMin') {
          step.durationMin = Math.max(1, Number(el.value) || 1);
          const key = getStepTimerKey(step.id);
          if (timers[key] && !timers[key].running) {
            timers[key].remainingSec = step.durationMin * 60;
            timers[key].totalSec = step.durationMin * 60;
            saveTimersToStorage();
          }
        } else {
          step[field] = el.value;
        }
        isModified = true;
        renderTimeline();
        renderInstructions(Engine.calculateFormula(activeFormula, scaling));
      });
    });

    container.querySelectorAll('[data-del-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFormula.timeline.splice(parseInt(btn.dataset.delStep, 10), 1);
        isModified = true;
        renderTimeline();
        renderInstructions(Engine.calculateFormula(activeFormula, scaling));
      });
    });

    container.querySelectorAll('[data-timer-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        const action = btn.dataset.timerAction;
        const t = timers[key];
        if (!t) return;
        if (action === 'toggle') {
          if (t.running) {
            t.remainingSec = Math.max(0, Math.ceil((t.endTs - Date.now()) / 1000));
            t.running = false;
            t.endTs = null;
          } else {
            if (t.remainingSec <= 0) t.remainingSec = t.totalSec;
            t.running = true;
            t.done = false;
            t.endTs = Date.now() + t.remainingSec * 1000;
          }
        } else if (action === 'plus5') {
          if (t.running && t.endTs) t.endTs += 300 * 1000;
          else t.remainingSec += 300;
        } else if (action === 'reset') {
          const durMin = Math.max(1, Number(btn.dataset.dur) || 1);
          t.running = false; t.done = false; t.endTs = null;
          t.totalSec = durMin * 60; t.remainingSec = durMin * 60;
        } else if (action === 'done') {
          t.done = !t.done;
          if (t.done) { t.running = false; t.endTs = null; }
        }
        saveTimersToStorage();
        renderTimeline();
        renderInstructions(Engine.calculateFormula(activeFormula, scaling));
        updateActiveTimerHUD();
      });
    });

    updateActiveTimerHUD();
  }

  function tickTimers() {
    let anyChanged = false;
    const now = Date.now();
    for (const key of Object.keys(timers)) {
      const t = timers[key];
      if (!t.running || !t.endTs) continue;
      const rem = Math.ceil((t.endTs - now) / 1000);
      if (rem <= 0) {
        t.remainingSec = 0; t.running = false; t.endTs = null; t.done = true;
        anyChanged = true;
        playChime();
        showToast('Dough timer complete!');
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('DoughCraft Timer Complete!');
        }
      } else {
        t.remainingSec = rem;
        const readout = document.querySelector(`[data-readout="${CSS.escape(key)}"]`);
        if (readout) readout.textContent = formatTimerClock(rem);
        const instrBtn = document.querySelector(`[data-instr-timer="${CSS.escape(key)}"]`);
        if (instrBtn) instrBtn.textContent = `⏸ ${formatTimerClock(rem)}`;
      }
    }
    if (anyChanged) {
      saveTimersToStorage();
      renderTimeline();
      if (activeFormula) renderInstructions(Engine.calculateFormula(activeFormula, scaling));
    }
    updateActiveTimerHUD();
  }

  function updateActiveTimerHUD() {
    const runningList = Object.values(timers).filter((t) => t.running && t.endTs);
    const pill = document.getElementById('active-timer-pill');
    const badge = document.getElementById('nav-timer-badge');
    if (runningList.length > 0) {
      runningList.sort((a, b) => a.endTs - b.endTs);
      const soonestSec = Math.max(0, Math.ceil((runningList[0].endTs - Date.now()) / 1000));
      document.getElementById('active-timer-pill-text').textContent =
        `${formatTimerClock(soonestSec)}${runningList.length > 1 ? ` (+${runningList.length - 1})` : ''}`;
      pill.classList.remove('hidden');
      badge.textContent = String(runningList.length);
      badge.classList.remove('hidden');
    } else {
      pill.classList.add('hidden');
      badge.classList.add('hidden');
    }
  }

  // ==================== CUSTOM FORMULAS & BAKER'S LOG ====================
  function renderCustomRecipes() {
    const grid = document.getElementById('custom-recipes-grid');
    document.getElementById('nav-custom-badge').textContent = String(serverState.customRecipes.length);

    if (serverState.customRecipes.length === 0) {
      grid.innerHTML = `<div class="muted">No saved formulas yet. Customize any dough and click Save Formula.</div>`;
      return;
    }

    grid.innerHTML = serverState.customRecipes.map((r) => {
      const calc = Engine.calculateFormula(r, r.defaultScaling || { mode: 'flourWeight', flourWeight: 500 });
      return `
        <div class="formula-card">
          <div>
            <span class="mono-label accent-label">${getCategoryLabel(r.category)}</span>
            <h3 style="margin-bottom:4px;">${escapeHtml(r.name)}</h3>
            <p class="muted">${escapeHtml(r.description || '')}</p>
            <div class="log-chips" style="margin-top:10px;">
              <span>HYD ${calc.metrics.effectiveHydrationPct}%</span>
              <span>SALT ${calc.metrics.saltPct}%</span>
              <span>${formatTemp(r.ovenTempF || 450)}</span>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn-solid btn-xs" data-load-custom="${r.id}">Load</button>
            <button class="btn-outline btn-xs" data-rename-custom="${r.id}">Rename</button>
            <button class="btn-danger-outline btn-xs" data-del-custom="${r.id}">Delete</button>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-load-custom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = serverState.customRecipes.find((r) => r.id === btn.dataset.loadCustom);
        if (found) {
          activeCategory = 'custom';
          selectFormula(found);
          switchTab('calculator');
        }
      });
    });

    grid.querySelectorAll('[data-rename-custom]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const found = serverState.customRecipes.find((r) => r.id === btn.dataset.renameCustom);
        if (!found) return;
        const nextName = prompt('Rename formula:', found.name);
        if (!nextName || !nextName.trim() || nextName.trim() === found.name) return;
        const updated = { ...clone(found), name: nextName.trim() };
        const res = await apiJson('/api/recipes', { method: 'POST', body: JSON.stringify(updated) });
        serverState.customRecipes = res.customRecipes;
        if (activeFormula && activeFormula.id === found.id) {
          activeFormula.name = res.recipe.name;
        }
        renderAll();
        showToast(`Renamed to "${res.recipe.name}"`);
      });
    });

    grid.querySelectorAll('[data-del-custom]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this saved formula?')) return;
        const res = await apiJson(`/api/recipes/${encodeURIComponent(btn.dataset.delCustom)}`, { method: 'DELETE' });
        serverState.customRecipes = res.customRecipes;
        renderAll();
        showToast('Formula deleted');
      });
    });
  }

  function renderBakersLog() {
    const listEl = document.getElementById('bakers-log-list');
    document.getElementById('nav-log-badge').textContent = String(serverState.bakerLogs.length);

    const q = (document.getElementById('log-search').value || '').toLowerCase().trim();
    const cat = document.getElementById('log-cat-filter').value;

    const filtered = serverState.bakerLogs.filter((l) => {
      if (cat !== 'all' && l.category !== cat) return false;
      if (q) {
        const hay = `${l.recipeName} ${l.flourBrand || ''} ${l.notes || ''} ${l.ovenSetup || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="muted">No bake logs found.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((l) => {
      const stars = '★'.repeat(l.rating || 5) + '☆'.repeat(5 - (l.rating || 5));
      return `
        <div class="log-card">
          <div class="log-card-top">
            <div>
              <span class="mono-label">${escapeHtml(l.date)} • ${getCategoryLabel(l.category)}</span>
              <h3>${escapeHtml(l.recipeName)}</h3>
              <div class="log-stars">${stars}</div>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn-outline btn-xs" data-edit-log="${l.id}">Edit</button>
              <button class="btn-danger-outline btn-xs" data-del-log="${l.id}">Delete</button>
            </div>
          </div>
          <div class="log-chips">
            ${l.hydrationPct ? `<span>HYD ${l.hydrationPct}%</span>` : ''}
            ${l.totalDoughGrams ? `<span>${l.totalDoughGrams}G</span>` : ''}
            ${l.ambientTempF ? `<span>ROOM ${formatTemp(l.ambientTempF)}</span>` : ''}
            ${l.doughTempF ? `<span>DOUGH ${formatTemp(l.doughTempF)}</span>` : ''}
            ${l.ovenSetup ? `<span>${escapeHtml(l.ovenSetup)}</span>` : ''}
          </div>
          ${l.flourBrand ? `<p style="font-size:0.86rem;"><strong>Flours:</strong> ${escapeHtml(l.flourBrand)}</p>` : ''}
          ${l.notes ? `<p class="muted">${escapeHtml(l.notes)}</p>` : ''}
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-edit-log]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = serverState.bakerLogs.find((x) => x.id === btn.dataset.editLog);
        if (found) openLogModal(found);
      });
    });

    listEl.querySelectorAll('[data-del-log]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this bake log?')) return;
        const res = await apiJson(`/api/logs/${encodeURIComponent(btn.dataset.delLog)}`, { method: 'DELETE' });
        serverState.bakerLogs = res.bakerLogs;
        renderBakersLog();
        showToast('Bake log deleted');
      });
    });
  }

  function renderAll() {
    renderCategoryBar();
    renderPresetStrip();
    renderCalculator();
    renderTimeline();
    renderCustomRecipes();
    renderBakersLog();
  }

  // ==================== MODALS & EVENTS ====================
  function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
  }

  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

  function openSaveFormulaModal() {
    document.getElementById('save-formula-id').value = activeFormula.isCustom ? activeFormula.id : '';
    document.getElementById('save-formula-name').value = activeFormula.isCustom ? activeFormula.name : `${activeFormula.name} (Custom)`;
    document.getElementById('save-formula-cat').value = activeFormula.category || 'lean';
    document.getElementById('save-formula-oven').value = activeFormula.ovenTempF || 475;
    document.getElementById('save-formula-surface').value = activeFormula.bakeSurface || '';
    document.getElementById('save-formula-desc').value = activeFormula.description || '';
    openModal('modal-save-formula');
  }

  function openLogModal(existingLog = null, prefillFromCalc = false) {
    document.getElementById('modal-log-title').textContent = existingLog ? 'EDIT BAKE LOG' : 'LOG A BAKE';
    const today = new Date().toISOString().slice(0, 10);
    if (existingLog) {
      document.getElementById('log-id').value = existingLog.id;
      document.getElementById('log-date').value = existingLog.date || today;
      document.getElementById('log-category').value = existingLog.category || 'lean';
      document.getElementById('log-recipe-name').value = existingLog.recipeName || '';
      document.getElementById('log-hydration').value = existingLog.hydrationPct || '';
      document.getElementById('log-total-weight').value = existingLog.totalDoughGrams || '';
      document.getElementById('log-rating').value = String(existingLog.rating || 5);
      document.getElementById('log-ambient-temp').value = existingLog.ambientTempF || 72;
      document.getElementById('log-dough-temp').value = existingLog.doughTempF || '';
      document.getElementById('log-flour-brand').value = existingLog.flourBrand || '';
      document.getElementById('log-oven-setup').value = existingLog.ovenSetup || '';
      document.getElementById('log-notes').value = existingLog.notes || '';
    } else if (prefillFromCalc && activeFormula) {
      const calc = Engine.calculateFormula(activeFormula, scaling);
      document.getElementById('log-id').value = '';
      document.getElementById('log-date').value = today;
      document.getElementById('log-category').value = activeFormula.category || 'lean';
      document.getElementById('log-recipe-name').value = activeFormula.name;
      document.getElementById('log-hydration').value = calc.metrics.effectiveHydrationPct;
      document.getElementById('log-total-weight').value = Math.round(calc.scaling.totalDoughGrams);
      document.getElementById('log-rating').value = '5';
      document.getElementById('log-ambient-temp').value = serverState.preferences.ambientTempF || 72;
      document.getElementById('log-dough-temp').value = '';
      document.getElementById('log-flour-brand').value = activeFormula.flours.map((f) => f.name).join(' + ');
      document.getElementById('log-oven-setup').value = `${activeFormula.bakeSurface || 'Oven'} @ ${activeFormula.ovenTempF || 450}°F`;
      document.getElementById('log-notes').value = '';
    } else {
      document.getElementById('form-log-bake').reset();
      document.getElementById('log-id').value = '';
      document.getElementById('log-date').value = today;
      document.getElementById('log-ambient-temp').value = serverState.preferences.ambientTempF || 72;
    }
    openModal('modal-log-bake');
  }

  async function openDataModal() {
    openModal('modal-data');
    const netList = document.getElementById('network-links-list');
    try {
      const net = await apiJson('/api/network');
      const rows = [
        { label: 'Localhost', url: net.localUrl },
        { label: 'Home Wi-Fi LAN', url: net.lanUrl },
        { label: 'Tailscale', url: net.tailscaleUrl },
        { label: 'Host URL', url: net.hostUrl }
      ].filter((r) => Boolean(r.url));
      netList.innerHTML = rows.map((r) => `
        <div class="net-row">
          <span class="muted">${r.label}</span>
          <a href="${r.url}" target="_blank" rel="noopener">${r.url}</a>
        </div>
      `).join('');
    } catch (e) {
      netList.innerHTML = `<div class="muted">Could not fetch network info.</div>`;
    }
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.getElementById('active-timer-pill').addEventListener('click', () => switchTab('timeline'));
    document.getElementById('btn-goto-timeline').addEventListener('click', () => switchTab('timeline'));
    document.getElementById('btn-open-full-schedule').addEventListener('click', () => switchTab('timeline'));

    document.getElementById('btn-temp-toggle').addEventListener('click', () => {
      serverState.preferences.tempUnit = serverState.preferences.tempUnit === 'F' ? 'C' : 'F';
      syncPreferencesUI();
      renderAll();
      persistPreferences();
    });

    document.querySelectorAll('#unit-toggle .micro-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        serverState.preferences.unit = btn.dataset.unit;
        syncPreferencesUI();
        renderCalculator();
        persistPreferences();
      });
    });

    document.querySelectorAll('#scale-mode-toggle .micro-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        scaling.mode = btn.dataset.mode;
        syncScalingInputs();
        renderCalculator();
      });
    });

    document.getElementById('input-ball-count').addEventListener('input', (e) => {
      scaling.ballCount = Math.max(1, Number(e.target.value) || 1);
      renderCalculator();
    });
    document.getElementById('input-ball-weight').addEventListener('input', (e) => {
      scaling.ballWeight = Math.max(10, Number(e.target.value) || 10);
      renderCalculator();
    });
    document.getElementById('input-total-weight').addEventListener('input', (e) => {
      scaling.totalWeight = Math.max(50, Number(e.target.value) || 50);
      renderCalculator();
    });
    document.getElementById('input-flour-weight').addEventListener('input', (e) => {
      scaling.flourWeight = Math.max(50, Number(e.target.value) || 50);
      renderCalculator();
    });

    document.querySelectorAll('.big-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.step;
        const delta = Number(btn.dataset.delta);
        const min = key === 'ballCount' ? 1 : 20;
        scaling[key] = Math.max(min, (Number(scaling[key]) || min) + delta);
        syncScalingInputs();
        renderCalculator();
      });
    });

    // Main Hydration Slider -> adjusts primary liquid so displayed effective hydration hits exact slider target!
    document.getElementById('main-hydration-slider').addEventListener('input', (e) => {
      const liq = getPrimaryLiquidIngredient();
      if (!liq) return;
      const targetEffHyd = Number(e.target.value);
      const currentCalc = Engine.calculateFormula(activeFormula, scaling);
      const currentEffHyd = currentCalc.metrics.effectiveHydrationPct;
      const wf = liq.waterFactor !== undefined
        ? Number(liq.waterFactor)
        : (Engine.WATER_FACTORS[liq.densityKey] || 1.0);
      const deltaLiqPct = (targetEffHyd - currentEffHyd) / (wf || 1.0);
      liq.pct = Math.max(0, Engine.roundTo((Number(liq.pct) || 0) + deltaLiqPct, 1));
      isModified = true;
      renderCalculator();
    });

    document.getElementById('chk-active-starter').addEventListener('change', (e) => {
      useActiveStarter = e.target.checked;
      renderCalculator();
    });

    document.getElementById('btn-clear-checks').addEventListener('click', () => {
      checkedSheetIds.clear();
      renderCalculator();
    });

    // Inline Quick Add Ingredient / Mix-In Drawer
    const quickAddDrawer = document.getElementById('quick-add-drawer');
    document.getElementById('btn-toggle-quick-add').addEventListener('click', () => {
      quickAddDrawer.classList.toggle('hidden');
      if (!quickAddDrawer.classList.contains('hidden')) {
        document.getElementById('quick-ing-name').focus();
      }
    });
    document.getElementById('btn-close-quick-add').addEventListener('click', () => {
      quickAddDrawer.classList.add('hidden');
    });

    function addQuickMixin(name, pct) {
      activeFormula.ingredients.push({
        id: `i-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: name.trim(),
        pct: Math.max(0.1, Number(pct) || 10),
        role: 'mixin',
        densityKey: 'mixin'
      });
      isModified = true;
      renderCalculator();
      showToast(`Added ${name} (${pct}%)`);
    }

    document.querySelectorAll('[data-quick-mixin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        addQuickMixin(btn.dataset.quickMixin, Number(btn.dataset.pct));
      });
    });

    document.getElementById('form-quick-add-ing').addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('quick-ing-name');
      const pctEl = document.getElementById('quick-ing-pct');
      if (!nameEl.value.trim()) return;
      addQuickMixin(nameEl.value, pctEl.value);
      nameEl.value = '';
      nameEl.focus();
    });

    // Pricing drawer toggle & live inputs
    const pricingPanel = document.getElementById('pricing-panel');
    const togglePricingBtn = document.getElementById('btn-toggle-pricing');
    function setPricingOpen(open) {
      isPricingOpen = open;
      pricingPanel.classList.toggle('hidden', !isPricingOpen);
      togglePricingBtn.textContent = isPricingOpen ? 'Hide Pricing' : 'Pricing / What to Charge';
    }
    togglePricingBtn.addEventListener('click', () => setPricingOpen(!isPricingOpen));
    document.getElementById('btn-close-pricing').addEventListener('click', () => setPricingOpen(false));

    function updatePricingPrefs() {
      serverState.preferences.pricing = {
        handsOnMinutes: Math.max(0, Number(document.getElementById('input-price-handson').value) || 0),
        hourlyRate: Math.max(0, Number(document.getElementById('input-price-rate').value) || 0),
        packagingCost: Math.max(0, Number(document.getElementById('input-price-pack').value) || 0)
      };
      renderCalculator();
      persistPreferences();
    }
    document.getElementById('input-price-handson').addEventListener('input', updatePricingPrefs);
    document.getElementById('input-price-rate').addEventListener('input', updatePricingPrefs);
    document.getElementById('input-price-pack').addEventListener('input', updatePricingPrefs);

    // Editor drawer toggle
    const editorPanel = document.getElementById('formula-editor-panel');
    const toggleEditorBtn = document.getElementById('btn-toggle-editor');
    function setEditorOpen(open) {
      isEditorOpen = open;
      editorPanel.classList.toggle('hidden', !isEditorOpen);
      toggleEditorBtn.textContent = isEditorOpen ? 'Hide Editor' : 'Customize Formula / Poolish';
    }
    toggleEditorBtn.addEventListener('click', () => setEditorOpen(!isEditorOpen));
    document.getElementById('btn-close-editor').addEventListener('click', () => setEditorOpen(false));

    document.getElementById('btn-add-flour').addEventListener('click', () => {
      activeFormula.flours.push({ id: `f-${Date.now()}`, name: 'Whole Wheat Flour', pct: 10, densityKey: 'whole_wheat' });
      isModified = true;
      renderCalculator();
    });

    document.getElementById('btn-normalize-flours').addEventListener('click', () => {
      activeFormula.flours = Engine.normalizeFlours(activeFormula.flours);
      isModified = true;
      renderCalculator();
    });

    document.getElementById('btn-add-ingredient').addEventListener('click', () => {
      activeFormula.ingredients.push({ id: `i-${Date.now()}`, name: 'Olive Oil', pct: 2.0, role: 'fat', densityKey: 'olive_oil' });
      isModified = true;
      renderCalculator();
    });

    document.getElementById('pref-type').addEventListener('change', (e) => {
      const type = e.target.value;
      const defaultHyd = type === 'biga' ? 55 : 100;
      const defaultPct = type === 'none' ? 0 : (activeFormula.preferment.pct || 20);
      activeFormula.preferment = { type, pct: defaultPct, hydration: defaultHyd };
      isModified = true;
      renderCalculator();
    });
    document.getElementById('pref-pct').addEventListener('input', (e) => {
      activeFormula.preferment.pct = Number(e.target.value);
      isModified = true;
      renderCalculator();
    });
    document.getElementById('pref-hyd').addEventListener('input', (e) => {
      activeFormula.preferment.hydration = Number(e.target.value);
      isModified = true;
      renderCalculator();
    });

    // Timeline controls
    document.querySelectorAll('#schedule-mode-toggle .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        scheduleMode = btn.dataset.sched;
        document.querySelectorAll('#schedule-mode-toggle .seg-btn').forEach((b) =>
          b.classList.toggle('active', b.dataset.sched === scheduleMode)
        );
        renderTimeline();
      });
    });

    document.getElementById('schedule-time-input').addEventListener('change', (e) => {
      scheduleTime = e.target.value || '08:00';
      renderTimeline();
    });

    document.getElementById('ambient-temp-input').addEventListener('change', (e) => {
      const val = Number(e.target.value) || 72;
      serverState.preferences.ambientTempF = serverState.preferences.tempUnit === 'C' ? Engine.cToF(val) : val;
      persistPreferences();
      renderTimeline();
    });

    document.getElementById('btn-add-step').addEventListener('click', () => {
      if (!activeFormula.timeline) activeFormula.timeline = [];
      activeFormula.timeline.push({ id: `t-${Date.now()}`, name: 'Stretch & Fold', durationMin: 30, type: 'bulk', notes: '' });
      isModified = true;
      renderTimeline();
      renderInstructions(Engine.calculateFormula(activeFormula, scaling));
    });

    document.getElementById('btn-test-chime').addEventListener('click', () => {
      playChime();
      showToast('Timer chime ready');
    });

    // Modals
    document.getElementById('btn-save-custom').addEventListener('click', openSaveFormulaModal);
    document.getElementById('btn-rename-active').addEventListener('click', async () => {
      if (!activeFormula) return;
      const nextName = prompt('Rename recipe:', activeFormula.name);
      if (!nextName || !nextName.trim() || nextName.trim() === activeFormula.name) return;
      activeFormula.name = nextName.trim();
      if (activeFormula.isCustom) {
        const res = await apiJson('/api/recipes', { method: 'POST', body: JSON.stringify(activeFormula) });
        serverState.customRecipes = res.customRecipes;
        activeFormula = clone(res.recipe);
        renderAll();
        showToast(`Renamed to "${res.recipe.name}"`);
      } else {
        isModified = true;
        renderCalculator();
        showToast(`Renamed to "${activeFormula.name}" — click Save Formula to keep it`);
      }
    });
    document.getElementById('btn-log-this-bake').addEventListener('click', () => openLogModal(null, true));
    document.getElementById('btn-new-log').addEventListener('click', () => openLogModal(null, false));
    document.getElementById('btn-data-modal').addEventListener('click', openDataModal);

    // Import Recipe Modal (PDF / Screenshot OCR / URL / Paste Text)
    let lastImportedFormula = null;
    const importErrBox = document.getElementById('import-error-box');
    const importPreviewBox = document.getElementById('import-preview-box');
    const importFileStatus = document.getElementById('import-file-status');

    function setImportMode(mode) {
      document.querySelectorAll('#import-mode-toggle .seg-btn').forEach((b) =>
        b.classList.toggle('active', b.dataset.importMode === mode)
      );
      document.getElementById('form-import-file').classList.toggle('hidden', mode !== 'file');
      document.getElementById('form-import-url').classList.toggle('hidden', mode !== 'url');
      document.getElementById('form-import-text').classList.toggle('hidden', mode !== 'text');
      importErrBox.classList.add('hidden');
    }

    document.getElementById('btn-open-import').addEventListener('click', () => {
      importErrBox.classList.add('hidden');
      importPreviewBox.classList.add('hidden');
      importFileStatus.classList.add('hidden');
      lastImportedFormula = null;
      setImportMode('file');
      openModal('modal-import-recipe');
    });

    document.querySelectorAll('#import-mode-toggle .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setImportMode(btn.dataset.importMode));
    });

    async function uploadRecipeFile(file) {
      if (!file) return;
      importErrBox.classList.add('hidden');
      importPreviewBox.classList.add('hidden');
      const isImg = (file.type || '').startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(file.name || '');
      importFileStatus.textContent = isImg
        ? `Reading screenshot "${file.name || 'pasted image'}" with OCR (takes ~3–5s)...`
        : `Reading "${file.name}"...`;
      importFileStatus.classList.remove('hidden');

      const fd = new FormData();
      fd.append('file', file, file.name || 'screenshot.png');
      const titleVal = document.getElementById('import-file-title').value.trim();
      if (titleVal) fd.append('title', titleVal);

      try {
        const resp = await fetch('/api/import-file', { method: 'POST', body: fd });
        const data = await resp.json().catch(() => ({ error: 'Failed to read file' }));
        importFileStatus.classList.add('hidden');
        if (!resp.ok) {
          if (data.extractedText) {
            // Put OCR/PDF text into Paste Text tab so the user can fix a typo and click Convert!
            document.getElementById('import-text-area').value = data.extractedText;
            if (titleVal) document.getElementById('import-text-title').value = titleVal;
            setImportMode('text');
          }
          importErrBox.textContent = data.error || 'Could not parse recipe from file.';
          importErrBox.classList.remove('hidden');
          return;
        }
        if (data.extractedText) {
          document.getElementById('import-text-area').value = data.extractedText;
        }
        showImportPreview(data);
      } catch (err) {
        importFileStatus.classList.add('hidden');
        importErrBox.textContent = err.message || 'Upload failed.';
        importErrBox.classList.remove('hidden');
      }
    }

    document.getElementById('input-import-any-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      uploadRecipeFile(file);
    });

    // Drag-and-drop onto the drop zone
    const dropZone = document.getElementById('file-drop-zone');
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        uploadRecipeFile(e.dataTransfer.files[0]);
      }
    });

    // Support Ctrl+V pasting a screenshot directly while the Import modal is open!
    document.addEventListener('paste', (e) => {
      const modal = document.getElementById('modal-import-recipe');
      if (modal.classList.contains('hidden')) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            setImportMode('file');
            uploadRecipeFile(blob);
            break;
          }
        }
      }
    });

    function showImportPreview(res) {
      lastImportedFormula = res.formula;
      const s = res.summary;
      document.getElementById('import-preview-title').textContent = res.formula.name;
      document.getElementById('import-preview-stats').innerHTML = `
        <span>HYD ${s.hydrationPct}%</span>
        <span>FLOUR ${s.totalFlourGrams}G</span>
        <span>TOTAL ${s.totalDoughGrams}G</span>
        <span>${s.preferment.toUpperCase()}</span>
        <span>${s.stepCount} STEPS</span>
        <span>${formatTemp(res.formula.ovenTempF)}</span>
      `;
      const skipEl = document.getElementById('import-preview-skipped');
      if (s.skippedLines && s.skippedLines.length > 0) {
        skipEl.textContent = `Skipped non-weight lines: ${s.skippedLines.slice(0, 3).join(' • ')}`;
        skipEl.classList.remove('hidden');
      } else {
        skipEl.classList.add('hidden');
      }
      importErrBox.classList.add('hidden');
      importPreviewBox.classList.remove('hidden');
    }

    document.getElementById('form-import-url').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btn-submit-url');
      const url = document.getElementById('import-url-input').value.trim();
      if (!url) return;
      btn.textContent = 'Fetching...';
      btn.disabled = true;
      importErrBox.classList.add('hidden');
      importPreviewBox.classList.add('hidden');
      try {
        const res = await apiJson('/api/import-recipe', { method: 'POST', body: JSON.stringify({ url }) });
        showImportPreview(res);
      } catch (err) {
        importErrBox.textContent = err.message;
        importErrBox.classList.remove('hidden');
      } finally {
        btn.textContent = 'Fetch & Convert';
        btn.disabled = false;
      }
    });

    document.getElementById('form-import-text').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('import-text-area').value;
      const title = document.getElementById('import-text-title').value.trim();
      importErrBox.classList.add('hidden');
      importPreviewBox.classList.add('hidden');
      try {
        const res = await apiJson('/api/import-recipe', { method: 'POST', body: JSON.stringify({ text, title }) });
        showImportPreview(res);
      } catch (err) {
        importErrBox.textContent = err.message;
        importErrBox.classList.remove('hidden');
      }
    });

    document.getElementById('btn-import-load').addEventListener('click', () => {
      if (!lastImportedFormula) return;
      activeCategory = lastImportedFormula.category || 'lean';
      selectFormula(lastImportedFormula);
      isModified = true;
      renderCalculator();
      closeModal('modal-import-recipe');
      switchTab('calculator');
      showToast(`Loaded "${lastImportedFormula.name}"`);
    });

    document.getElementById('btn-import-load-save').addEventListener('click', async () => {
      if (!lastImportedFormula) return;
      const res = await apiJson('/api/recipes', { method: 'POST', body: JSON.stringify(lastImportedFormula) });
      serverState.customRecipes = res.customRecipes;
      activeCategory = 'custom';
      selectFormula(res.recipe);
      renderAll();
      closeModal('modal-import-recipe');
      switchTab('calculator');
      showToast(`Imported & saved "${res.recipe.name}"`);
    });
    document.getElementById('btn-new-blank-formula').addEventListener('click', () => {
      selectFormula({
        id: `custom-${Date.now()}`,
        name: 'New Dough Formula',
        category: 'lean',
        isCustom: true,
        description: 'Custom baker formula.',
        ovenTempF: 450,
        bakeSurface: 'Baking Steel',
        defaultScaling: { mode: 'balls', ballCount: 2, ballWeight: 420, totalWeight: 840, flourWeight: 500 },
        flours: [{ id: 'f1', name: 'Bread Flour', pct: 100, densityKey: 'bread_flour' }],
        ingredients: [
          { id: 'i1', name: 'Water', pct: 68, role: 'water', densityKey: 'water' },
          { id: 'i2', name: 'Fine Sea Salt', pct: 2.0, role: 'salt', densityKey: 'salt' },
          { id: 'i3', name: 'Instant Yeast', pct: 0.7, role: 'yeast', densityKey: 'yeast' }
        ],
        preferment: { type: 'none', pct: 0, hydration: 100 },
        timeline: [
          { id: 't1', name: 'Mix & Knead', durationMin: 10, type: 'mix', notes: '' },
          { id: 't2', name: 'Bulk Fermentation', durationMin: 90, type: 'bulk', notes: '' },
          { id: 't3', name: 'Shape & Proof', durationMin: 60, type: 'proof', notes: '' },
          { id: 't4', name: 'Bake', durationMin: 25, type: 'bake', notes: '' }
        ]
      });
      switchTab('calculator');
      openSaveFormulaModal();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => { if (e.target === bg) bg.classList.add('hidden'); });
    });

    document.getElementById('form-save-formula').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        ...clone(activeFormula),
        id: document.getElementById('save-formula-id').value || undefined,
        name: document.getElementById('save-formula-name').value.trim(),
        category: document.getElementById('save-formula-cat').value,
        ovenTempF: Number(document.getElementById('save-formula-oven').value) || 450,
        bakeSurface: document.getElementById('save-formula-surface').value.trim(),
        description: document.getElementById('save-formula-desc').value.trim(),
        defaultScaling: clone(scaling)
      };
      const res = await apiJson('/api/recipes', { method: 'POST', body: JSON.stringify(payload) });
      serverState.customRecipes = res.customRecipes;
      activeFormula = clone(res.recipe);
      isModified = false;
      closeModal('modal-save-formula');
      renderAll();
      showToast(`Saved "${res.recipe.name}"`);
    });

    document.getElementById('form-log-bake').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        id: document.getElementById('log-id').value || undefined,
        date: document.getElementById('log-date').value,
        category: document.getElementById('log-category').value,
        recipeName: document.getElementById('log-recipe-name').value.trim(),
        hydrationPct: Number(document.getElementById('log-hydration').value) || null,
        totalDoughGrams: Number(document.getElementById('log-total-weight').value) || null,
        rating: Number(document.getElementById('log-rating').value) || 5,
        ambientTempF: Number(document.getElementById('log-ambient-temp').value) || null,
        doughTempF: Number(document.getElementById('log-dough-temp').value) || null,
        flourBrand: document.getElementById('log-flour-brand').value.trim(),
        ovenSetup: document.getElementById('log-oven-setup').value.trim(),
        notes: document.getElementById('log-notes').value.trim()
      };
      const res = await apiJson('/api/logs', { method: 'POST', body: JSON.stringify(payload) });
      serverState.bakerLogs = res.bakerLogs;
      closeModal('modal-log-bake');
      renderBakersLog();
      showToast('Bake saved to log');
    });

    document.getElementById('log-search').addEventListener('input', renderBakersLog);
    document.getElementById('log-cat-filter').addEventListener('change', renderBakersLog);

    document.getElementById('input-import-backup').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const json = JSON.parse(await file.text());
        const res = await apiJson('/api/import-backup', { method: 'POST', body: JSON.stringify(json) });
        serverState = res.state;
        syncPreferencesUI();
        renderAll();
        closeModal('modal-data');
        showToast('Backup restored');
      } catch (err) {
        showToast(`Import failed: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('btn-reset-seed').addEventListener('click', async () => {
      if (!confirm('Reset saved formulas and Baker\'s Log to defaults?')) return;
      const res = await apiJson('/api/reset', { method: 'POST' });
      serverState = res.state;
      syncPreferencesUI();
      selectFormula(PRESETS[0]);
      renderAll();
      closeModal('modal-data');
      showToast('Reset to defaults');
    });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escapeAttr(str) { return escapeHtml(str).replace(/'/g, '&#39;'); }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

  bindGlobalEvents();
  loadInitialData();
  setInterval(tickTimers, 1000);
})();
