---
title: "Update and back up"
description: "How to update Ferrite, back up your settings, and check what it is doing on your home network."
---

This is for Linux. On a Mac, see [Use a Mac mini]({{ '/mac-mini/' | relative_url }}#look-after-it).

## Update

Run these from the folder with `docker-compose.yml`. If you followed this guide, that is `~/ferrite`:

```bash
sudo docker compose pull
```

```bash
sudo docker compose up -d --force-recreate
```

## Back up

Back up your settings in **Settings → System**. The backup doesn't include history.

## See what it is doing

```bash
sudo docker compose logs --tail 50
```
