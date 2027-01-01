---
title: "Use an AI assistant"
seo_title: "Connect an AI assistant to your home DNS (MCP)"
description: "Connect Claude or another AI assistant to Ferrite over MCP to ask why a site is blocked or what a device looked up."
---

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

**To change rules,** let the assistant edit [`home.toml`]({{ '/config-file/' | relative_url }}), then review the change and
run `apply.py` yourself. Ferrite's MCP tools can't create profiles or schedules.
With **Allow changes** on they can block or allow sites, pause filtering and move
devices between profiles, but `apply.py` puts profiles back to what the file says.

## Before you turn it on

- **Your family's lookup history goes to the AI provider** when the assistant reads it.
- **The API key gives full control of Ferrite**, even with **Allow changes** off. That
  switch only limits the MCP tools. Only give the key to an assistant you trust.
