# Home DNS setup

Decide what each device on your home Wi-Fi can reach, and when. Set a bedtime for the kids'
tablets, keep homework hours quiet, lock down cameras, and see which device looked up what.

**[Read the guide](https://productionnotes.dev/home-dns-setup/)** ·
**[Build your rules](https://productionnotes.dev/home-dns-setup/config/)**

It runs [Ferrite](https://github.com/koroblabs/ferrite-server) (open source, MIT) from its
ready-made Docker image, on a Raspberry Pi, a mini PC or an old laptop. On a Mac mini it runs
without Docker.

## Start here

| | |
| --- | --- |
| New to this | [What is DNS?](https://productionnotes.dev/home-dns-setup/what-is-dns/) · [What it can't do](https://productionnotes.dev/home-dns-setup/limits/) |
| Set up | [Checklist](https://productionnotes.dev/home-dns-setup/checklist/) · [Old laptop](https://productionnotes.dev/home-dns-setup/old-laptop/) · [Mac mini](https://productionnotes.dev/home-dns-setup/mac-mini/) · [Install](https://productionnotes.dev/home-dns-setup/install/) · [Switch your home over](https://productionnotes.dev/home-dns-setup/switch/) |
| Use | [Rules](https://productionnotes.dev/home-dns-setup/rules/) · [Rules in a file](https://productionnotes.dev/home-dns-setup/config-file/) · [Smart devices](https://productionnotes.dev/home-dns-setup/smart-devices/) · [History](https://productionnotes.dev/home-dns-setup/history/) · [Easy names](https://productionnotes.dev/home-dns-setup/easy-names/) · [AI assistant](https://productionnotes.dev/home-dns-setup/ai-assistant/) |
| Help | [Update and back up](https://productionnotes.dev/home-dns-setup/upkeep/) · [Fix problems](https://productionnotes.dev/home-dns-setup/fix-problems/) |

## Know Docker already?

On a 64-bit Linux box with a fixed address, in a copy of this repo:

```bash
sudo docker compose up -d
```

Open `http://<box address>` and **set a password** in **Settings → Access control**. Then point
your router's DNS at the box.

## Files

- [docker-compose.yml](docker-compose.yml): runs Ferrite.
- [mac/setup.sh](mac/setup.sh): installs Ferrite on a Mac.
- [home.example.toml](home.example.toml): example devices and rules. Keep your real `home.toml`
  in a private repo.
- [apply.py](apply.py): applies `home.toml` to Ferrite.
- [docs](docs): the website. Each page is a Markdown file.
