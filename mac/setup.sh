#!/bin/sh
# Install or update Ferrite on a Mac that is always on, such as a Mac mini.
# Everything lives in ~/.ferrite. Run it as your normal user, not with sudo:
#
#   sh setup.sh              install or update, and start at every boot
#   sh setup.sh --no-start   only download it and write the settings
#   sh setup.sh --remove     stop it; settings and history stay in ~/.ferrite
#
# This runs Ferrite directly, not in Docker: Docker on a Mac hides which
# device is asking, so rules for single devices would not work.
set -eu

DIR="$HOME/.ferrite"
CONFIG="$DIR/.config/ferrite/config.toml"
LABEL=me.ferrite.server
PLIST="/Library/LaunchDaemons/$LABEL.plist"
GITHUB=https://github.com/koroblabs

say() { printf '%s\n' "$*"; }
die() { printf 'Error: %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = Darwin ] || die "this script is for macOS."
[ "$(id -u)" -ne 0 ] || die "run this as your normal user, without sudo."

stop_service() {
    sudo launchctl bootout "system/$LABEL" 2>/dev/null || return 0
    # bootout returns before Ferrite has saved its data and exited.
    n=0
    while sudo launchctl print "system/$LABEL" >/dev/null 2>&1 && [ $n -lt 30 ]; do
        sleep 1
        n=$((n + 1))
    done
}

case "${1:-}" in
    "" | --no-start) ;;
    --remove)
        stop_service
        sudo rm -f "$PLIST"
        say "Ferrite is stopped and won't start again. Your settings are still in $DIR."
        say "Set your router's DNS back to automatic, or your home will have no internet."
        exit 0
        ;;
    *) die "unknown option $1. Use --no-start or --remove." ;;
esac

case "$(uname -m)" in
    arm64) TARGET=aarch64-apple-darwin ;;
    x86_64) TARGET=x86_64-apple-darwin ;;
    *) die "this Mac's processor isn't supported." ;;
esac

# ── Download and verify ──────────────────────────────────────────────────────

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

latest() {
    url=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "$GITHUB/$1/releases/latest") ||
        die "can't reach GitHub."
    case "$url" in
        */tag/v*) printf '%s' "${url##*/}" ;;
        *) die "can't find the latest version of $1." ;;
    esac
}

# fetch <repo> <version> <file>: download it and check it against its checksum.
fetch() {
    base="$GITHUB/$1/releases/download/$2/$3"
    curl -fsSL "$base" -o "$TMP/$3" || die "can't download $3."
    want=$(curl -fsSL "$base.sha256" | cut -c1-64) || die "can't download the checksum of $3."
    have=$(shasum -a 256 "$TMP/$3" | cut -c1-64)
    [ ${#want} -eq 64 ] && [ "$want" = "$have" ] || die "$3 doesn't match its checksum. Nothing was installed."
}

SERVER=$(latest ferrite-server)
WEB=$(latest ferrite-web)
say "Downloading Ferrite $SERVER..."
fetch ferrite-server "$SERVER" "ferrite-$SERVER-$TARGET.tar.gz"
fetch ferrite-web "$WEB" dist.tar.gz
tar -xzf "$TMP/ferrite-$SERVER-$TARGET.tar.gz" -C "$TMP"
tar -xzf "$TMP/dist.tar.gz" -C "$TMP"
[ -f "$TMP/ferrite" ] && [ -f "$TMP/dist/index.html" ] || die "the download is incomplete."

# ── Install ──────────────────────────────────────────────────────────────────

mkdir -p "$DIR/bin" "$(dirname "$CONFIG")"
chmod 700 "$DIR"
install -m 755 "$TMP/ferrite" "$DIR/bin/ferrite.new"
mv "$DIR/bin/ferrite.new" "$DIR/bin/ferrite"
rm -rf "$DIR/web"
mv "$TMP/dist" "$DIR/web"
printf '%s\n' "${WEB#v}" > "$DIR/web.version"

if [ -f "$CONFIG" ]; then
    say "Keeping your settings in $CONFIG."
else
    cat > "$CONFIG" <<EOF
web_dir = "$DIR/web"

[dns]
bind_addr = "0.0.0.0:53"

[api]
bind_addr = "0.0.0.0:80"

[panel]
enabled = true
domain = "fe.te"

[storage]
path = "$DIR/ferrite.db"
log_retention_days = 30

[[upstream]]
type = "https"
url = "https://cloudflare-dns.com/dns-query"
bootstrap_ip = "1.1.1.1"

[[blocklist.lists]]
name = "StevenBlack"
url = "https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts"
enabled = true
EOF
    chmod 600 "$CONFIG"
fi

if [ "${1:-}" = --no-start ]; then
    say "Done. Run this script again without --no-start to start Ferrite."
    exit 0
fi

if ! grep -q '^password_hash' "$CONFIG"; then
    say ""
    say "Choose a password for Ferrite's web page. Everyone on your Wi-Fi can open that page."
    say "It stays hidden while you type."
    trap 'stty echo 2>/dev/null; rm -rf "$TMP"' EXIT
    trap 'exit 130' INT TERM
    stty -echo 2>/dev/null || true
    HOME="$DIR" "$DIR/bin/ferrite" passwd
    stty echo 2>/dev/null || true
    grep -q '^password_hash' "$CONFIG" || die "no password was set. Run this script again."
fi

# ── Start at every boot ──────────────────────────────────────────────────────

cat > "$TMP/service.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>$LABEL</string>
    <key>ProgramArguments</key><array><string>$DIR/bin/ferrite</string></array>
    <key>UserName</key><string>$(id -un)</string>
    <key>EnvironmentVariables</key><dict><key>HOME</key><string>$DIR</string></dict>
    <key>WorkingDirectory</key><string>$DIR</string>
    <key>RunAtLoad</key><true/>
    <key>KeepAlive</key><true/>
    <key>ProcessType</key><string>Interactive</string>
    <key>StandardOutPath</key><string>$DIR/ferrite.log</string>
    <key>StandardErrorPath</key><string>$DIR/ferrite.log</string>
</dict>
</plist>
EOF
plutil -lint -s "$TMP/service.plist"

say ""
say "Your Mac password is needed to start Ferrite at every boot."
sudo -v
stop_service
sudo install -o root -g wheel -m 644 "$TMP/service.plist" "$PLIST"
FIREWALL=/usr/libexec/ApplicationFirewall/socketfilterfw
if sudo "$FIREWALL" --getglobalstate | grep -q 'enabled'; then
    say "Letting Ferrite through the Mac's firewall."
    sudo "$FIREWALL" --add "$DIR/bin/ferrite" >/dev/null
    sudo "$FIREWALL" --unblockapp "$DIR/bin/ferrite" >/dev/null
fi
sudo launchctl bootstrap system "$PLIST"

# ── Check that it works ──────────────────────────────────────────────────────

IFACE=$(route -n get default 2>/dev/null | awk '/interface:/ { print $2 }')
ADDRESS=$(ipconfig getifaddr "$IFACE" 2>/dev/null || true)
[ -n "$ADDRESS" ] || die "this Mac has no network address. Connect it to your router."
n=0
until dig "@$ADDRESS" example.com +time=1 +tries=1 2>/dev/null | grep -q 'status: NOERROR'; do
    n=$((n + 1))
    if [ $n -ge 20 ]; then
        say "Ferrite isn't answering. The end of its log:"
        tail -n 15 "$DIR/ferrite.log" || true
        die "don't change your router yet."
    fi
    sleep 1
done
say ""
say "Ferrite is running. Open http://$ADDRESS and test with one phone before changing your router."
