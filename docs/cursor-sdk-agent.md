# Agent Creation

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
});
```

# Sending a Prompt

```typescript
const run = await agent.send("Find the bug in src/auth.ts");
for await (const event of run.stream()) {
  // handle events
}
```

# Agent Lifecycle

```typescript
// Create
const agent = await Agent.create({ /* ... */ });

// Use
const run = await agent.send("Task description");
await run.wait();

// Dispose
await agent[Symbol.asyncDispose]();
// Or with auto-disposal
await using agent = await Agent.create({ /* ... */ });
```

# SDK Agent Interface

```typescript
interface SDKAgent {
  readonly agentId: string;
  readonly model: ModelSelection | undefined;
  send(message: string | SDKUserMessage, options?: SendOptions): Promise<Run>;
  close(): void;
  reload(): Promise<void>;
  [Symbol.asyncDispose](): Promise<void>;
  listArtifacts(): Promise<SDKArtifact[]>;
  downloadArtifact(path: string): Promise<Buffer>;
}
```

# Listing Agents

```typescript
// List all agents
const { items, nextCursor } = await Agent.list();

// List local agents
const { items } = await Agent.list({ runtime: "local", cwd: process.cwd() });

// List cloud agents
const { items } = await Agent.list({ runtime: "cloud" });
```
