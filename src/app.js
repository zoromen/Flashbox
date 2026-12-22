import {
  colorOptions,
  companionOptions,
  createDefaultState,
  equipmentOptions,
  equip,
  getCompanionCount,
  getEquippedWeaponCount,
  isGauntlet,
  isSwfFile,
  runeOptions
} from "./model.js";

const STORAGE_KEY = "flashbox-mobile-loadout-v1";
const $ = (selector) => document.querySelector(selector);
const art = $("#character-art");
const content = $("#editor-content");
const tabs = [...document.querySelectorAll(".tab")];
const toast = $("#toast");
const ruffleStage = $("#ruffle-stage");
const ruffleContainer = $("#ruffle-player-container");
const swfInput = $("#swf-file");
let activeTab = "gear";
let toastTimer;
let rufflePlayer = null;
let stageMode = "character";
let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return createDefaultState();
    const defaults = createDefaultState();
    const validValue = (key, options) => options.includes(saved[key]) ? saved[key] : defaults[key];
    return {
      ...defaults,
      name: typeof saved.name === "string" ? saved.name.slice(0, 28) : defaults.name,
      helm: validValue("helm", equipmentOptions.helm),
      armor: validValue("armor", equipmentOptions.armor),
      cape: validValue("cape", equipmentOptions.cape),
      mainHand: validValue("mainHand", equipmentOptions.mainHand),
      offHand: validValue("offHand", equipmentOptions.offHand),
      pet: validValue("pet", companionOptions.pet),
      battlePet: validValue("battlePet", companionOptions.battlePet),
      showBattlePet: saved.showBattlePet !== false,
      showRune: saved.showRune !== false,
      rune: validValue("rune", runeOptions),
      color: validValue("color", colorOptions.map((option) => option.value)),
      motion: ["idle", "bounce", "orbit"].includes(saved.motion) ? saved.motion : defaults.motion,
      animationPaused: saved.animationPaused === true
    };
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast("Could not save this loadout on your device.");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
}

function renderSelect(label, slot, options, extraClass = "") {
  const choices = options.map((item) =>
    `<option value="${escapeHtml(item)}" ${state[slot] === item ? "selected" : ""}>${escapeHtml(item)}</option>`
  ).join("");
  return `<label class="field ${extraClass}">
    <span class="field-label">${label}</span>
    <select data-slot="${slot}">${choices}</select>
  </label>`;
}

function renderEditor() {
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === activeTab));
  if (activeTab === "gear") {
    content.innerHTML = `
      <div class="section-label"><span class="section-icon">✧</span> CHARACTER GEAR <span class="section-line"></span></div>
      ${renderSelect("Helm", "helm", equipmentOptions.helm)}
      ${renderSelect("Armor", "armor", equipmentOptions.armor)}
      ${renderSelect("Cape", "cape", equipmentOptions.cape)}
      <div class="section-label weapon-label"><span class="section-icon">⚔</span> WEAPONS <span class="section-line"></span></div>
      <div class="hand-grid">
        ${renderSelect("Main hand", "mainHand", equipmentOptions.mainHand, "hand-field")}
        ${renderSelect("Off hand", "offHand", equipmentOptions.offHand, "hand-field")}
      </div>
      <p class="field-hint">Each hand equips independently. Mix two weapons or match a pair of gauntlets.</p>
      <div class="hand-preview">
        <span class="hand-chip"><i class="${isGauntlet(state.mainHand) ? "gauntlet-icon" : ""}">✦</i> MAIN <b>${escapeHtml(state.mainHand)}</b></span>
        <span class="hand-chip"><i class="${isGauntlet(state.offHand) ? "gauntlet-icon" : ""}">✦</i> OFF <b>${escapeHtml(state.offHand)}</b></span>
      </div>`;
  } else if (activeTab === "companions") {
    content.innerHTML = `
      <div class="section-label"><span class="section-icon">✦</span> COMPANION SHOWCASE <span class="section-line"></span></div>
      ${renderSelect("Pet", "pet", companionOptions.pet)}
      <div class="companion-toggle">
        <span class="toggle-copy"><b>Battle pet</b><small>Show a second animated companion</small></span>
        <label class="switch"><input type="checkbox" data-toggle="showBattlePet" ${state.showBattlePet ? "checked" : ""}><span></span></label>
      </div>
      <div class="${state.showBattlePet ? "" : "is-disabled"}">${renderSelect("Battle pet", "battlePet", companionOptions.battlePet)}</div>
      <div class="showcase-note"><span class="note-sparkle">✧</span><div><b>Made to move</b><p>Your pet floats while your battle pet patrols the stage. Pick a motion below the preview to change the showcase.</p></div></div>`;
  } else {
    content.innerHTML = `
      <div class="section-label"><span class="section-icon">◉</span> STAGE DETAILS <span class="section-line"></span></div>
      <div class="companion-toggle">
        <span class="toggle-copy"><b>Ground rune</b><small>Display a glowing rune beneath your character</small></span>
        <label class="switch"><input type="checkbox" data-toggle="showRune" ${state.showRune ? "checked" : ""}><span></span></label>
      </div>
      <div class="${state.showRune ? "" : "is-disabled"}">${renderSelect("Rune style", "rune", runeOptions)}</div>
      <div class="field">
        <span class="field-label">Aura color</span>
        <div class="color-options" role="group" aria-label="Aura color">
          ${colorOptions.map((option) => `<button type="button" class="color-swatch ${state.color === option.value ? "chosen" : ""}" data-color="${option.value}" style="--swatch:${option.value}" aria-label="${option.name}" title="${option.name}"></button>`).join("")}
        </div>
      </div>
      <div class="showcase-note"><span class="note-sparkle">✧</span><div><b>Your scene, your rules</b><p>Toggle the ground rune for a clean character render, or choose an aura color to tie the whole look together.</p></div></div>`;
  }
}

