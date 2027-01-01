---
title: "What it can't do"
seo_title: "What DNS blocking and parental controls can't do"
description: "DNS blocking is a helpful layer, not complete security. See what goes around it, such as VPNs and mobile data, and how to close the gaps."
---

Blocking works by not giving a device the number it asks for
([how that works]({{ '/what-is-dns/' | relative_url }})). Anything that doesn't ask isn't stopped.

- **VPN apps and mobile data** go around it.
- **Encrypted DNS** goes around it. On Android, set Private DNS to off. For Apple devices,
  turn on **Turn off iCloud Private Relay** in Ferrite's settings.
- **Direct connections** to a number, without a name, aren't blocked.
- **Devices at home can still reach each other.**
- **Connections that are already open** can keep going for a while after a rule starts.

## What the history shows

It records the names of sites, not pages, videos or messages.

## Close more gaps

- In your router's firewall, block outgoing ports 53 and 853 for every device except the box.
- Use the parental controls on phones, consoles and apps too. Internet Matters has
  [step-by-step guides](https://www.internetmatters.org/parental-controls/).
- Talk with your kids about the rules. It works better than any filter.
