# Streaming Events

```typescript
for await (const event of run.stream()) {
  switch (event.type) {
    case "assistant":
      for (const block of event.message.content) {
        if (block.type === "text") process.stdout.write(block.text);
      }
      break;
    case "thinking":
      process.stdout.write(event.text);
      break;
    case "tool_call":
      console.log(`[tool] ${event.name}: ${event.status}`);
      break;
    case "status":
      console.log(`[status] ${event.status}`);
      break;
  }
}
```

# Key Features

- Streaming via `run.stream()`
- Cancellation via `run.cancel()`
- Per-run model override via `agent.send()`
- MCP servers: configure inline or via file
- Subagents: named with own prompts/models
- Hooks: file-based `.cursor/hooks.json`
- Artifacts: list/download from workspace (cloud only)
