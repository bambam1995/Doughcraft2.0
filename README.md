# 🍞 DoughCraft — Personal Chef All-Dough Studio

A dark-mode, mobile-first baker's percentage studio (`Total Flour = 100%`) for formulating, scaling, timing, importing, pricing, and logging every major dough style.

## Features
- **19 Pre-Loaded Presets across 6 Categories:** Lean Breads (Sourdough, Baguette, Ciabatta), Pizza (Neapolitan, NY, Detroit, Sicilian — with Ooni Halo Core 4.8 Qt Spiral Mixer instructions), Enriched Doughs (Brioche, Cinnamon Rolls, Challah), Flatbreads (Naan, Pita, Sonoran Tortillas), Pasta & Noodles (Fresh Egg, Semolina, Alkaline Ramen), and Pastry (Pie Crust, Puff Pastry, Pâte à Choux).
- **Dynamic Scaling Calculator:** Scale by **Dough Balls × Weight**, **Total Dough Weight**, or **Fixed Flour Weight** with instant conversion between **Grams (`g`)**, **Ounces (`oz` / `lb`)**, and **US Cups / Volume**, plus live egg counts and inline flour/mix-in controls.
- **True Baker's Math Engine:** Real-time water & effective hydration %, salt %, fat %, sugar %, and automatic **Active Sourdough Starter / Poolish / Biga** calculations.
- **In-App Recipe Importer:** Convert bread recipes from **PDFs**, **Screenshots/Photos (local OCR)**, **Recipe URLs**, or **Pasted Text** directly into baker's percentages and step-by-step timelines.
- **Fermentation & Bake Timeline:** Forward (`Start At`) or backward (`Ready By`) schedule planner with ambient kitchen temp guidance, concurrent live countdown timers, and Web Audio chime notifications.
- **Home Bakery Pricing Calculator:** Automatic ingredient cost breakdown, hands-on labor & packaging inputs, and 3 price tiers (*Friends & Family*, *Fair / Cottage Bakery*, *Artisan / Market*).
- **Custom Formulas & Baker's Log:** Save/rename custom formulas and log bake notes — stored atomically in `data/personal-chef.json` with Export/Import Backup & Reset.

## Quick Start
```bash
npm install
npm start
```
Then open **http://localhost:8080** (or `http://<your-lan-or-tailscale-ip>:8080` from your phone/tablet on the same network).

## Running Tests
```bash
npm test
```

## Raspberry Pi / PM2 Deployment
```bash
bash setup-pi.sh
```
