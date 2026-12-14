/* ==========================================================================
   Presentation data: hardware components (slide 5) and cost (slide 14).
   Photo credits: see CREDITS.md — all photos are from Wikimedia Commons.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  // slide enter/leave hook registry (used by main.js)
  App.hooks = {};
  App.onSlide = (title, enter, leave) => { App.hooks[title] = { enter, leave }; };
  const IMG = "assets/img/components/";
  const CREDITS = window.IMAGE_CREDITS || {};
  const cr = (k) => CREDITS[k] || { file: "", author: "", license: "", licenseUrl: "", page: "" };

  App.DATA = {
    components: [
      {
        key: "esp32", name: "ESP32-WROOM-32", short: "Wi-Fi microcontroller board", qty: "× 1",
        func: "A 32-bit dual-core microcontroller with built-in Wi-Fi and Bluetooth. It runs the program, reads sensors and serves web pages.",
        specs: [["Module", "ESP32-WROOM-32"], ["Logic level", "3.3 V"], ["Supply", "5 V via USB"], ["Wi-Fi", "2.4 GHz 802.11 b/g/n"], ["Pins used", "GPIO 21, 22, 32, 33"]],
        role: "The brain of the system: reads the HX711, calculates the quantity, drives the OLED and hosts the Wi-Fi dashboard.",
      },
      {
        key: "loadcell", name: "Load Cell", short: "Bar-type weight sensor", qty: "× 1",
        func: "An aluminium bar with strain gauges in a Wheatstone bridge. When weight bends the bar slightly, its output voltage changes by a few millivolts.",
        specs: [["Type", "4-wire bar (full bridge)"], ["Capacity", "500 g (preliminary)"], ["Wires", "Red, Black, Green, White*"], ["Output", "≈ 1 mV/V (typical)"], ["Mounting", "Z-mount with spacers"]],
        role: "Senses the total weight of the bin. Capacity must cover platform + bin + parts (may need 1 kg). *Verify colours on the datasheet.",
      },
      {
        key: "hx711", name: "HX711 Module", short: "24-bit load-cell ADC", qty: "× 1",
        func: "A precision amplifier and 24-bit analog-to-digital converter made for load cells. It sends readings using a simple two-wire serial interface.",
        specs: [["Resolution", "24-bit ADC"], ["Supply", "2.6 – 5.5 V (use 3.3 V)"], ["Interface", "DT (data) + SCK (clock)"], ["Gain", "128 on channel A"], ["Rate", "10 or 80 samples/s"]],
        role: "Converts the tiny load-cell signal into a digital value for the ESP32 (DT → GPIO 32, SCK → GPIO 33).",
      },
      {
        key: "oled", name: "OLED SSD1306 I²C", short: "0.96″ 128 × 64 display", qty: "× 1",
        func: "A small self-lit monochrome display with an SSD1306 driver, controlled over the two-wire I²C bus.",
        specs: [["Size", "0.96 inch"], ["Resolution", "128 × 64 pixels"], ["Interface", "I²C (SDA, SCL)"], ["Address", "0x3C (typical)"], ["Supply", "3.3 V compatible"]],
        role: "Shows the quantity, net weight and low-stock warning on the front of the device (SDA → GPIO 21, SCL → GPIO 22).",
      },
      {
        key: "pot", name: "Potentiometer 10 kΩ", short: "The counted inventory item", qty: "× 20",
        func: "A variable resistor with a rotating shaft. In this project it is the stored part being counted — it is not wired into the circuit.",
        specs: [["Value", "10 kΩ (B10K)"], ["Type", "Rotary, single-turn"], ["Body", "≈ 16 mm"], ["Mass", "Measure in calibration"], ["Status", "Available in workshop"]],
        role: "The inventory item. All 20 must be identical so that every piece has the same weight (assumed 5 g only for the example).",
      },
      {
        key: "powerbank", name: "5V Power Bank", short: "Portable USB supply", qty: "× 1",
        func: "A rechargeable lithium battery pack with a regulated 5 V USB output.",
        specs: [["Output", "5 V USB"], ["Current", "≥ 1 A recommended"], ["Connection", "USB cable to ESP32"], ["Check", "Must not auto-switch off at low current"], ["Status", "Reuse if available"]],
        role: "Powers the ESP32 through its USB port, making the station portable. The ESP32 regulator supplies 3.3 V to the modules.",
      },
      {
        key: "breadboard", name: "Breadboard", short: "Solderless prototyping board", qty: "× 1",
        func: "A plastic board with spring contacts in rows, so circuits can be built and changed without soldering.",
        specs: [["Type", "Solderless"], ["Pitch", "2.54 mm (0.1″)"], ["Rails", "+ and − power rails"], ["Use", "Testing before final build"], ["Status", "Available"]],
        role: "Used to test the circuit and share the 3.3 V and GND connections between the HX711 and the OLED.",
      },
      {
        key: "jumper", name: "Jumper Wires", short: "Dupont connection wires", qty: "1 set",
        func: "Pre-cut wires with pin or socket ends for quick connections between modules and the breadboard.",
        specs: [["Types", "M-M, M-F, F-F"], ["Pitch", "2.54 mm headers"], ["Colours", "Red = power, Black = GND"], ["Signals", "Yellow, orange, blue, purple"], ["Status", "Available"]],
        role: "Connect the ESP32, HX711 and OLED. A colour code (power, ground, signals) makes checking and fault-finding easier.",
      },
      {
        key: "acrylic", name: "Transparent Acrylic Sheets", short: "PMMA for bin and enclosure", qty: "3 / 5 mm",
        func: "Clear, rigid plastic sheet (PMMA) that can be laser-cut or sawn and glued to make boxes and panels.",
        specs: [["Material", "PMMA (acrylic)"], ["Bin walls", "3 mm"], ["Platform", "5 mm"], ["Bin size", "15 × 12 × 8 cm"], ["Enclosure", "≈ 18 × 15 × 5.5 cm"]],
        role: "Makes the storage bin, the floating weighing platform and the lower enclosure — transparent so students can see how it works.",
      },
      {
        key: "spacers", name: "Screws and Spacers", short: "Standoffs and fasteners", qty: "1 set",
        func: "Threaded standoffs (spacers), screws and nuts that hold boards and plates at a fixed distance.",
        specs: [["Size", "M3 / M4 (to suit cell)"], ["Material", "Brass / nylon / steel"], ["Use", "Load-cell Z-mount"], ["Also", "PCB standoffs"], ["Note", "Not in the cost estimate"]],
        role: "Mount the load cell between the fixed base and the floating platform, and hold the PCBs off the enclosure floor.",
      },
    ].map((c) => Object.assign(c, { img: IMG + c.key + (c.key === "hx711" ? ".svg" : ".jpg"), credit: cr(c.key) })),

    cost: [
      { item: "ESP32", omr: 3.0, status: "have" },
      { item: "Load cell", omr: 2.0, status: "buy" },
      { item: "HX711", omr: 0.8, status: "buy" },
      { item: "OLED display", omr: 1.5, status: "buy" },
      { item: "Power bank", omr: 3.0, status: "have" },
      { item: "Acrylic sheets", omr: 3.0, status: "buy" },
      { item: "Breadboard and jumper wires", omr: 1.5, status: "have" },
      { item: "Potentiometers (20 pcs)", omr: 0, status: "free" },
    ],
  };
})();
