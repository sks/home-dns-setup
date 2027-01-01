import { DAYS, check, fromToml, newId, siteName, toToml } from "./config.js";
import { SERVICES } from "./services.js";

const CATEGORY_NAMES = {
  video: "Video", social: "Social", gaming: "Games", messaging: "Messaging",
  music: "Music", ai: "AI", shopping: "Shopping",
};
const CATEGORIES = Object.keys(CATEGORY_NAMES).filter((c) => SERVICES[c]);

let state = { ferrite: "http://192.168.1.10", devices: [], profiles: [] };
let unsaved = false;

const form = document.getElementById("form");
const $ = (id) => document.getElementById(id);

// ── Page helpers ────────────────────────────────────────────────────────────

/** An element. Text goes in as text, never as HTML. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked" || k === "disabled") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/** Update the file, without touching the form: typing keeps its focus. */
function refresh() {
  const { errors, warnings } = check(state);
  const note = (kind, title, items) =>
    items.length &&
    h("div", { class: `note ${kind}` }, title, h("ul", {}, items.map((t) => h("li", {}, t))));
  $("problems").replaceChildren(
    ...[note("todo", "To finish:", errors), note("warn", "Check this:", warnings)].filter(Boolean),
  );
  $("preview").textContent = toToml(state);
  $("copy").disabled = $("download").disabled = errors.length > 0;
}

/** Change the state, then redraw the form with the focus where it was. */
function change(fn, focus) {
  const at = focus ?? document.activeElement?.getAttribute("data-k");
  fn?.();
  unsaved = true;
  render();
  if (at) form.querySelector(`[data-k="${CSS.escape(at)}"]`)?.focus();
}

const typed = (fn) => (e) => {
  fn(e.target.value);
  unsaved = true;
  refresh();
};
const flip = (items, x) => (items.includes(x) ? items.filter((i) => i !== x) : [...items, x]);
const chip = (k, label, on, onclick, cls = "", device) =>
  h("button", {
    type: "button", class: `chip ${cls}`, "data-k": k, "data-device": device,
    "aria-pressed": String(on), onclick,
  }, label);

// ── Devices ─────────────────────────────────────────────────────────────────

function addDevice() {
  const id = newId();
  change(() => state.devices.push({ id, name: "", address: "" }), `dn${id}`);
}

/** Rename in place. Redrawing here would swallow a click on the next button. */
function renameDevice(d, name) {
  d.name = name;
  for (const el of form.querySelectorAll(`[data-device="${d.id}"]`)) {
    el.textContent = name || "Unnamed device";
  }
}

function devicesSection() {
  return h("section", {},
    h("h2", {}, "1. Devices"),
    h("p", { class: "hint" },
      "Find a device's address on Ferrite's Clients page, or in its own Wi-Fi settings. " +
      "It looks like aa:bb:cc:dd:ee:ff. On phones, set the private Wi-Fi address to Fixed first."),
    state.devices.map((d) =>
      h("div", { class: "device" },
        h("input", {
          type: "text", value: d.name, placeholder: "kid-tablet", "aria-label": "Device name",
          autocomplete: "off", "data-k": `dn${d.id}`,
          oninput: typed((v) => renameDevice(d, v)),
        }),
        h("input", {
          type: "text", class: "mono", value: d.address, placeholder: "aa:bb:cc:dd:ee:ff",
          "aria-label": `Address of ${d.name || "the device"}`, autocomplete: "off",
          spellcheck: "false", "data-k": `da${d.id}`, oninput: typed((v) => (d.address = v)),
        }),
        h("button", {
          type: "button", class: "quiet icon", "aria-label": `Remove ${d.name || "device"}`,
          onclick: () => change(() => {
            state.devices = state.devices.filter((x) => x !== d);
            for (const p of state.profiles) p.devices = p.devices.filter((x) => x !== d.id);
          }),
        }, "✕"))),
    h("div", { class: "row" },
      h("button", { type: "button", "data-k": "add-device", onclick: addDevice }, "Add device")));
}

// ── Rules ───────────────────────────────────────────────────────────────────

const STARTERS = [
  { name: "Bedtime", text: "No internet overnight", top: true, set: {
    blockEverything: true, when: [{ days: [...DAYS], from: "21:30", to: "07:00" }] } },
  { name: "Homework", text: "No video, social media or games on weekday afternoons", top: true, set: {
    categories: ["video", "social", "gaming"], safeSearch: true, youtube: "moderate",
    when: [{ days: DAYS.slice(0, 5), from: "16:00", to: "18:00" }] } },
  { name: "Kids", text: "No social media, safer search, all day", set: {
    categories: ["social"], safeSearch: true, youtube: "moderate" } },
  { name: "Smart device", text: "A camera, TV or plug reaches only what it needs", set: {
    blockEverything: true } },
  { name: "", label: "Empty rule", text: "Choose everything yourself", set: {} },
];

