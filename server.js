const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');
const RecipeImporter = require('./recipeImporter.js');

// Crash resilience for 24/7 PM2 / Desktop 2 operation
process.on('uncaughtException', (err) => {
  console.error('⚠️ [uncaughtException]:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('⚠️ [unhandledRejection]:', reason);
});

const app = express();
const PORT = process.env.PORT || 8080;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'personal-chef.json');
const BACKUP_FILE = path.join(DATA_DIR, 'personal-chef.backup.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

function getInitialSeedState() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    version: 1,
    preferences: {
      unit: 'g',
      tempUnit: 'F',
      ambientTempF: 72
    },
    customRecipes: [
      {
        id: 'custom-brookshire-friday-pizza',
        name: 'Brookshire Friday Night Pizza',
        category: 'pizza',
        isCustom: true,
        description: '48-hour cold-fermented house blend (70% Bread + 30% Tipo 00) for crisp, airy family pizza nights.',
        ovenTempF: 550,
        bakeSurface: 'Baking Steel (550°F)',
        defaultScaling: { mode: 'balls', ballCount: 4, ballWeight: 280, totalWeight: 1120, flourWeight: 660 },
        flours: [
          { id: 'f1', name: 'King Arthur Bread Flour', pct: 70, densityKey: 'bread_flour' },
          { id: 'f2', name: 'Caputo Tipo 00', pct: 30, densityKey: 'tipo_00' }
        ],
        ingredients: [
          { id: 'i1', name: 'Water', pct: 64, role: 'water', densityKey: 'water' },
          { id: 'i2', name: 'Extra Virgin Olive Oil', pct: 2.0, role: 'fat', densityKey: 'olive_oil' },
          { id: 'i3', name: 'Diastatic Malt / Sugar', pct: 1.0, role: 'sugar', densityKey: 'sugar' },
          { id: 'i4', name: 'Fine Sea Salt', pct: 2.5, role: 'salt', densityKey: 'salt' },
          { id: 'i5', name: 'Instant Dry Yeast', pct: 0.3, role: 'yeast', densityKey: 'yeast' }
        ],
        preferment: { type: 'none', pct: 0, hydration: 100 },
        timeline: [
          { id: 't1', name: 'Ooni Halo Core: Pick-Up (Speed 3 / 15%)', durationMin: 2, type: 'mix', notes: 'SETUP: Spiral Dough Hook + Breaker Bar + Splash Guard on Ooni Halo Core 4.8 Qt. Add cool water first, then flours, yeast & malt/sugar (hold salt & oil). Run Speed 3 (15% / ~85 RPM) for 2 min.' },
          { id: 't2', name: 'Ooni Halo Core: Salt, Knead & Oil Last (Speed 5–6)', durationMin: 9, type: 'mix', notes: 'Add salt through spout, knead on Speed 5–6 (25–30%) for 6 min until smooth. Drop to Speed 3–4 (15–20%) and drizzle olive oil LAST for 2–3 min.' },
          { id: 't3', name: 'In-Bowl Rest & Polish (Speed 3 / 15%)', durationMin: 11, type: 'mix', notes: 'Rest 10 min in covered bowl, then run Speed 3 (15%) for 45 seconds to tighten.' },
          { id: 't4', name: 'Cold Ferment (Fridge)', durationMin: 2880, type: 'proof', notes: '48 hours at 38°F.' },
          { id: 't5', name: 'Ball & Temper', durationMin: 150, type: 'shape', notes: 'Pull from fridge 2.5h before dinner.' },
          { id: 't6', name: 'Preheat Steel (550°F)', durationMin: 60, type: 'preheat', notes: 'Top-third rack.' },
          { id: 't7', name: 'Bake Pizzas', durationMin: 20, type: 'bake', notes: '5–6 min per pie; finish with 45s broil.' }
        ],
        createdAt: today,
        updatedAt: today
      }
    ],
    bakerLogs: [
      {
        id: 'log-seed-1',
        date: today,
        recipeName: 'Country Sourdough Boule',
        category: 'lean',
        hydrationPct: 75,
        totalDoughGrams: 1770,
        ambientTempF: 72,
        doughTempF: 77,
        flourBrand: 'King Arthur Bread Flour (12.7%) + Central Milling Organic Whole Wheat',
        ovenSetup: 'Dutch Oven @ 475°F (20m covered / 22m uncovered)',
        rating: 5,
        notes: 'Great ear and open, custardy crumb. 4 coil folds every 30 min built plenty of strength. Try 77% hydration next weekend.'
      }
    ]
  };
}

