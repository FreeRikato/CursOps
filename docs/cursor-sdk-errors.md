# Errors

All SDK errors extend `CursorAgentError`:

```typescript
class CursorAgentError extends Error {
  readonly isRetryable: boolean;
  readonly code?: string;
  readonly cause?: unknown;
}
```

| Error | When |
|-------|------|
| `AuthenticationError` | Invalid API key, not logged in, insufficient permissions |
| `RateLimitError` | Too many requests or usage limits exceeded |
| `ConfigurationError` | Invalid model, bad request parameters |
| `IntegrationNotConnectedError` | Repo SCM provider not connected |

# Known Limitations

- Inline `mcpServers` not persisted across `Agent.resume()` — pass again on resume
- Artifact download not implemented for local agents
- `local.settingSources` does not apply to cloud agents (always loads project/team/plugins)
- Hooks are file-based only (`.cursor/hooks.json`). No programmatic callbacks
- Python SDK coming soon

# Pricing

- SDK runs follow standard token-based pricing (same as IDE and Cloud Agents)
- Usage shows up under SDK tag in team dashboard
