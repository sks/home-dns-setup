---
title: "Before you start"
seo_title: "Checklist before you set up home Wi-Fi rules"
description: "A checklist for setting up home Wi-Fi rules: the equipment to get, what to check on your router, and how to list your devices."
---

Go through this list first. Nothing here changes your Wi-Fi yet. Your ticks are saved in this
browser only.

## Get the equipment

- [ ] A small computer that can stay **on all the time**: a Raspberry Pi 3 or newer,
      a mini PC, a [Mac mini]({{ '/mac-mini/' | relative_url }}) or an
      [old laptop]({{ '/old-laptop/' | relative_url }}). A computer running Windows won't work.
- [ ] Unless it is a Mac, **64-bit Linux** installed on it, such as Raspberry Pi OS (64-bit), Debian or
      Ubuntu.
- [ ] A network cable to connect it to your router, if possible.

## Check your router

- [ ] Sign in to its settings page. The address and password are often on a sticker
      on the router.
- [ ] Find the **DNS** setting on the **DHCP** or **LAN** page. If you can't change it,
      check that you can turn **DHCP** off instead. If you can do neither, you need
      a different router for the whole house, but can still set up devices one by one.
- [ ] Find **DHCP reservation** (or "address reservation").
- [ ] **Take photos of these pages** before changing anything, so you can put
      everything back.

## List your devices

- [ ] Write down each device you want rules for, and who uses it.
- [ ] On phones, tablets and laptops, set the **private Wi-Fi address** for your home
      network to *Fixed*, or off. Otherwise a device can change its ID and lose its rules.
- [ ] Then note each device's **MAC address**, from its Wi-Fi settings or the router's
      list of connected devices.

## Decide the rules

- [ ] Bedtime and homework hours, and which apps to block.
- [ ] Which devices must never be interrupted, such as a medical device, an alarm system
      or a work laptop. Ferrite blocks ads and malware for every device that uses it,
      even ones without rules. So in each of these devices' own network settings, set
      DNS to `1.1.1.1` instead of the box, if it lets you. If it doesn't, test it well
      after the switch.

## Get ready for the day

- [ ] Tell everyone at home what you are doing, and that lookups will be recorded.
- [ ] Pick a quiet hour when nobody has a work call or an exam.
- [ ] Have a phone with **mobile data**, so you can still read this page if the Wi-Fi
      stops working.
- [ ] Choose one phone to test with first.

The rest of this guide uses `192.168.1.10` for the small computer, called "the box". Use
your own box's address instead.
