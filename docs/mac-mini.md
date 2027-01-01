---
title: "Use a Mac mini"
seo_title: "Run your home DNS on a Mac mini"
description: "Run Ferrite on an always-on Mac mini: keep the Mac awake, install with one script, and keep separate rules for each device."
---

A Mac mini that is always on works well. Here Ferrite runs directly on the Mac, **not in Docker**:
Docker on a Mac hides which device is asking, so you couldn't have different rules for each one.

## Get the Mac ready

1. **Connect it to your router with a cable**, if you can.
2. **Give it a fixed address.** In your router's settings, find **DHCP reservation** and reserve
   one for the Mac. If you set the address by hand on the Mac instead, pick one your router won't
   give to another device.
3. **Keep it awake, and have it start again after a power cut:**

```bash
sudo pmset -a sleep 0 autorestart 1
```

{:start="4"}
4. **Check FileVault** in **System Settings → Privacy & Security**. If it is on, the Mac waits for
   your password after a restart or power cut, and your home has no internet until you enter it.
   Turning it off avoids that, but then anyone who takes the Mac can read its files.
5. **Turn off Internet Sharing** in **System Settings → General → Sharing**, and quit VPN or DNS
   apps such as Cloudflare WARP. They can use the same port as Ferrite.

## Install Ferrite

Download the setup script. You can
[read it first](https://github.com/sks/home-dns-setup/blob/main/mac/setup.sh):

```bash
curl -fsSLo ~/ferrite-setup.sh https://raw.githubusercontent.com/sks/home-dns-setup/main/mac/setup.sh
```

Run it as your normal user, without `sudo`:

```bash
sh ~/ferrite-setup.sh
```

It downloads Ferrite, checks that the download is genuine, asks you to choose a password for
Ferrite's web page, and sets Ferrite to start whenever the Mac does. It asks for your Mac password once.
At the end it prints the address to open, such as `http://192.168.1.10`.

Everything is in the hidden folder `~/.ferrite`.

Next, [test with one phone]({{ '/install/' | relative_url }}#test-with-one-phone), and only then
[switch your home over]({{ '/switch/' | relative_url }}).

## Look after it

**Update:** run the script again. Your settings and history stay.

**Back up:** use **Settings → System** in Ferrite. The backup doesn't include history.

**See what it is doing:**

```bash
tail -n 50 ~/.ferrite/ferrite.log
```

**Remove it:** first set your router's DNS back to automatic. Then run:

```bash
sh ~/ferrite-setup.sh --remove
```

## If it doesn't start

The script shows the end of Ferrite's log. If it says an address is already in use, another app is
using port 53 or 80. This shows which:

```bash
sudo lsof -nP -iUDP:53 -iTCP:53 -iTCP:80 -sTCP:LISTEN
```

Quit that app, then run the script again.