function loadState() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const seed = getInitialSeedState();
      saveState(seed);
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      version: parsed.version || 1,
      preferences: parsed.preferences || { unit: 'g', tempUnit: 'F', ambientTempF: 72 },
      customRecipes: Array.isArray(parsed.customRecipes) ? parsed.customRecipes : [],
      bakerLogs: Array.isArray(parsed.bakerLogs) ? parsed.bakerLogs : []
    };
  } catch (err) {
    console.error('Error loading DB, falling back to seed:', err);
    return getInitialSeedState();
  }
}

function saveState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      fs.copyFileSync(DB_FILE, BACKUP_FILE);
    } catch (e) {
      console.error('Backup copy warning:', e.message);
    }
  }
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function getNetworkInfo(port) {
  const hostname = os.hostname().toLowerCase();
  const nets = os.networkInterfaces();
  let tailscaleIp = null;
  let lanIp = null;

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        if (name.toLowerCase().includes('tailscale') || net.address.startsWith('100.')) {
          tailscaleIp = net.address;
        } else if (!lanIp) {
          lanIp = net.address;
        }
      }
    }
  }

  const piLanIp = process.env.PI_LAN_IP || lanIp;
  const piTailscaleIp = process.env.PI_TAILSCALE_IP || tailscaleIp;
  const pcTailscaleIp = process.env.PC_TAILSCALE_IP || tailscaleIp;

  return {
    hostname,
    port,
    localUrl: `http://localhost:${port}`,
    lanUrl: lanIp ? `http://${lanIp}:${port}` : null,
    tailscaleUrl: tailscaleIp ? `http://${tailscaleIp}:${port}` : null,
    hostUrl: `http://${hostname}:${port}`,
    piLanUrl: piLanIp ? `http://${piLanIp}:${port}` : null,
    piTailscaleUrl: piTailscaleIp ? `http://${piTailscaleIp}:${port}` : null,
    pcTailscaleUrl: pcTailscaleIp ? `http://${pcTailscaleIp}:${port}` : null
  };
}

// ==================== API ROUTES ====================

app.get('/api/network', (req, res) => {
  res.json(getNetworkInfo(PORT));
});

app.get('/api/state', (req, res) => {
  res.json(loadState());
});

app.put('/api/preferences', (req, res) => {
  const state = loadState();
  state.preferences = { ...state.preferences, ...req.body };
  saveState(state);
  res.json({ ok: true, preferences: state.preferences });
});

// Custom Recipes CRUD
app.post('/api/recipes', (req, res) => {
  const state = loadState();
  const recipe = req.body;
  if (!recipe || !recipe.name) {
    return res.status(400).json({ error: 'Recipe name is required.' });
  }
  const now = new Date().toISOString().slice(0, 10);
  const newRecipe = {
    ...recipe,
    id: recipe.id && recipe.id.startsWith('custom-') ? recipe.id : `custom-${Date.now()}`,
    isCustom: true,
    createdAt: recipe.createdAt || now,
    updatedAt: now
  };
  const existingIdx = state.customRecipes.findIndex((r) => r.id === newRecipe.id);
  if (existingIdx >= 0) {
    state.customRecipes[existingIdx] = newRecipe;
  } else {
    state.customRecipes.unshift(newRecipe);
  }
  saveState(state);
  res.json({ ok: true, recipe: newRecipe, customRecipes: state.customRecipes });
});

app.delete('/api/recipes/:id', (req, res) => {
  const state = loadState();
  state.customRecipes = state.customRecipes.filter((r) => r.id !== req.params.id);
  saveState(state);
  res.json({ ok: true, customRecipes: state.customRecipes });
});

// Baker's Log CRUD
app.post('/api/logs', (req, res) => {
  const state = loadState();
  const entry = req.body;
  if (!entry || !entry.recipeName) {
    return res.status(400).json({ error: 'Recipe name is required for bake log.' });
  }
  const newLog = {
    ...entry,
    id: entry.id || `log-${Date.now()}`,
    date: entry.date || new Date().toISOString().slice(0, 10),
    rating: Math.max(1, Math.min(5, Number(entry.rating) || 5))
  };
  const idx = state.bakerLogs.findIndex((l) => l.id === newLog.id);
  if (idx >= 0) {
    state.bakerLogs[idx] = newLog;
  } else {
    state.bakerLogs.unshift(newLog);
  }
  saveState(state);
  res.json({ ok: true, log: newLog, bakerLogs: state.bakerLogs });
});

