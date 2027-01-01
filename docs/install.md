---
title: "Install and test"
seo_title: "Install Ferrite on a Raspberry Pi or old laptop"
description: "Install Ferrite on a Raspberry Pi, mini PC or old laptop with Docker, then test it with one phone before changing your router."
---

Using a Mac? Follow [Use a Mac mini]({{ '/mac-mini/' | relative_url }}) instead, then come back to
[test with one phone](#test-with-one-phone).

Do this on the small computer, called "the box". Your Wi-Fi keeps working as before until
you [switch your home over]({{ '/switch/' | relative_url }}).

## Give the box a fixed address

In your router's settings, find **DHCP
reservation** (or "address reservation") and reserve an address for the box. If
it changed later, the whole house would lose internet.

## Install Docker

On the box, check that it is 64-bit. This should print `aarch64` or `x86_64`:

```bash
uname -m
```

Install Docker with the official guide for [Debian and 64-bit Raspberry Pi OS](https://docs.docker.com/engine/install/debian/)
or [Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

## Start Ferrite

Download the setup file. It is short, and you can
[read it first](https://github.com/sks/home-dns-setup/blob/main/docker-compose.yml):

```bash
mkdir -p ~/ferrite && cd ~/ferrite && curl -fO https://raw.githubusercontent.com/sks/home-dns-setup/main/docker-compose.yml
```

Then start Ferrite:

```bash
sudo docker compose up -d
```

The first start downloads Ferrite and can take a few minutes. Then open
`http://192.168.1.10` in a browser.

> **Set a password now**, in **Settings → Access control**. Until you do, anyone on your
> Wi-Fi can change the rules and read the history.

## Test with one phone

Don't change the router yet. On one phone, open the settings for your Wi-Fi
network, set DNS to manual, and enter `192.168.1.10` as the **only** server.

Open a few websites. The phone should appear under **Clients**, and its lookups
under **Query log**. If they don't, see [Fix problems]({{ '/fix-problems/' | relative_url }}).