function addRule(starter) {
  let name = starter.name;
  for (let n = 2; name && state.profiles.some((p) => p.name === name); n++) name = `${starter.name} ${n}`;
  const rule = {
    id: newId(), name, devices: [], when: [], blockEverything: false, allow: [], block: [],
    services: [], categories: [], safeSearch: false, youtube: "off",
    ...structuredClone(starter.set),
  };
  change(() => {
    // Timed rules go above always-on ones, or they would never apply.
    const firstAlways = state.profiles.findIndex((p) => !p.when.length);
    if (starter.top && firstAlways >= 0) state.profiles.splice(firstAlways, 0, rule);
    else state.profiles.push(rule);
  }, `rn${rule.id}`);
  form.querySelector(`[data-k="rn${rule.id}"]`)?.scrollIntoView({ block: "center" });
}

function sites(p, field, label, hint) {
  const k = `${field}${p.id}`;
  const error = h("p", { class: "note bad", role: "alert", hidden: "" });
  const input = h("input", {
    type: "text", class: "mono", placeholder: "example.com", "aria-label": label,
    autocomplete: "off", spellcheck: "false", "data-k": k,
    onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } },
  });
  const add = () => {
    const words = input.value.split(/[\s,]+/).filter(Boolean);
    const bad = words.filter((w) => !siteName(w));
    if (bad.length) {
      error.textContent = `Not a site name: ${bad.join(", ")}`;
      error.hidden = false;
      return;
    }
    change(() => (p[field] = [...new Set([...p[field], ...words.map(siteName)])]), k);
  };
  return h("fieldset", {},
    h("legend", {}, label),
    h("p", { class: "hint" }, hint),
    p[field].length > 0 && h("div", { class: "chips" }, p[field].map((s) =>
      h("button", {
        type: "button", class: "chip", "aria-label": `Remove ${s}`,
        onclick: () => change(() => (p[field] = p[field].filter((x) => x !== s)), k),
      }, `${s} ✕`))),
    h("div", { class: "row" }, input, h("button", { type: "button", onclick: add }, "Add")),
    error);
}

function timeWindow(p, w, i) {
  const k = `w${p.id}-${i}`;
  return h("div", { class: "window" },
    h("div", { class: "chips", role: "group", "aria-label": "Days" }, DAYS.map((d) =>
      chip(`${k}${d}`, d[0].toUpperCase() + d.slice(1), w.days.includes(d),
        () => change(() => (w.days = flip(w.days, d))), "day"))),
    h("input", { type: "time", value: w.from, "aria-label": "From", oninput: typed((v) => (w.from = v)) }),
    "to",
    h("input", { type: "time", value: w.to, "aria-label": "To", oninput: typed((v) => (w.to = v)) }),
    h("button", {
      type: "button", class: "quiet icon", "aria-label": "Remove this time",
      onclick: () => change(() => p.when.splice(i, 1), `addw${p.id}`),
    }, "✕"));
}