function weaponSvg(name, x, y) {
  if (!name) return "";
  const group = `<g transform="translate(${x} ${y})" class="weapon-art"><title>${escapeHtml(name)}</title>`;
  if (isGauntlet(name)) {
    return `${group}
      <path d="M-14 3 14 3 12 22 7 28-8 28-13 21Z" fill="#292638" stroke="${state.color}" stroke-width="3"/>
      <path d="M-10 4-11-8Q-10-12-7-10L-5 0-5-17Q-4-21 0-19L1-2 2-17Q4-20 7-16L7 0 10-12Q13-14 14-10L12 7 8 15-8 15Z" fill="#55426e" stroke="${state.color}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-7 18H8" stroke="#f3d9a5" stroke-width="2" stroke-linecap="round"/>
    </g>`;
  }
  if (name.toLowerCase().includes("staff")) {
    return `${group}<path d="M0 26 1-39" stroke="#d7c5aa" stroke-width="7" stroke-linecap="round"/><circle cy="-43" r="11" fill="${state.color}" stroke="#f5dca8" stroke-width="3"/><path d="m0-52 3 7 8 1-6 5 1 8-7-4-7 4 1-8-6-5 8-1Z" fill="#fff1c8"/></g>`;
  }
  const dagger = name.toLowerCase().includes("dagger") || name.toLowerCase().includes("fang");
  return `${group}
    <path d="${dagger ? "M0-27 8-4 3 4 0 1-3 4-8-4Z" : "M0-42 9-5 4 3 0 0-4 3-9-5Z"}" fill="#d9e8f2" stroke="#657081" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-12 5H12" stroke="#e8c788" stroke-width="4" stroke-linecap="round"/>
    <path d="M0 5V24" stroke="#8c623f" stroke-width="5" stroke-linecap="round"/>
    <circle cy="25" r="4" fill="#edcf91"/></g>`;
}

function companionSvg(name, x, y, isBattle) {
  const bodyColor = isBattle ? "#e4a77b" : "#c8b1fa";
  const cls = isBattle ? "battle-pet" : "pet-float";
  const animal = name.includes("Wisp") || name.includes("Sprite");
  const ears = name.includes("Bunny") || name.includes("Fox") || name.includes("Wolf")
    ? `<path d="M-13-19-20-39-5-27M13-19 20-39 5-27" fill="${bodyColor}" stroke="#f7e9ff" stroke-width="2.5" stroke-linejoin="round"/>`
    : `<path d="M-8-24-5-34 0-27 6-35 9-23" fill="${bodyColor}" stroke="#f7e9ff" stroke-width="2.5" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y})"><g class="${cls}"><title>${escapeHtml(name)}</title>
    ${animal ? `<path d="M0-26C-22-20-22 9 0 14 20 9 20-20 0-26Z" fill="${bodyColor}" stroke="#f7e9ff" stroke-width="2.5"/>` : `
      ${ears}<ellipse cy="-3" rx="21" ry="24" fill="${bodyColor}" stroke="#f7e9ff" stroke-width="2.5"/>
      <ellipse cy="10" rx="15" ry="12" fill="#fff0df"/>`}
    <circle cx="-7" cy="-7" r="2.5" fill="#292236"/><circle cx="7" cy="-7" r="2.5" fill="#292236"/>
    <path d="M-3 1Q0 4 3 1" fill="none" stroke="#6b4c69" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-13 16Q0 25 13 16" fill="none" stroke="#f0d7ff" stroke-width="2.5" stroke-linecap="round"/>
    ${isBattle ? `<path d="M-10-22-15-30-5-27M10-22 15-30 5-27" fill="none" stroke="#f3d899" stroke-width="2"/>` : ""}
    <circle cx="18" cy="-20" r="3" fill="#fff2b0"/></g></g>`;
}

