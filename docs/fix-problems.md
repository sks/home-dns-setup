---
title: "Fix problems"
seo_title: "Fix common home DNS problems"
description: "No internet, a device that is missing, or a rule that does nothing: quick fixes for common home DNS problems."
---

| Problem | Try this |
| --- | --- |
| The whole house has no internet | Check that the box is on. For a quick fix, set the router's DNS back to automatic. |
| It won't start: port 53 in use | Common on Ubuntu, where `systemd-resolved` uses it. See [Port 53 in use](#port-53-in-use). |
| A device isn't in **Clients** | Turn its Wi-Fi off and on. Check that it has no second DNS server, VPN or private DNS. |
| All devices look like one | Docker isn't using host networking. Use the compose file here, on Linux. |
| A rule doesn't work | Check the [profile order]({{ '/rules/' | relative_url }}) and the box's time, shown next to **Schedule**. Apps that are already connected can keep going for a while. |
| A device lost its rules | Its Wi-Fi address changed. In the phone's settings for your network, set the private Wi-Fi address to *Fixed*, or off. |

## Port 53 in use

On Ubuntu, set `DNSStubListener=no` in `/etc/systemd/resolved.conf`. Then point the
box at its real DNS servers, or it will lose its own internet names:

```bash
sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
```

```bash
sudo systemctl restart systemd-resolved
```

Then start Ferrite again.
