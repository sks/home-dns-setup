---
title: "Reuse an old laptop"
seo_title: "Turn an old laptop into a home server"
description: "Turn an old Windows laptop into an always-on home server: install Debian, keep it awake with the lid closed, and check the battery."
---

An old Windows laptop works well, and its battery keeps it running through short power
cuts. Most laptops from 2010 or later are fine. Using something else? Skip to
[Install and test]({{ '/install/' | relative_url }}).

> **This erases everything on the laptop.** Copy off any photos and files you want first.

You also need a USB stick of 2 GB or more, which is erased too, and another computer
to prepare it.

1. **Check that the laptop is 64-bit.** In Windows, open **Settings → System → About**
   and look at **System type**. It should say "x64-based processor".
2. **Look at the battery.** If the case bulges or the touchpad is lifting, don't use the
   laptop. A swollen battery is a fire risk.
3. **Make the USB stick.** On the other computer, download the **amd64** network install
   image from [Debian](https://www.debian.org/distrib/netinst) and write it to the stick
   with [Etcher](https://etcher.io/).
4. **Start the laptop from the stick.** Plug the laptop into your router with a cable, put
   the stick in, turn it on, and press the boot menu key repeatedly. It is often F12, F9
   or Esc.
5. **Install Debian**, following the screens. These answers matter:
   - **Root password:** leave it **empty**. Your own account can then run the `sudo`
     commands in this guide.
   - **Disks:** use the entire disk, and check that it is the laptop's own disk.
   - **Software:** untick the desktop, and tick **SSH server** and **standard system
     utilities**.
6. **Keep it awake with the lid closed.** Sign in on the laptop and run these:

```bash
sudo mkdir -p /etc/systemd/logind.conf.d
```

```bash
printf '[Login]\nHandleLidSwitch=ignore\nHandleLidSwitchExternalPower=ignore\n' | sudo tee /etc/systemd/logind.conf.d/lid.conf
```

```bash
sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
```

```bash
sudo reboot
```

{:start="7"}
7. **Test it.** Find the laptop's address with `hostname -I`. From another computer, run
   `ssh yourname@that-address`, close the lid, and wait ten minutes. If you can still type
   commands, it works, and you can do the rest of the setup from that computer.

Leave it plugged in, on a hard surface with air around it. Look at the battery every few
months.
