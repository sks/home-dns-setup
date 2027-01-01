---
title: "Switch your home over"
seo_title: "Use your own DNS for your whole home Wi-Fi"
description: "Point your router at your own DNS so your rules cover every device on your Wi-Fi, and learn how to undo it in a minute."
---

Do this once [one phone works]({{ '/install/' | relative_url }}).

In your router's settings, open the **DHCP** or **LAN** page (not WAN or Internet):

1. Set the primary DNS server to `192.168.1.10`.
2. Leave the secondary DNS empty, or enter `192.168.1.10` again. **Don't** enter
   another server such as `8.8.8.8`: devices would use it too and skip your rules.
3. If your router has IPv6 on, stop it from handing out its own IPv6 DNS server.
   Otherwise devices can skip your rules that way.
4. Save, then turn Wi-Fi off and on again on each device.

## If your router won't let you change DNS

Ferrite can hand out addresses instead.
Turn DHCP off on the router, then on in Ferrite's **DHCP** page. Never run both.

## Undo it

Set the router's DNS back to automatic.

## Next

Give the box [an easy name]({{ '/easy-names/' | relative_url }}), then [set your rules]({{ '/rules/' | relative_url }}).