function renderArt() {
  const battlepet = state.showBattlePet && state.battlePet
    ? companionSvg(state.battlePet, 83, 370, true)
    : "";
  const pet = state.pet ? companionSvg(state.pet, 356, 340, false) : "";
  const runeMark = {
    "Moon Sigil": `<circle cx="220" cy="494" r="10" fill="${state.color}"/><circle cx="225" cy="490" r="9" fill="#282233"/>`,
    "Solar Circuit": `<path d="m220 483 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${state.color}"/>`,
    "Wildwood Seal": `<path d="M220 504q-1-18 15-24-1 16-15 24m0-4q1-12-13-16 0 12 13 16" fill="${state.color}"/>`,
    "Void Glyph": `<path d="m220 482 11 6v12l-11 6-11-6v-12z" fill="none" stroke="${state.color}" stroke-width="3"/><circle cx="220" cy="494" r="3" fill="${state.color}"/>`
  }[state.rune];
  const rune = state.showRune ? `<g class="ground-rune">
    <ellipse cx="220" cy="498" rx="99" ry="25" fill="${state.color}" opacity=".09"/>
    <ellipse cx="220" cy="494" rx="85" ry="21" fill="none" stroke="${state.color}" stroke-width="2" opacity=".8"/>
    <ellipse cx="220" cy="494" rx="63" ry="15" fill="none" stroke="${state.color}" stroke-width="1.5" stroke-dasharray="4 5" opacity=".7"/>
    <path d="m178 494 10-7 2 14zm84 0-12-7-1 14zm-42 16 6-10h-12z" fill="${state.color}" opacity=".9"/>
    ${runeMark}
    <text x="220" y="533" text-anchor="middle" fill="#d8c8ed" opacity=".8" font-size="7" font-family="sans-serif" letter-spacing="2">${escapeHtml(state.rune.toUpperCase())}</text></g>` : "";
  const cape = state.cape.startsWith("No ") ? "" : `<path d="M185 222Q218 205 252 222L271 371Q231 392 171 369Z" fill="#39304f" stroke="${state.color}" stroke-width="3" opacity=".94"/>`;
  const helm = state.helm.startsWith("No ") ? "" : `<path d="M172 151Q177 112 218 112 263 112 267 154L248 172 240 147 220 157 199 147 190 172Z" fill="#4a3e62" stroke="${state.color}" stroke-width="3" stroke-linejoin="round"/><path d="M190 151Q218 167 250 151" fill="none" stroke="#f6db9d" stroke-width="3"/>`;
  const armorTone = state.armor.includes("Robes") ? "#4c3b66" : state.armor.includes("Coat") ? "#554234" : "#3e405a";
  const mainWeapon = weaponSvg(state.mainHand, 296, 284);
  const offWeapon = weaponSvg(state.offHand, 144, 284);
  art.innerHTML = `
    <defs>
      <linearGradient id="armor-gradient" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${state.color}"/><stop offset=".48" stop-color="${armorTone}"/><stop offset="1" stop-color="#292538"/></linearGradient>
      <linearGradient id="blade-gradient" x1="0" x2="1"><stop stop-color="#fff5c8"/><stop offset="1" stop-color="${state.color}"/></linearGradient>
    </defs>
    ${rune}
    ${cape}
    <g class="avatar-body">
      <path d="m190 325-19 113 25 0 29-97 25 97h25l-17-116" fill="#343040" stroke="#b09cc6" stroke-width="3" stroke-linejoin="round"/>
      <path d="m194 421 2 20-29 36 42 0 18-40 19 40 42 0-31-39-4-17" fill="#4a3b54" stroke="#d7b88c" stroke-width="3" stroke-linejoin="round"/>
      <path d="m183 226-28 15-13 57 19 5 19-38M251 226l29 15 13 57-19 5-19-38" fill="url(#armor-gradient)" stroke="${state.color}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M186 221Q219 205 254 221L266 329Q219 352 176 329Z" fill="url(#armor-gradient)" stroke="#d7c5e8" stroke-width="3" stroke-linejoin="round"/>
      <path d="m183 239 36 23 37-23-8 38-29 18-28-18z" fill="#292638" stroke="#f3d795" stroke-width="2"/>
      <path d="m219 265 11 22-11 20-12-20z" fill="${state.color}" stroke="#f8e6bc" stroke-width="2"/>
      <path d="M188 323Q218 340 254 323L251 342Q219 358 183 340Z" fill="#312a3b" stroke="#dfc18d" stroke-width="3"/>
      <path d="M191 171Q219 153 248 171L255 219Q220 239 184 219Z" fill="#e1ae8d" stroke="#4a3348" stroke-width="3"/>
      <ellipse cx="219" cy="151" rx="43" ry="48" fill="#edc1a0" stroke="#4a3348" stroke-width="3"/>
      <path d="M177 145Q179 103 220 103 257 104 263 142L251 133 244 117 232 133 210 116 192 137Z" fill="#4a304d" stroke="#b48bc4" stroke-width="3" stroke-linejoin="round"/>
      <path d="M189 153h15m30 0h15" stroke="#392c40" stroke-width="4" stroke-linecap="round"/>
      <path d="M203 176q16 12 31 0" fill="none" stroke="#a76472" stroke-width="2.5" stroke-linecap="round"/>
      <path d="m171 272-20 15-4 17 12 6 16-17M266 273l18 13 5 17-11 6-15-17" fill="#edc1a0" stroke="#4a3348" stroke-width="3" stroke-linejoin="round"/>
      <path d="M144 301q9-8 17 0l4 14q-10 9-22 0zM280 301q9-8 17 0l4 14q-10 9-22 0z" fill="#5a486e" stroke="${state.color}" stroke-width="2.5"/>
      ${helm}
    </g>
    ${offWeapon}${mainWeapon}${battlepet}${pet}
    <path d="M114 466h212" stroke="#a383c4" stroke-opacity=".16" stroke-width="1"/>`;
  art.dataset.motion = state.motion;
  art.classList.toggle("animation-paused", state.animationPaused);
  setStageMode(stageMode);
  document.querySelectorAll(".motion-choice").forEach((button) =>
    button.classList.toggle("selected", button.dataset.motion === state.motion)
  );
  $("#preview-title").textContent = state.name || "Untitled Loadout";
  $("#stage-caption").textContent = (state.name || "UNTITLED LOADOUT").toUpperCase();
  $("#weapon-count").textContent = getEquippedWeaponCount(state);
  $("#companion-count").textContent = getCompanionCount(state);
  $("#rune-status").textContent = state.showRune ? "ON" : "OFF";
  $("#motion-toggle").textContent = state.animationPaused ? "▶" : "Ⅱ";
  $("#motion-toggle").setAttribute("aria-label", state.animationPaused ? "Play animation" : "Pause animation");
}

