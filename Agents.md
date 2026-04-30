# Agents

Programmatic agent workflows using Cursor SDK.

## Cursor SDK

Atomic notes on `@cursor/sdk` (public beta, released April 29, 2026).

| Topic | File |
|-------|------|
| Authentication | [cursor-sdk-auth](docs/cursor-sdk-auth.md) |
| Runtimes (Local / Cloud) | [cursor-sdk-runtimes](docs/cursor-sdk-runtimes.md) |
| Agent (create, send, lifecycle) | [cursor-sdk-agent](docs/cursor-sdk-agent.md) |
| Cloud Agents (resume, archive) | [cursor-sdk-cloud](docs/cursor-sdk-cloud.md) |
| Streaming Events | [cursor-sdk-streaming](docs/cursor-sdk-streaming.md) |
| MCP Servers | [cursor-sdk-mcp](docs/cursor-sdk-mcp.md) |
| Subagents | [cursor-sdk-subagents](docs/cursor-sdk-subagents.md) |
| Models | [cursor-sdk-models](docs/cursor-sdk-models.md) |
| Errors & Limitations | [cursor-sdk-errors](docs/cursor-sdk-errors.md) |
| Links | [cursor-sdk-links](docs/cursor-sdk-links.md) |

## Rule Types

| Type | Scope | Trigger |
|------|-------|---------|
| **Project Rules** | `.cursor/rules/*.mdc` | Version-controlled, glob-pattern or manual |
| **User Rules** | Cursor Settings → Rules | Global, applies to all projects |
| **Team Rules** | Cursor Dashboard | Org-wide, optional enforce |
| **AGENTS.md** | Project root or subdirectories | Plain markdown, no frontmatter |

## Quick Ref — Rule Frontmatter

```mdc
---
alwaysApply: true       # true = always, false = conditional
description: "RPC service conventions"
globs: src/services/**/*.ts
---
```

| alwaysApply | description | globs | Behavior |
|-------------|-------------|-------|----------|
| true | — | — | Always included |
| false | — | provided | Auto-attached when file matches glob |
| false | provided | omitted | Agent reads description, pulls when relevant |
| false | omitted | omitted | Only via @-mention |

## External Links

- [SDK Docs](https://cursor.com/docs/sdk/typescript)
- [Cookbook](https://github.com/cursor/cookbook)
- [Blog Announcement](https://cursor.com/blog/typescript-sdk)
