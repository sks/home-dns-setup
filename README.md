# Home DNS setup

Control what each device on your Wi-Fi can reach, and when: kids' tablets, TVs,
cameras and anything else. It also keeps a searchable history of which device
looked up which site.

The software is [Ferrite](https://github.com/koroblabs/ferrite-server) (open source,
MIT), run from its ready-made Docker image. There is nothing to build. This repo adds
the setup guide and a way to keep your devices and rules in one file.

**[Create your config file in the browser](https://sks.github.io/home-dns-setup/)**

- [New to this? Start here](#new-to-this-start-here)
- [Before you start: checklist](#before-you-start)
- [Reuse an old laptop](#reuse-an-old-laptop)
- [1. Install](#1-install)
- [2. Test with one device](#2-test-with-one-device)
- [3. Switch the whole house over](#3-switch-the-whole-house-over)
- [4. Set rules](#4-set-rules)
- [Keep rules in a file](#keep-rules-in-a-file)
- [5. Protect smart devices](#5-protect-smart-devices)
- [6. Look up history](#6-look-up-history)
- [Use an AI assistant](#use-an-ai-assistant)
- [Looking after it](#looking-after-it)
- [If something goes wrong](#if-something-goes-wrong)
- [What this can't do](#what-this-cant-do)

## New to this? Start here

You don't need to know how the internet works to use this. Five minutes here will
make the rest easier, though.

### The internet works like phone calls

To call Grandma, you tap "Grandma" in your contacts. Your phone can't dial a name,
so it looks up her number and calls that.

The internet works the same way. Every website has a number, called an **IP
address**, such as `203.0.113.7`. People remember names like `youtube.com`, and
computers need the number. **DNS** is the contacts list that turns one into the other.

So when a child opens YouTube on a tablet:

1. The tablet asks DNS, "What's the number for `youtube.com`?"
2. DNS answers with the number.
3. The tablet connects to that number, and the video plays.

This happens in a fraction of a second, for every app and website. TVs, cameras and
smart plugs do it too, often when nobody is using them.

### What this project does

Normally your internet provider runs that contacts list and answers everyone. Here,
you keep your own at home, on a small computer, and **you decide who gets which
numbers**:

| Who asks | For the number of | Answer |
| --- | --- | --- |
| Tablet at 4 pm | `youtube.com` | Here you go |
| Tablet at 10 pm (bedtime) | `youtube.com` | No such number |
| Camera | its maker | Here you go |
| Camera | a stranger | No such number |

No number, no connection. It also writes down who asked for what, which gives you
the history.

The same comparison shows the limits:

- **It sees who was called, not what was said.** You can see that a tablet looked up
  `youtube.com`, but not which video it played.
- **Someone who already has the number can still call.** An app can sometimes connect
  without asking.
- **Someone can use a different contacts list.** Mobile data and VPN apps do that, so
  your rules don't apply to them.

### Words you will see

| Word | What it means |
| --- | --- |
| **Router** | The box that gives your home Wi-Fi. Often called the modem. |
| **IP address** | A device's or website's number. A device's number at home can change. |
| **MAC address** | A device's ID on your Wi-Fi, such as `aa:bb:cc:dd:ee:ff`. It is how rules find the right device. |
| **Domain** | A website's name, such as `youtube.com`. |
| **DNS** | The contacts list that turns names into numbers. |
| **DHCP** | How the router gives each device its number, and tells it which contacts list to use. |
| **Ferrite** | The program in this project that runs your own contacts list. |
| **Docker** | A way to run a program without installing all its parts yourself. |

### Learn more

- **Comic:** [How DNS works](https://howdns.works/) by DNSimple. The friendliest place
  to start.
- **Videos:** [What is the Internet?](https://www.youtube.com/watch?v=Dxcc6ycZ73M) and
  [IP Addresses & DNS](https://www.youtube.com/watch?v=5o8CwafCxnU) from Code.org. Good
  to watch with kids.
- **Article:** [How does the Internet work?](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work)
  by Mozilla.
- **More detail:** [What is DNS?](https://www.cloudflare.com/learning/dns/what-is-dns/)
  by Cloudflare.
- **For parents:** [Parental control guides](https://www.internetmatters.org/parental-controls/)
  by Internet Matters, for the settings on phones, consoles and apps. They work well
  alongside this.

**Not comfortable with the setup itself?** Installing takes some typing of commands.
Ask a technical friend to do steps 1 to 3. After that, you can manage the rules
in a web page.

## Before you start

Go through this list first. Nothing here changes your Wi-Fi yet. To tick things off,
print this page or copy the list into your notes.

**Get the equipment**

- [ ] A small computer that can stay **on all the time**: a Raspberry Pi 3 or newer,
      a mini PC, or an [old laptop](#reuse-an-old-laptop). A computer running macOS or Windows won't work, because Docker
      on those hides which device is asking.
- [ ] **64-bit Linux** installed on it, such as Raspberry Pi OS (64-bit), Debian or
      Ubuntu.
- [ ] A network cable to connect it to your router, if possible.

**Check your router**

- [ ] Sign in to its settings page. The address and password are often on a sticker
      on the router.
- [ ] Find the **DNS** setting on the **DHCP** or **LAN** page. If you can't change it,
      check that you can turn **DHCP** off instead. If you can do neither, you need
      a different router for the whole house, but can still set up devices one by one.
- [ ] Find **DHCP reservation** (or "address reservation").
- [ ] **Take photos of these pages** before changing anything, so you can put
      everything back.

**List your devices**

- [ ] Write down each device you want rules for, and who uses it.
- [ ] On phones, tablets and laptops, set the **private Wi-Fi address** for your home
      network to *Fixed*, or off. Otherwise a device can change its ID and lose its rules.
- [ ] Then note each device's **MAC address**, from its Wi-Fi settings or the router's
      list of connected devices.

**Decide the rules**

- [ ] Bedtime and homework hours, and which apps to block.
- [ ] Which devices must never be interrupted, such as a medical device, an alarm system
      or a work laptop. Ferrite blocks ads and malware for every device that uses it,
      even ones without rules. So in each of these devices' own network settings, set
      DNS to `1.1.1.1` instead of the box, if it lets you. If it doesn't, test it well
      after the switch.

**Get ready for the day**

- [ ] Tell everyone at home what you are doing, and that lookups will be recorded.
- [ ] Pick a quiet hour when nobody has a work call or an exam.
- [ ] Have a phone with **mobile data**, so you can still read this page if the Wi-Fi
      stops working.
- [ ] Choose one phone to test with first.

The examples below use `192.168.1.10` for the small computer, called "the box". Use
your own box's address instead.

## Reuse an old laptop

An old Windows laptop works well, and its battery keeps it running through short power
cuts. Most laptops from 2010 or later are fine. Using something else? Skip to
[Install](#1-install).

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

7. **Test it.** Find the laptop's address with `hostname -I`. From another computer, run
   `ssh yourname@that-address`, close the lid, and wait ten minutes. If you can still type
   commands, it works, and you can do the rest of the setup from that computer.

Leave it plugged in, on a hard surface with air around it. Look at the battery every few
months.

## 1. Install

**Give the box a fixed address.** In your router's settings, find **DHCP
reservation** (or "address reservation") and reserve an address for the box. If
it changed later, the whole house would lose internet.

On the box, check that it is 64-bit. This should print `aarch64` or `x86_64`:

```bash
uname -m
```

Install Docker with the official guide for [Debian and 64-bit Raspberry Pi OS](https://docs.docker.com/engine/install/debian/)
or [Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

Put the [docker-compose.yml](docker-compose.yml) from this repo in a folder on the
box, then start it from that folder:

```bash
sudo docker compose up -d
```

The first start downloads Ferrite and can take a few minutes. Then open
`http://192.168.1.10` in a browser.

> **Set a password now**, in **Settings → Access control**. Until you do, anyone on your
> Wi-Fi can change the rules and read the history.

## 2. Test with one device

Don't change the router yet. On one phone, open the settings for your Wi-Fi
network, set DNS to manual, and enter `192.168.1.10` as the **only** server.

Open a few websites. The phone should appear under **Clients**, and its lookups
under **Query log**. If they don't, see [below](#if-something-goes-wrong).

## 3. Switch the whole house over

In your router's settings, open the **DHCP** or **LAN** page (not WAN or Internet):

1. Set the primary DNS server to `192.168.1.10`.
2. Leave the secondary DNS empty, or enter `192.168.1.10` again. **Don't** enter
   another server such as `8.8.8.8`: devices would use it too and skip your rules.
3. If your router has IPv6 on, stop it from handing out its own IPv6 DNS server.
   Otherwise devices can skip your rules that way.
4. Save, then turn Wi-Fi off and on again on each device.

**Your router won't let you change DNS?** Ferrite can hand out addresses instead.
Turn DHCP off on the router, then on in Ferrite's **DHCP** page. Never run both.

**To undo it all,** set the router's DNS back to automatic.

## 4. Set rules

First give your devices clear names on the **Clients** page. Then go to
**Profiles → Add profile**, pick the devices, choose the settings and press
**Save profiles**.

| For | Schedule | Settings |
| --- | --- | --- |
| **Bedtime** | Every day, 21:30 to 07:00 | Turn on **Block everything except allowed** |
| **Homework** | Mon to Fri, 16:00 to 18:00 | In **Blocked services**, pick video, social and games. Turn on SafeSearch and set YouTube to Moderate. |
| **Kids** | None (always on) | Block the services you don't want. Turn on SafeSearch and set YouTube to Moderate. |

**The order matters.** Only one profile applies to a device at a time: the first
in the list that is on now. Use the arrows to put them in this order:

1. Bedtime
2. Homework
3. Kids

With Kids at the top, Bedtime and Homework would never take effect.

**Blocking a device right now:** make a profile with **Block everything except
allowed** on and no schedule, move it to the top, and add the device. The
**Pause** buttons do the opposite: they pause the *filtering*, so everything is allowed.

## Keep rules in a file

Instead of clicking through Ferrite, you can keep devices and rules in one file,
`home.toml`, and track its changes in git.

1. Create the file with the **[config page](https://sks.github.io/home-dns-setup/)**, or
   copy [home.example.toml](home.example.toml) and edit it. The page runs in your
   browser and sends nothing anywhere. It can also open a file you already have.
2. Put it next to [apply.py](apply.py), on the box or any computer at home with
   Python 3.11 or newer.
3. If you set a password, also set an **API key** in **Settings → Access control**.
   The script asks for it.
4. Apply the file:

```bash
python3 apply.py home.toml
```

It lists what will change and asks before doing it. To only look, add `--check`.

- **The file replaces all profiles in Ferrite**, including any you made there by
  hand. They are listed as "remove" before you confirm.
- Device names are added or changed, never removed.
- All of Ferrite's ad and malware lists stay on for every profile.

> **Keep `home.toml` in a private repo.** It shows your devices and when your family
> is home. This repo ignores that file so it isn't committed here by accident. Never
> put the API key in it.

## 5. Protect smart devices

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

## 6. Look up history

**Query log** shows which device looked up which name and when, including blocked
ones. Filter it by device, name or time.

It is kept for 30 days in a database on the box. To change that, go to
**Settings → General → Log retention**; `0` keeps it forever.

It records site names, not pages or messages. Tell the people in your home that
it is on.

## Use an AI assistant

Ferrite has a built-in [MCP](https://modelcontextprotocol.io) server, so assistants
such as Claude can answer "why doesn't this site work on the TV?" or "what did the
camera look up today?". It is off by default.

1. In **Settings → Access control**, set an **API key**.
2. Under **AI assistants (MCP)**, turn on **Allow assistants to connect**.
3. Connect your assistant. For Claude Code:

```bash
claude mcp add --transport http ferrite http://192.168.1.10/api/mcp --header "Authorization: Bearer YOUR_API_KEY"
```

Other assistants need to support Streamable HTTP and a custom header. Use the same
address and header. The assistant must run on your home network; don't open Ferrite
to the internet for this.

**To change rules,** let the assistant edit `home.toml`, then review the change and
run `apply.py` yourself. Ferrite's MCP tools can't create profiles or schedules.
With **Allow changes** on they can block or allow sites, pause filtering and move
devices between profiles, but `apply.py` puts profiles back to what the file says.

Before you turn it on:

- **Your family's lookup history goes to the AI provider** when the assistant reads it.
- **The API key gives full control of Ferrite**, even with **Allow changes** off. That
  switch only limits the MCP tools. Only give the key to an assistant you trust.

## Looking after it

Update, from the folder with `docker-compose.yml`:

```bash
sudo docker compose pull
```

```bash
sudo docker compose up -d --force-recreate
```

Back up your settings in **Settings → System**. The backup doesn't include history.

See what it is doing:

```bash
sudo docker compose logs --tail 50
```

## If something goes wrong

| Problem | Try this |
| --- | --- |
| The whole house has no internet | Check that the box is on. For a quick fix, set the router's DNS back to automatic. |
| It won't start: port 53 in use | Common on Ubuntu, where `systemd-resolved` uses it. See [Port 53 in use](#port-53-in-use). |
| A device isn't in **Clients** | Turn its Wi-Fi off and on. Check that it has no second DNS server, VPN or private DNS. |
| All devices look like one | Docker isn't using host networking. Use the compose file here, on Linux. |
| A rule doesn't work | Check the profile order and the box's time, shown next to **Schedule**. Apps that are already connected can keep going for a while. |
| A device lost its rules | Its Wi-Fi address changed. In the phone's settings for your network, set the private Wi-Fi address to *Fixed*, or off. |

### Port 53 in use

On Ubuntu, set `DNSStubListener=no` in `/etc/systemd/resolved.conf`. Then point the
box at its real DNS servers, or it will lose its own internet names:

```bash
sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
```

```bash
sudo systemctl restart systemd-resolved
```

Then start Ferrite again.

## What this can't do

DNS blocking is a useful layer, not complete security.

- **VPNs and mobile data** go around it.
- **Encrypted DNS** goes around it. On Android, set Private DNS to off. For Apple
  devices, turn on **Turn off iCloud Private Relay** in Ferrite's settings.
- **Direct connections** to an IP address, without a name, aren't blocked.
- **Devices at home can still reach each other.**

To close more gaps, block outgoing ports 53 and 853 in your router's firewall for
every device except this box.

## Credits

[Ferrite](https://github.com/koroblabs/ferrite-server) is made by Korob Labs and
licensed under MIT.
