// Reading, checking and writing home.toml. No page code here, so Node can test it.

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// ── Writing ─────────────────────────────────────────────────────────────────

const str = (s) => JSON.stringify(s).replace(/\u007f/g, "\\u007f");
const list = (items) => `[${items.map(str).join(", ")}]`;
const key = (s) => (/^[A-Za-z0-9_-]+$/.test(s) ? s : str(s));

/** Days as "daily", "mon-fri" or "sat,sun". */
export function dayText(days) {
  const on = DAYS.filter((d) => days.includes(d));
  if (on.length === 7) return "daily";
  const first = DAYS.indexOf(on[0]);
  const run = on.every((d, i) => DAYS.indexOf(d) === first + i);
  return run && on.length > 2 ? `${on[0]}-${on.at(-1)}` : on.join(",");
}

export function toToml(state) {
  const out = [
    "# Made with the Home DNS rule builder. Apply it with:",
    "#   python3 apply.py home.toml",
    "",
    `ferrite = ${str(state.ferrite.trim())}`,
    "",
    "[devices]",
    ...state.devices.map((d) => `${key(d.name.trim())} = ${str(d.address.trim())}`),
  ];
  if (state.profiles.length) {
    out.push("", "# Each device gets the first profile below that is on now.");
  }
  for (const p of state.profiles) {
    const names = p.devices
      .map((id) => state.devices.find((d) => d.id === id)?.name.trim())
      .filter(Boolean);
    out.push("", "[[profiles]]", `name = ${str(p.name.trim())}`, `devices = ${list(names)}`);
    if (p.when.length) {
      out.push(`when = ${list(p.when.map((w) => `${dayText(w.days)} ${w.from}-${w.to}`))}`);
    }
    if (p.blockEverything) out.push("block_everything = true");
    if (p.allow.length) out.push(`allow = ${list(p.allow)}`);
    if (p.block.length) out.push(`block = ${list(p.block)}`);
    if (p.categories.length) out.push(`block_categories = ${list(p.categories)}`);
    if (p.services.length) out.push(`block_services = ${list(p.services)}`);
    if (p.safeSearch) out.push("safe_search = true");
    if (p.youtube !== "off") out.push(`youtube = ${str(p.youtube)}`);
  }
  return out.join("\n") + "\n";
}

// ── Checking ────────────────────────────────────────────────────────────────

const MAC = /^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i;
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^(?=.*:.*:)[0-9a-f:]+$/i;
export const isAddress = (s) => MAC.test(s) || IPV4.test(s) || IPV6.test(s);

