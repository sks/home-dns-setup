---
title: "Use easy names"
seo_title: "Open your home server by name, not IP address"
description: "Give your home DNS box a name such as myinternet.internal, and name your printer or storage too, so nobody has to remember IP addresses."
---

Nobody wants to remember `192.168.1.10`. Once your router [uses the box]({{ '/switch/' | relative_url }}),
you can open Ferrite by name instead. It already answers to one: `http://fe.te`.

These names only work at home. The box still needs its fixed address.

## Choose your own name

1. In Ferrite, go to **Settings → Panel**.
2. Set **Panel domain** to a name ending in `.internal`, such as `myinternet.internal`. This
   replaces `fe.te`.
3. Check that **Panel IPv4** is empty or shows the box's address, then save.
4. Open `http://myinternet.internal`. Type the `http://` the first time, or your browser may
   search for the name instead.

The ending `.internal` is reserved for private networks, so it can't clash with a real website.

## Name other things

On the **Custom DNS** page, add a record of type **A** with a name and an address:

| Name | Address |
| --- | --- |
| `printer.internal` | `192.168.1.20` |
| `nas.internal` | `192.168.1.30` |

Give each of these a fixed address on your router too, or the name will stop working when the
address changes. Names ending in `.internal` also work on devices set to
**Block everything except allowed**.

## Use a name before you change the router

Names ending in `.local` don't need Ferrite or your router. The box announces its own name on
your Wi-Fi, which helps on the first day, when you don't know its address yet.

On the box, install the program that does this. Raspberry Pi OS usually has it already:

```bash
sudo apt install avahi-daemon
```

Then name the box and restart it:

```bash
sudo hostnamectl set-hostname myinternet
```

```bash
sudo reboot
```

Now try `http://myinternet.local`.

Some Android phones and work laptops can't open `.local` names, so use the `.internal` name for
everyday use. Don't enter a `.local` name in Ferrite: most devices never ask DNS for those.