function ruleCard(p, i) {
  const move = (by) => () => change(() => {
    state.profiles.splice(i, 1);
    state.profiles.splice(i + by, 0, p);
  });
  const name = p.name || "rule";
  return h("article", { class: "card", "aria-label": name },
    h("div", { class: "card-head" },
      h("input", {
        type: "text", value: p.name, placeholder: "Rule name", "aria-label": "Rule name",
        autocomplete: "off", "data-k": `rn${p.id}`, oninput: typed((v) => (p.name = v)),
      }),
      h("button", { type: "button", class: "icon", disabled: i === 0, "data-k": `up${p.id}`, "aria-label": `Move ${name} up`, onclick: move(-1) }, "↑"),
      h("button", { type: "button", class: "icon", disabled: i === state.profiles.length - 1, "data-k": `dn-${p.id}`, "aria-label": `Move ${name} down`, onclick: move(1) }, "↓"),
      h("button", { type: "button", class: "quiet icon", "aria-label": `Remove ${name}`, onclick: () => change(() => state.profiles.splice(i, 1)) }, "✕")),
    h("fieldset", {},
      h("legend", {}, "Who"),
      state.devices.length
        ? h("div", { class: "chips" }, state.devices.map((d) =>
            chip(`p${p.id}d${d.id}`, d.name || "Unnamed device", p.devices.includes(d.id),
              () => change(() => (p.devices = flip(p.devices, d.id))), "", d.id)))
        : h("p", { class: "hint" }, "Add a device first.")),
    h("fieldset", {},
      h("legend", {}, "When"),
      p.when.length
        ? p.when.map((w, n) => timeWindow(p, w, n))
        : h("p", { class: "hint" }, "Always on."),
      p.when.some((w) => w.from && w.to && w.to < w.from) &&
        h("p", { class: "hint" }, "Runs past midnight. The days are the ones it starts on."),
      h("div", { class: "row" }, h("button", {
        type: "button", "data-k": `addw${p.id}`,
        onclick: () => change(() => p.when.push({ days: [...DAYS], from: "20:00", to: "22:00" })),
      }, p.when.length ? "Add another time" : "Only at certain times"))),
    h("label", { class: "check" },
      h("input", {
        type: "checkbox", checked: p.blockEverything, "data-k": `all${p.id}`,
        onchange: () => change(() => (p.blockEverything = !p.blockEverything)),
      }),
      h("span", {}, "Block everything",
        h("small", {}, "Only the sites you allow below will work."))),
    !p.blockEverything && h("fieldset", {},
      h("legend", {}, "Block apps"),
      CATEGORIES.map((c) => {
        const whole = p.categories.includes(c);
        return h("div", { class: "category" },
          h("span", {}, CATEGORY_NAMES[c]),
          h("div", { class: "chips" },
            chip(`c${p.id}${c}`, "All", whole, () => change(() => {
              p.categories = flip(p.categories, c);
              const ids = SERVICES[c].map(([id]) => id);
              p.services = p.services.filter((s) => !ids.includes(s));
            })),
            !whole && SERVICES[c].map(([id, label]) =>
              chip(`s${p.id}${id}`, label, p.services.includes(id),
                () => change(() => (p.services = flip(p.services, id)))))));
      })),
    !p.blockEverything && sites(p, "block", "Block other sites", "Also covers everything under a name."),
    sites(p, "allow", p.blockEverything ? "Allow only these sites" : "Always allow these sites",
      p.blockEverything
        ? "For a smart device, use the names in its Query log in Ferrite, such as ring.com."
        : "These work even if something else blocks them."),
    (!p.blockEverything || p.allow.length > 0) && h("fieldset", {},
      h("legend", {}, "Safer search"),
      h("label", { class: "check" },
        h("input", {
          type: "checkbox", checked: p.safeSearch, "data-k": `ss${p.id}`,
          onchange: () => change(() => (p.safeSearch = !p.safeSearch)),
        }),
        h("span", {}, "Filter results on Google, Bing and DuckDuckGo")),
      h("label", { class: "row" }, "YouTube restricted mode",
        (() => {
          const s = h("select", { "data-k": `yt${p.id}`, onchange: (e) => change(() => (p.youtube = e.target.value)) },
            h("option", { value: "off" }, "Off"),
            h("option", { value: "moderate" }, "Moderate"),
            h("option", { value: "strict" }, "Strict"));
          s.value = p.youtube;
          return s;
        })())));
}

function rulesSection() {
  return h("section", {},
    h("h2", {}, "2. Rules"),
    h("p", { class: "hint" }, "Each device follows the first rule in this list that is on now, so order matters."),
    state.profiles.map(ruleCard),
    h("p", { class: "label" }, "Add a rule"),
    h("div", { class: "starters" }, STARTERS.map((s) =>
      h("button", { type: "button", onclick: () => addRule(s) },
        h("strong", {}, s.label ?? s.name), h("small", {}, s.text)))));
}

// ── The rest ────────────────────────────────────────────────────────────────

const picker = h("input", { type: "file", accept: ".toml", hidden: "", onchange: async () => {
  const file = picker.files[0];
  picker.value = "";
  if (!file) return;
  if (unsaved && !confirm("Replace what you have entered with this file?")) return;
  try {
    const opened = fromToml(await file.text());
    change(() => (state = opened));
    unsaved = false;
  } catch (e) {
    alert(`This file couldn't be opened. ${e.message}`);
  }
} });

function boxSection() {
  return h("section", {},
    h("h2", {}, "3. Your Ferrite box"),
    h("label", { class: "row" }, "Address",
      h("input", {
        type: "text", class: "mono", value: state.ferrite, autocomplete: "off", spellcheck: "false",
        "data-k": "box", oninput: typed((v) => (state.ferrite = v)),
      })));
}

function render() {
  form.replaceChildren(
    h("div", { class: "row" },
      h("button", { type: "button", "data-k": "open", onclick: () => picker.click() }, "Open an existing home.toml"),
      picker),
    devicesSection(), rulesSection(), boxSection());
  refresh();
}

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(toToml(state));
    $("copy").textContent = "Copied";
  } catch {
    getSelection().selectAllChildren($("preview"));
    $("copy").textContent = "Press Ctrl+C";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 2000);
});

$("download").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([toToml(state)], { type: "application/toml" }));
  h("a", { href: url, download: "home.toml" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  unsaved = false;
});

addEventListener("beforeunload", (e) => unsaved && e.preventDefault());
render();
