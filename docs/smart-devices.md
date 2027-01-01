---
title: "Protect smart devices"
seo_title: "Lock down cameras and smart devices at home"
description: "Let a camera, TV or smart plug reach only the addresses it needs, so it can do less harm if it is ever hacked."
---

A camera or smart plug only needs a few addresses. Allow those and block the rest,
so it can't look up anything else if it is ever hacked.

1. Use the device normally for about three days. Try all of its features.
2. Open **Query log**, filter by the device, and note the names it uses. Most
   belong to its maker, such as `ring.com` for a Ring camera.
3. Add a profile for that one device.
4. Under **Allow for these devices**, add the names. `ring.com` also covers
   `api.ring.com` and everything else under it.
5. Turn on **Block everything except allowed**, and save.
6. Check that the device still works. If not, look for blocked names in its
   **Query log** and add the ones it needs.

Don't allow `dns.google`, `cloudflare-dns.com` or similar names. They let a device
get around your rules. Be careful with shared names such as `amazonaws.com` too:
add the full name the device uses, not the short one.

Also put smart devices on your router's **guest network** if you can, as long as
they can still reach this box. Blocking DNS doesn't stop them from reaching your
other devices.