/** A site name from whatever was pasted, or null: "https://Ring.com/x" → "ring.com". */
export function siteName(text) {
  const name = text.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/[/:?#].*$/, "");
  return /^(\*\.)?([a-z0-9_]([a-z0-9_-]*[a-z0-9])?\.)+[a-z0-9-]{2,}$/.test(name) ? name : null;
}

const slug = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** What stops the file from working, and what may surprise. Same rules as apply.py. */
export function check(state) {
  const errors = [];
  const warnings = [];
  if (!/^https?:\/\/[^\s/]+/.test(state.ferrite.trim())) {
    errors.push("Enter the address of your Ferrite box, such as http://192.168.1.10.");
  }
  if (!state.devices.length) errors.push("Add at least one device.");
  const names = new Set();
  const addresses = new Set();
  for (const d of state.devices) {
    const name = d.name.trim();
    const address = d.address.trim().toLowerCase().replaceAll("-", ":");
    if (!name) errors.push("Give every device a name.");
    else if (names.has(name)) errors.push(`Two devices are called "${name}".`);
    names.add(name);
    if (!isAddress(d.address.trim())) {
      errors.push(`"${name || "New device"}" needs an address such as aa:bb:cc:dd:ee:ff.`);
    } else if (addresses.has(address)) {
      errors.push(`Two devices have the address ${address}.`);
    }
    addresses.add(address);
  }
  const ids = new Set();
  const alwaysOn = new Map();
  for (const p of state.profiles) {
    const name = p.name.trim() || "New rule";
    const id = slug(p.name);
    if (!id) errors.push("Give every rule a name with letters or numbers.");
    else if (ids.has(id)) errors.push(`Two rules are called "${name}".`);
    ids.add(id);
    if (!p.devices.length) errors.push(`"${name}" needs at least one device.`);
    for (const w of p.when) {
      if (!w.days.length) errors.push(`"${name}": pick at least one day.`);
      if (!w.from || !w.to) errors.push(`"${name}": fill in both times.`);
      else if (w.from === w.to) errors.push(`"${name}" starts and ends at the same time.`);
    }
    const hidden = new Map();
    for (const d of p.devices) {
      const above = alwaysOn.get(d);
      if (above) hidden.set(above, [...(hidden.get(above) ?? []), d]);
      else if (!p.when.length) alwaysOn.set(d, name);
    }
    for (const [above, ids] of hidden) {
      const who = ids.map((i) => state.devices.find((d) => d.id === i)?.name).join(", ");
      warnings.push(
        `"${name}" will never apply to ${who}, because "${above}" is above it and always on. Move "${name}" up.`,
      );
    }
    const blocks =
      p.blockEverything || p.block.length || p.categories.length || p.services.length;
    if (!blocks && !p.safeSearch && p.youtube === "off") {
      warnings.push(`"${name}" doesn't block anything yet.`);
    }
  }
  return { errors: [...new Set(errors)], warnings };
}

// ── Reading ─────────────────────────────────────────────────────────────────

/** The part of TOML that home.toml uses: tables, text, true/false and lists of text. */
export function parseToml(text) {
  const tokens =
    /\s+|#[^\n]*|"(?:[^"\\\n]|\\.)*"|'[^'\n]*'|\[\[|\]\]|[[\]=,.]|[A-Za-z0-9_-]+/y;
  const list = [];
  let line = 1;
  while (tokens.lastIndex < text.length) {
    const at = tokens.lastIndex;
    const m = tokens.exec(text);
    if (!m) throw new Error(`Can't read line ${line}: ${text.slice(at).split("\n")[0]}`);
    if (!/^(\s|#)/.test(m[0])) list.push({ t: m[0], line });
    line += m[0].split("\n").length - 1;
  }
  let i = 0;
  const fail = () => {
    throw new Error(`Can't read line ${list[i]?.line ?? line}.`);
  };
  const take = (t) => (list[i]?.t === t ? list[i++] : fail());
  const string = (t) => {
    if (t[0] === "'") return t.slice(1, -1);
    try {
      return JSON.parse(t);
    } catch {
      return fail();
    }
  };
  const isString = (t) => t !== undefined && /^["']/.test(t);
  const name = () => {
    const t = list[i]?.t;
    if (isString(t)) return (i++, string(t));
    return t !== undefined && /^[A-Za-z0-9_-]+$/.test(t) ? list[i++].t : fail();
  };
  const value = () => {
    const t = list[i]?.t;
    if (isString(t)) return (i++, string(t));
    if (t === "true" || t === "false") return (i++, t === "true");
    take("[");
    const items = [];
    while (list[i]?.t !== "]") {
      if (!isString(list[i]?.t)) fail();
      items.push(string(list[i++].t));
      if (list[i]?.t !== "]") take(",");
    }
    i++;
    return items;
  };
  const root = {};
  let table = root;
  while (i < list.length) {
    if (list[i].t === "[[") {
      i++;
      const n = name();
      take("]]");
      if (n in root && !Array.isArray(root[n])) fail();
      (root[n] ??= []).push((table = {}));
    } else if (list[i].t === "[") {
      i++;
      const n = name();
      take("]");
      if (Object.hasOwn(root, n)) fail();
      table = root[n] = {};
    } else {
      const k = name();
      take("=");
      if (Object.hasOwn(table, k)) fail();
      Object.defineProperty(table, k, { value: value(), enumerable: true });
    }
  }
  return root;
}

let nextId = 1;
export const newId = () => nextId++;

/** The page's state from a home.toml. Groups become their separate devices. */
export function fromToml(text) {
  const c = parseToml(text);
  const known = ["ferrite", "devices", "groups", "profiles"];
  const odd = Object.keys(c).find((k) => !known.includes(k));
  if (odd) throw new Error(`Unknown setting "${odd}".`);
  const devices = Object.entries(c.devices ?? {}).map(([name, address]) => ({
    id: newId(),
    name,
    address: String(address),
  }));
  const groups = c.groups ?? {};
  const fields = [
    "name", "devices", "when", "block_everything", "allow", "block",
    "block_services", "block_categories", "safe_search", "youtube",
  ];
  const profiles = (c.profiles ?? []).map((p) => {
    const extra = Object.keys(p).find((k) => !fields.includes(k));
    if (extra) throw new Error(`Unknown setting "${extra}" in "${p.name}".`);
    const ids = (p.devices ?? []).flatMap((n) => groups[n] ?? [n]).map((n) => {
      const d = devices.find((x) => x.name === n);
      if (!d) throw new Error(`"${p.name}" names a device that isn't listed: "${n}".`);
      return d.id;
    });
    return {
      id: newId(),
      name: p.name ?? "",
      devices: [...new Set(ids)],
      when: (p.when ?? []).map(parseWhen),
      blockEverything: p.block_everything ?? false,
      allow: p.allow ?? [],
      block: p.block ?? [],
      services: p.block_services ?? [],
      categories: p.block_categories ?? [],
      safeSearch: p.safe_search ?? false,
      youtube: p.youtube ?? "off",
    };
  });
  return { ferrite: c.ferrite ?? "", devices, profiles };
}

function parseWhen(text) {
  const m = /^(\S+) +(\d\d:\d\d)-(\d\d:\d\d)$/.exec(text.trim().toLowerCase());
  const bad = new Error(`Can't read the time "${text}".`);
  if (!m) throw bad;
  const days = new Set(m[1] === "daily" ? DAYS : []);
  for (const part of m[1] === "daily" ? [] : m[1].split(",")) {
    const [a, b = a] = part.split("-");
    const from = DAYS.indexOf(a);
    const to = DAYS.indexOf(b);
    if (from < 0 || to < 0) throw bad;
    for (let n = 0; n <= (to - from + 7) % 7; n++) days.add(DAYS[(from + n) % 7]);
  }
  return { days: DAYS.filter((d) => days.has(d)), from: m[2], to: m[3] };
}