function setStageMode(mode) {
  stageMode = mode;
  const isRuffle = mode === "ruffle";
  art.hidden = isRuffle;
  ruffleStage.hidden = !isRuffle;
  $("#stage").classList.toggle("ruffle-active", isRuffle);
  $("#stage-caption").hidden = isRuffle;
  $("#preview-stats").hidden = isRuffle;
  $("#load-swf").textContent = rufflePlayer ? "Load another" : "Open SWF";
}

async function openSwf(file) {
  if (!file) return;
  if (!isSwfFile(file)) {
    showToast("Choose a Flash .swf file.");
    return;
  }
  if (!window.RufflePlayer?.newest) {
    showToast("Ruffle could not start. Reload the app and try again.");
    return;
  }

  const placeholder = $("#ruffle-placeholder");
  const filebar = $("#ruffle-filebar");
  $("#ruffle-file-name").textContent = file.name;
  placeholder.innerHTML = '<span class="ruffle-spinner"></span><p>Loading Flash movie…</p>';
  placeholder.hidden = false;
  filebar.hidden = true;
  ruffleContainer.replaceChildren();
  setStageMode("ruffle");

  try {
    const ruffle = window.RufflePlayer.newest();
    rufflePlayer = ruffle.createPlayer();
    rufflePlayer.className = "ruffle-player";
    ruffleContainer.append(rufflePlayer);
    await rufflePlayer.ruffle().load({
      data: await file.arrayBuffer(),
      swfFileName: file.name
    });
    placeholder.hidden = true;
    filebar.hidden = false;
    $("#load-swf").textContent = "Load another";
  } catch (error) {
    ruffleContainer.replaceChildren();
    rufflePlayer = null;
    placeholder.innerHTML = `
      <span class="ruffle-mark">!</span>
      <h3>Could not open this file</h3>
      <p>${escapeHtml(error instanceof Error ? error.message : "Ruffle failed to load the SWF.")}</p>
      <button class="swf-button" id="select-swf" type="button">Choose another file</button>`;
    placeholder.hidden = false;
    filebar.hidden = true;
    $("#load-swf").textContent = "Open SWF";
    showToast("Ruffle couldn't load that Flash file.");
  }
}