app.delete('/api/logs/:id', (req, res) => {
  const state = loadState();
  state.bakerLogs = state.bakerLogs.filter((l) => l.id !== req.params.id);
  saveState(state);
  res.json({ ok: true, bakerLogs: state.bakerLogs });
});

// Backup, Restore & Reset
app.get('/api/export-backup', (req, res) => {
  const state = loadState();
  const dateStr = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Disposition', `attachment; filename="personal-chef_backup_${dateStr}.json"`);
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(state, null, 2));
});

app.post('/api/import-backup', (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object' || (!Array.isArray(payload.customRecipes) && !Array.isArray(payload.bakerLogs))) {
    return res.status(400).json({ error: 'Invalid backup JSON format.' });
  }
  const restored = {
    version: payload.version || 1,
    preferences: payload.preferences || { unit: 'g', tempUnit: 'F', ambientTempF: 72 },
    customRecipes: Array.isArray(payload.customRecipes) ? payload.customRecipes : [],
    bakerLogs: Array.isArray(payload.bakerLogs) ? payload.bakerLogs : []
  };
  saveState(restored);
  res.json({ ok: true, state: restored });
});

app.post('/api/reset', (req, res) => {
  const seed = getInitialSeedState();
  saveState(seed);
  res.json({ ok: true, state: seed });
});

// Recipe URL / Text Importer -> Baker's Percentages
app.post('/api/import-recipe', async (req, res) => {
  try {
    const { url, text, title } = req.body || {};
    let result;
    if (url && String(url).trim()) {
      result = await RecipeImporter.importRecipeFromUrl(String(url).trim());
    } else if (text && String(text).trim()) {
      result = RecipeImporter.parseRecipeText(String(text), title);
    } else {
      return res.status(400).json({ error: 'Provide either a recipe URL or recipe text to import.' });
    }
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not parse recipe.' });
  }
});

// Recipe File Importer (PDF, Screenshot/Photo OCR, TXT/MD)
app.post('/api/import-file', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    const origName = req.file.originalname || 'Imported Recipe';
    const ext = path.extname(origName).toLowerCase();
    const mime = (req.file.mimetype || '').toLowerCase();
    const customTitle = (req.body && req.body.title && req.body.title.trim())
      || origName.replace(/\.(pdf|png|jpe?g|webp|bmp|gif|txt|md)$/i, '').replace(/[_-]+/g, ' ').trim();

    let extractedText = '';

    if (ext === '.pdf' || mime === 'application/pdf') {
      const pdfData = await pdfParse(req.file.buffer);
      extractedText = (pdfData && pdfData.text) ? pdfData.text.trim() : '';
      if (!extractedText) {
        return res.status(400).json({
          error: 'This PDF appears to be a scanned image with no selectable text. Take a screenshot of the recipe page and upload the screenshot instead!'
        });
      }
    } else if (mime.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.webp', '.bmp'].includes(ext)) {
      const ocrResult = await Tesseract.recognize(req.file.buffer, 'eng');
      extractedText = (ocrResult && ocrResult.data && ocrResult.data.text) ? ocrResult.data.text.trim() : '';
      if (!extractedText) {
        return res.status(400).json({ error: 'Could not read any text from that image. Try a clearer or closer screenshot.' });
      }
    } else {
      extractedText = req.file.buffer.toString('utf8').trim();
    }

    try {
      const result = RecipeImporter.parseRecipeText(extractedText, customTitle);
      res.json({ ok: true, extractedText, ...result });
    } catch (parseErr) {
      // Return extracted text so the user can tweak a typo and convert immediately
      res.status(422).json({
        error: parseErr.message || 'Could not auto-detect flour measurements from extracted text.',
        extractedText
      });
    }
  } catch (err) {
    console.error('Import file error:', err);
    res.status(400).json({ error: err.message || 'Failed to read uploaded file.' });
  }
});

// Initialize DB file on boot
loadState();

app.listen(PORT, '0.0.0.0', () => {
  const net = getNetworkInfo(PORT);
  console.log('\n====================================================');
  console.log('   🍞 DoughCraft — Personal Chef All-Dough Studio');
  console.log('====================================================');
  console.log(`   Local Access:       ${net.localUrl}`);
  if (net.lanUrl) {
    console.log(`   Home Wi-Fi LAN:     ${net.lanUrl}`);
  }
  if (net.tailscaleUrl) {
    console.log(`   Tailscale Access:   ${net.tailscaleUrl} (${net.hostUrl})`);
  }
  console.log('====================================================\n');
});
