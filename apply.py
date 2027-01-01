#!/usr/bin/env python3
"""Apply a home.toml file to Ferrite. Needs Python 3.11 or newer, nothing else.

  python3 apply.py home.toml           show what would change, then ask
  python3 apply.py home.toml --check   only show what would change
  python3 apply.py home.toml --yes     apply without asking
  python3 apply.py home.toml --services   list the apps that can be blocked

If Ferrite has a password, set an API key in Settings > Access control. The
script asks for it, or reads it from the FERRITE_API_KEY variable.
"""

import argparse
import getpass
import ipaddress
import json
import os
import re
import sys
import tomllib
import urllib.error
import urllib.request

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
PROFILE_KEYS = {
    "name": str, "devices": list, "when": list, "block_everything": bool,
    "allow": list, "block": list, "block_services": list,
    "block_categories": list, "safe_search": bool, "youtube": str,
}
# Fields where the order means nothing, so a different order is no change.
UNORDERED = {"lists", "clients", "block", "allow", "services", "allowlists"}


class ConfigError(Exception):
    pass


class Ferrite:
    def __init__(self, url):
        self.base = url.rstrip("/") + "/api"
        self.key = os.environ.get("FERRITE_API_KEY", "")

    def call(self, method, path, body=None):
        headers = {"Content-Type": "application/json"}
        if self.key:
            headers["Authorization"] = f"Bearer {self.key}"
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(self.base + path, data, headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 401 and not self.key and sys.stdin.isatty():
                self.key = getpass.getpass("Ferrite API key: ").strip()
                if self.key:
                    return self.call(method, path, body)
            if e.code == 401:
                raise ConfigError("Ferrite needs an API key, or the key is wrong. "
                                  "Set one in Settings > Access control.") from None
            detail = e.read().decode(errors="replace")[:300]
            raise ConfigError(f"Ferrite refused {method} {path}: {detail}") from None
        except (OSError, ValueError) as e:
            raise ConfigError(f"Can't reach Ferrite at {self.base}: {e}") from None


def check_keys(table, allowed, where):
    for key in table:
        if key not in allowed:
            raise ConfigError(f'{where}: unknown setting "{key}". '
                              f"Use one of: {', '.join(sorted(allowed))}.")


def parse_address(name, value):
    """A MAC or IP address, spelled the way Ferrite spells it."""
    text = str(value).strip().lower()
    if re.fullmatch(r"[0-9a-f]{2}([:-][0-9a-f]{2}){5}", text):
        return text.replace("-", ":")
    try:
        return str(ipaddress.ip_address(text))
    except ValueError:
        raise ConfigError(f'Device "{name}": "{value}" is not a MAC or IP address.') from None


def parse_when(text, where):
    """"mon-fri 16:00-18:00" as a Ferrite schedule window."""
    bad = ConfigError(f'{where}: can\'t read the time "{text}". '
                      'Write it like "mon-fri 16:00-18:00" or "daily 21:30-07:00".')
    m = re.fullmatch(r"(\S+) +(\d\d:\d\d)-(\d\d:\d\d)", str(text).strip().lower())
    if not m:
        raise bad
    days = set()
    if m[1] != "daily":
        for part in m[1].split(","):
            first, _, last = part.partition("-")
            last = last or first
            if first not in DAYS or last not in DAYS:
                raise bad
            a, b = DAYS.index(first), DAYS.index(last)
            days.update(DAYS[(a + i) % 7] for i in range((b - a) % 7 + 1))
    for t in (m[2], m[3]):
        if int(t[:2]) > 23 or int(t[3:]) > 59:
            raise bad
    if m[2] == m[3]:
        raise ConfigError(f'{where}: "{text}" starts and ends at the same time.')
    return {"days": [d for d in DAYS if d in days], "from": m[2], "to": m[3]}


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")


def build(config, catalog, lists):
    """Turn the file into (devices, Ferrite profiles, warnings)."""
    check_keys(config, {"ferrite", "devices", "groups", "profiles"}, "Top of the file")
    devices = {n: parse_address(n, a) for n, a in config.get("devices", {}).items()}
    by_address = {}
    for name, address in devices.items():
        if address in by_address:
            raise ConfigError(f'Devices "{by_address[address]}" and "{name}" have the same address.')
        by_address[address] = name
    groups = config.get("groups", {})
    for name, members in groups.items():
        if name in devices:
            raise ConfigError(f'"{name}" is both a device and a group.')
        for member in members:
            if member not in devices:
                raise ConfigError(f'Group "{name}": there is no device "{member}".')

    services = {s["id"]: s["category"] for s in catalog["services"]}
    categories = set(services.values())
    profiles, warnings, ids = [], [], set()
    always_on = {}
    for n, p in enumerate(config.get("profiles", []), 1):
        where = f'Profile "{p.get("name", n)}"'
        check_keys(p, PROFILE_KEYS, where)
        for key, value in p.items():
            if type(value) is not PROFILE_KEYS[key]:
                kind = {list: "a list", bool: "true or false", str: "text"}[PROFILE_KEYS[key]]
                raise ConfigError(f'{where}: "{key}" must be {kind}.')
        pid = slug(p.get("name", ""))
        if not pid:
            raise ConfigError(f"{where}: it needs a name.")
        if pid in ids:
            raise ConfigError(f"{where}: two profiles have this name.")
        ids.add(pid)

        names = []
        for name in p.get("devices", []):
            if name not in devices and name not in groups:
                raise ConfigError(f'{where}: there is no device or group "{name}".')
            names += groups.get(name, [name])
        names = list(dict.fromkeys(names))
        if not names:
            raise ConfigError(f"{where}: it needs at least one device.")

        blocked = list(p.get("block_services", []))
        for s in blocked:
            if s not in services:
                raise ConfigError(f'{where}: unknown app "{s}". See them all with --services.')
        for c in p.get("block_categories", []):
            if c not in categories:
                raise ConfigError(f'{where}: unknown category "{c}". '
                                  f"Use one of: {', '.join(sorted(categories))}.")
            blocked += [s for s, category in services.items() if category == c]
        youtube = p.get("youtube", "off")
        if youtube not in ("off", "moderate", "strict"):
            raise ConfigError(f'{where}: youtube must be "off", "moderate" or "strict".')
        if "when" in p and not p["when"]:
            raise ConfigError(f'{where}: "when" is empty. Remove it if the profile is always on.')

        for name in names:
            if name in always_on:
                warnings.append(f'{where} never applies to "{name}": "{always_on[name]}" '
                                "is above it and always on.")
        if "when" not in p:
            always_on.update({name: p["name"] for name in names if name not in always_on})

        profiles.append({
            "id": pid, "name": p["name"].strip(), "clients": [devices[x] for x in names],
            # All ad and malware lists: a profile naming none would switch them off.
            "lists": lists, "allowlists": [],
            "allow": p.get("allow", []), "block": p.get("block", []),
            "services": list(dict.fromkeys(blocked)),
            "default_deny": p.get("block_everything", False),
            "safe_search": p.get("safe_search", False), "youtube_restricted": youtube,
            "schedule": [parse_when(w, where) for w in p.get("when", [])],
        })
    return devices, profiles, warnings


def comparable(profile):
    return {k: sorted(v) if k in UNORDERED else v for k, v in profile.items()}


def changes(current, wanted):
    old = {p["id"]: p for p in current}
    new = {p["id"]: p for p in wanted}
    out = [f'- remove profile "{p["name"]}"' for i, p in old.items() if i not in new]
    for i, p in new.items():
        if i not in old:
            out.append(f'+ add profile "{p["name"]}"')
            continue
        a, b = comparable(old[i]), comparable(p)
        fields = [k for k in b if a.get(k) != b[k]]
        if fields:
            out.append(f'~ change profile "{p["name"]}": {", ".join(fields)}')
    if [i for i in old if i in new] != [i for i in new if i in old]:
        out.append("~ change the order of profiles")
    return out


def main():
    parser = argparse.ArgumentParser(description="Apply a home.toml file to Ferrite.")
    parser.add_argument("file")
    parser.add_argument("--check", action="store_true", help="only show what would change")
    parser.add_argument("--yes", action="store_true", help="apply without asking")
    parser.add_argument("--services", action="store_true", help="list the apps that can be blocked")
    args = parser.parse_args()

    with open(args.file, "rb") as f:
        config = tomllib.load(f)
    url = config.get("ferrite")
    if not isinstance(url, str) or not url.startswith(("http://", "https://")):
        raise ConfigError('Set the address of your box: ferrite = "http://..."')
    ferrite = Ferrite(url)
    catalog = ferrite.call("GET", "/services")
    if args.services:
        for s in sorted(catalog["services"], key=lambda s: (s["category"], s["id"])):
            print(f'{s["category"]:10} {s["id"]:15} {s["name"]}')
        return 0

    live = ferrite.call("GET", "/blocklist/profiles")
    devices, profiles, warnings = build(config, catalog, live["available_lists"])
    aliases = {a.get("mac") or a.get("ip"): a["name"]
               for a in ferrite.call("GET", "/clients/aliases")["aliases"]}
    renames = {n: a for n, a in devices.items() if aliases.get(a) != n}

    for w in warnings:
        print(f"! {w}")
    profile_changes = changes(live["profiles"], profiles)
    plan = [f'+ name {a} "{n}"' for n, a in renames.items()] + profile_changes
    if not plan:
        print("Nothing to change.")
        return 0
    print("\n".join(plan))
    if args.check:
        return 0
    if not args.yes:
        if not sys.stdin.isatty():
            raise ConfigError("Nothing applied. Add --yes to apply without asking.")
        if input("Apply? [y/N] ").strip().lower() not in ("y", "yes"):
            print("Nothing applied.")
            return 0

    saved = True
    for name, address in renames.items():
        kind = "mac" if re.fullmatch(r"..(:..){5}", address) else "ip"
        saved &= ferrite.call("POST", "/clients/aliases", {kind: address, "name": name})["persisted"]
    if profile_changes:
        saved &= ferrite.call("PUT", "/blocklist/profiles", profiles)["persisted"]
    print("Applied." if saved else
          "Applied, but Ferrite couldn't save it, so a restart will undo it.")
    return 0 if saved else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ConfigError, OSError, tomllib.TOMLDecodeError) as e:
        sys.exit(f"Error: {e}")