function refresh() {
  renderEditor();
  renderArt();
  $("#loadout-name").value = state.name;
}

function updateSlot(slot, value) {
  if (slot === "rune") state = { ...state, rune: value };
  else state = equip(state, slot, value);
  saveState();
  refresh();
}

tabs.forEach((tab) => tab.addEventListener("click", () => {
  activeTab = tab.dataset.tab;
  renderEditor();
}));

content.addEventListener("change", (event) => {
  const select = event.target.closest("select[data-slot]");
  if (select) updateSlot(select.dataset.slot, select.value);
  const toggle = event.target.closest("input[data-toggle]");
  if (toggle) {
    state = { ...state, [toggle.dataset.toggle]: toggle.checked };
    saveState();
    refresh();
  }
});

content.addEventListener("click", (event) => {
  const swatch = event.target.closest("[data-color]");
  if (!swatch) return;
  state = { ...state, color: swatch.dataset.color };
  saveState();
  refresh();
});

$("#loadout-name").addEventListener("input", (event) => {
  state = { ...state, name: event.target.value };
  $("#preview-title").textContent = state.name || "Untitled Loadout";
  $("#stage-caption").textContent = (state.name || "UNTITLED LOADOUT").toUpperCase();
  saveState();
});

document.querySelectorAll(".motion-choice").forEach((button) => button.addEventListener("click", () => {
  state = { ...state, motion: button.dataset.motion };
  document.querySelectorAll(".motion-choice").forEach((choice) =>
    choice.classList.toggle("selected", choice === button)
  );
  saveState();
  renderArt();
}));

$("#load-swf").addEventListener("click", () => swfInput.click());
swfInput.addEventListener("change", () => {
  const [file] = swfInput.files ?? [];
  swfInput.value = "";
  void openSwf(file);
});
$("#back-to-character").addEventListener("click", () => {
  rufflePlayer = null;
  ruffleContainer.replaceChildren();
  $("#ruffle-filebar").hidden = true;
  $("#ruffle-placeholder").hidden = false;
  $("#ruffle-placeholder").innerHTML = `
    <span class="ruffle-mark">R</span>
    <h3>Play a Flash file</h3>
    <p>Choose an SWF from your device to preview it with Ruffle. Loadout controls apply to the character showcase.</p>
    <button class="swf-button" id="select-swf" type="button">Choose SWF file</button>`;
  setStageMode("character");
});
$("#ruffle-placeholder").addEventListener("click", (event) => {
  if (event.target.closest("#select-swf")) swfInput.click();
});

$("#motion-toggle").addEventListener("click", () => {
  state = { ...state, animationPaused: !state.animationPaused };
  saveState();
  renderArt();
});

$("#reset").addEventListener("click", () => {
  state = createDefaultState();
  activeTab = "gear";
  saveState();
  refresh();
  showToast("Loadout reset.");
});

$("#randomize").addEventListener("click", () => {
  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const mainHand = pick(equipmentOptions.mainHand);
  const offHand = pick(equipmentOptions.offHand.filter((item) => item !== mainHand));
  state = {
    ...state,
    helm: pick(equipmentOptions.helm),
    armor: pick(equipmentOptions.armor),
    cape: pick(equipmentOptions.cape),
    mainHand,
    offHand,
    color: pick(colorOptions).value
  };
  saveState();
  refresh();
  showToast("A fresh look, just for you.");
});

if ("serviceWorker" in navigator && location.protocol !== "file:" && !new URLSearchParams(location.search).has("native")) {
  navigator.serviceWorker.register("./sw.js").catch(() => showToast("Offline mode is unavailable in this browser."));
}

refresh();
