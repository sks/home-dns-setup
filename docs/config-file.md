---
title: "Keep rules in a file"
seo_title: "Keep your home Wi-Fi rules in git"
description: "Keep your home Wi-Fi rules in one file, track changes in git, and apply them to Ferrite with a single command."
---

Instead of clicking through Ferrite, you can keep devices and rules in one file,
`home.toml`, and track its changes in git.

1. Make the file with the **[rule builder]({{ '/config/' | relative_url }})**, or copy the
   [example](https://github.com/sks/home-dns-setup/blob/main/home.example.toml) and edit it.
   The rule builder can also open a file you already have.
2. Put it in a folder on the box, or on any computer at home with Python 3.11 or newer.
   Download the script that applies it into the same folder:

```bash
curl -fO https://raw.githubusercontent.com/sks/home-dns-setup/main/apply.py
```

{:start="3"}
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
> is home. In your copy of this project, git ignores that file. Never
> put the API key in it.
