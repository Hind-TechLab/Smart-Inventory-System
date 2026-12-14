# IoT-Based Smart Inventory Management System
### Automatic Potentiometer Counting Using ESP32 — interactive presentation

Shinas Vocational College · Department of Electronics

This is an 18-slide interactive presentation in 16:9 format, built for a large workshop screen. Its main feature is a **3D virtual prototype**: you can take potentiometers out of the acrylic bin and put them back, switch the system off and on, and watch the load-cell reading, the 128 × 64 OLED display and the simulated Wi-Fi dashboard update live.

> **Important:** this is a *proposal* presentation. The prototype has **not yet been built or tested**. Every weight, quantity, dashboard value and log entry comes from a software simulation using an *assumed* weight of 5 g per potentiometer. The real unit weight must be measured during calibration. All prices are estimates.

---

## 1. How to open it

### Option A: double-click (offline)
1. Download or clone this folder.
2. Open `index.html` in a recent Chrome, Edge or Firefox.

Everything is stored locally: fonts, photos and the 3D library. No internet connection is needed.

### Option B: local web server (recommended for presenting)
```bash
cd Smart-Inventory-System
python3 -m http.server 8000
# then open http://localhost:8000
```

Press **F** (or the ⛶ button) to go full screen.

## 2. Controls

| Key / control | Action |
|---|---|
| → · PageDown · Space | Next slide |
| ← · PageUp | Previous slide |
| Home / End | First / last slide |
| F | Full screen on/off |
| O | Slide overview (then 1–9 to jump) |
| Esc | Close overview / dialog |
| Bottom bar | Home · Overview · Previous · Next · Full screen + progress bar |
| Swipe | Next / previous on touch screens |
| `index.html#8` | Opens slide 8 directly |

### 3D virtual prototype (slide 8)
- **Click a potentiometer** in the bin to take it out. **Click one on the mat** to return it.
- Buttons: *Remove 1 / Remove 5 / Return 1 / Return 5 / Reset*.
- **Power switch**, or click the power bank in 3D, to turn the system off and on. While it is off, parts can still be moved. At the next start-up the simulated firmware detects the change, just as the proposed firmware would (saved calibration, no auto-tare).
- Drag to orbit and scroll to zoom. The camera buttons give *Overview / OLED close-up / Top*.
- A low-stock warning appears at **≤ 5 pcs**. Quantities can never go below 0 or above 20.

The dashboard on slide 13 shares the same state as slide 8 and is clearly labelled as **simulated**.

## 3. Slides
1. Cover with a live 3D model
2. Problem statement: manual vs smart counting
3. Project idea
4. Objectives
5. Hardware components (interactive cards with real photos)
6. Animated block diagram
7. Working principle (20 pcs × 5 g = 100 g → remove 1 → 95 g = 19 pcs)
8. **Interactive 3D simulation**
9. Circuit diagram (HX711 DT→GPIO 32, SCK→GPIO 33; OLED SDA→GPIO 21, SCL→GPIO 22; 3.3 V)
10. Fritzing-style wiring diagram (zoom and pan)
11. Animated flowchart
12. 3D design: front, side, isometric, top and exploded views
13. Simulated Wi-Fi dashboard
14. Estimated cost (14.80 OMR total, 7.30 OMR additional)
15. Implementation and testing plan, plus a load-cell capacity calculator
16. Future improvements
17. Conclusion
18. References and Questions & Discussion

## 4. Publish on GitHub Pages
1. Push this folder to a GitHub repository. `index.html` must be at the repository root.
2. On GitHub, open **Settings → Pages**.
3. Under *Build and deployment*, choose **Deploy from a branch**. Select the branch (for example `main`) and the folder **/ (root)**, then **Save**.
4. After about a minute the site is live at `https://<user>.github.io/<repository>/`.

No build step is needed. The site is plain HTML, CSS and JavaScript.

## 5. Project structure
```
index.html                 all 18 slides
css/style.css              layout and theme (white / navy / cyan)
js/data.js                 component and cost data, slide-hook registry
js/store.js                simulation state (physical vs measured, stability, log)
js/oled.js                 128×64 1-bit OLED renderer with a 5×7 bitmap font
js/model3d.js              procedural 3D prototype (Three.js)
js/viewer.js               3D viewer: camera presets, picking, exploded view, labels
js/simulation.js           slide 8 controls and slide 13 dashboard
js/diagrams.js             block diagram, flowchart, schematic, future map
js/wiring.js               Fritzing-style wiring diagram, generated from pin tables
js/slides-extra.js         problem, idea, components, principle, cost, capacity
js/main.js                 navigation, keyboard, full screen, overview
js/credits.js              photo credits (shown on slide 18)
assets/vendor/             Three.js bundle (MIT licence)
assets/fonts/              Inter and JetBrains Mono (SIL OFL 1.1)
assets/img/components/     product photographs (see CREDITS.md)
tools/three-entry.js       esbuild entry used to create the Three.js bundle
```

### Replacing a photo
Put your own photo at `assets/img/components/<key>.jpg` (the HX711 currently uses an original illustration, `hx711.svg`; to use a photo instead, save it as `hx711.jpg` and remove the `.svg` exception in `js/data.js`). The keys are `esp32, loadcell, hx711, oled, pot, powerbank, breadboard, jumper, acrylic, spacers`. Then update the matching entry in `js/credits.js`.

## 6. Credits and licences
- Product photographs: Wikimedia Commons contributors under free licences. Authors, licences and links are listed in [CREDITS.md](CREDITS.md) and inside the presentation (slide 18 → *View image credits*).
- [Three.js](https://threejs.org): MIT licence (`assets/vendor/THREE-LICENSE.txt`).
- Inter and JetBrains Mono fonts: SIL Open Font License 1.1 (`assets/fonts/`).
- Original reference project: [Charan-Tj/SmartShelf-ESP32](https://github.com/Charan-Tj/SmartShelf-ESP32). Adapted here to a single load cell, ESP32 GPIO 32/33, an SSD1306 I²C OLED and a measured potentiometer weight.

All diagrams, 3D models and illustrations in this presentation are original work created for it.
