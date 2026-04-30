# Cursor SDK

> Build programmatic agents with the same runtime, harness, and models that power Cursor.

**Status:** Public Beta (released April 29, 2026)
**Package:** `@cursor/sdk`
**Repository:** [cursor/cookbook](https://github.com/cursor/cookbook)

## Quick Start

```typescript
import { Agent } from "@cursor/sdk";

const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
});

const run = await agent.send("Summarize what this repository does");

for await (const event of run.stream()) {
  console.log(event);
}
```

## Authentication

Set `CURSOR_API_KEY` environment variable or pass `apiKey` directly.

- **User API key:** Cursor Dashboard → Integrations
- **Service account API key:** Team settings

Team Admin API keys are not yet supported.

## Runtimes

| Runtime | Description | Use Case |
|---------|-------------|----------|
| **Local** | Agent runs inline in Node process. Files from disk. | Dev scripts, CI checks against working tree |
| **Cloud (Cursor-hosted)** | Isolated VM with cloned repo. Cursor manages VMs. | Parallel agents, runs surviving disconnect |
| **Cloud (self-hosted)** | Same shape, but you manage VMs via self-hosted pool. | Code/secrets stay in your environment |

## Core Concepts

### Agent
Durable container holding conversation state, workspace config, and settings. Survives across multiple prompts.

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
});
```

### Run
One prompt submission. Owns its own stream, status, result, and cancellation.

```typescript
const run = await agent.send("Find the bug in src/auth.ts");
for await (const event of run.stream()) {
  // handle events
}
```

## Key Features

- **Streaming:** Real-time events via `run.stream()`
- **Cancellation:** `run.cancel()` stops the run
- **Per-run model override:** Pass model to `agent.send()`
- **MCP servers:** Configure inline or via file
- **Subagents:** Named subagents with own prompts/models
- **Hooks:** File-based `.cursor/hooks.json`
- **Artifacts:** List/download files from agent workspace (cloud only)

## Cloud Agents

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  cloud: {
    repos: [{ url: "https://github.com/your-org/your-repo", startingRef: "main" }],
    autoCreatePR: true,
  },
});

const run = await agent.send("Fix the auth token expiry bug");
console.log(`Started ${run.id}`);

// Reconnect later
const result = await (
  await Agent.getRun(run.id, { runtime: "cloud", agentId: run.agentId })
).wait();
console.log(result.git?.branches[0]?.prUrl);
```

Cloud agents run on dedicated VMs with sandboxing, clone your repo, and keep running when your laptop sleeps. They can open PRs, push branches, or attach demos when done.

## Streaming Events

```typescript
const run = await agent.send("Find the bug in src/auth.ts");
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

## SDK Agent Reference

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

## Agent Lifecycle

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
// Disposed automatically on block exit
```

## Resuming Agents

```typescript
await using agent = await Agent.resume("bc-abc123", {
  apiKey: process.env.CURSOR_API_KEY!,
});
const run = await agent.send("Also update the changelog");
await run.wait();
```

Runtime is auto-detected from ID prefix: `bc-` = cloud, otherwise local.

## Listing Agents

```typescript
// List all agents
const { items, nextCursor } = await Agent.list();

// List local agents
const { items } = await Agent.list({ runtime: "local", cwd: process.cwd() });

// List cloud agents
const { items } = await Agent.list({ runtime: "cloud" });
```

## Cloud Agent Lifecycle

```typescript
await Agent.archive(agentId);     // Soft-delete
await Agent.unarchive(agentId);   // Restore
await Agent.delete(agentId);      // Permanent deletion
```

## MCP Servers

### Local Agent

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
  mcpServers: {
    filesystem: {
      type: "stdio",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-filesystem", process.cwd()],
    },
  },
});
```

### Cloud Agent

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  cloud: { repos: [{ url: "https://github.com/your-org/your-repo" }] },
  mcpServers: {
    github: {
      type: "stdio",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-github"],
      env: { GITHUB_TOKEN: process.env.GITHUB_TOKEN! },
    },
  },
});
```

## Subagents

```typescript
const agent = await Agent.create({
  model: { id: "composer-2" },
  apiKey: process.env.CURSOR_API_KEY!,
  local: { cwd: process.cwd() },
  agents: {
    "code-reviewer": {
      description: "Expert code reviewer for quality and security.",
      prompt: "Review code for bugs, security issues, and proven approaches.",
      model: "inherit",
    },
    "test-writer": {
      description: "Writes tests for code changes.",
      prompt: "Write comprehensive tests for the given code.",
    },
  },
});
```

## Models

List available models:

```typescript
const models = await Cursor.models.list();
for (const model of models) {
  console.log(model.id, model.displayName);
}
```

Default: `composer-2` (specialized coding model, frontier-level at lower cost).

## Errors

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

## Known Limitations

- Inline `mcpServers` are not persisted across `Agent.resume()`. Pass again on resume.
- Artifact download not implemented for local agents.
- `local.settingSources` does not apply to cloud agents (always loads project/team/plugins).
- Hooks are file-based only (`.cursor/hooks.json`). No programmatic callbacks.
- Python SDK coming soon.

## Pricing

SDK runs follow standard token-based pricing, same as IDE and Cloud Agents. Usage shows up under SDK tag in team dashboard.

## Sample Projects

See [cursor/cookbook](https://github.com/cursor/cookbook):

- **Quickstart** - Minimal Node.js example
- **Prototyping tool** - Web app for scaffolding projects
- **Kanban board** - Agent-powered kanban with PR automation
- **Coding agent CLI** - Terminal interface for Cursor agents

## Sample Projects

The [cursor/cookbook](https://github.com/cursor/cookbook) repo contains runnable examples.

---

### 1. Quickstart

**Path:** `sdk/quickstart`
**Requirements:** Node.js 22+
**Run:** `pnpm install && pnpm dev`

A minimal local agent example. Creates an agent, sends one prompt, streams the response.

```typescript
import { Agent } from "@cursor/sdk"

const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY,
  name: "SDK quickstart",
  model: { id: process.env.CURSOR_MODEL ?? "composer-2" },
  local: { cwd: process.cwd() },
})

const prompt = "Explain this project in one paragraph."
const run = await agent.send(prompt)

for await (const event of run.stream()) {
  if (event.type !== "assistant") continue

  for (const block of event.message.content) {
    if (block.type === "text") {
      process.stdout.write(block.text)
    }
  }
}

await run.wait()
```

**Key patterns:**
- `Agent.create()` with `local: { cwd }` for local runtime
- `agent.send(prompt)` returns a Run
- `run.stream()` yields `SDKMessage` events
- Filter for `event.type === "assistant"` to get text blocks
- `run.wait()` ensures the run completes

---

### 2. Coding Agent CLI

**Path:** `sdk/coding-agent-cli`
**Requirements:** Bun 1.3+ (uses OpenTUI for interactive TUI)
**Run:** `bun run dev -- "task"` or `bun run dev` for interactive mode

A terminal CLI with two modes:
- **One-shot:** Pass prompt as argument or via stdin
- **Interactive TUI:** Full terminal UI with model switching

#### One-shot Usage

```bash
# Local agent
code-agent "Explain the auth flow"

# Cloud agent on a git repo
code-agent --model claude-4.6-opus "Add rate limiting"

# From stdin
printf "Review the recent changes" | code-agent
```

#### Interactive Commands (inside TUI)

| Command | Description |
|---------|-------------|
| `/local` | Switch to local workspace execution |
| `/cloud` | Switch to Cursor cloud execution |
| `/model` | Open model picker |
| `/reset` | Start fresh agent, clear context |
| `/exit`, `/quit` | Exit TUI |

#### Key Implementation Patterns

**Session abstraction** (`CodingAgentSession` class):

```typescript
export class CodingAgentSession {
  private agent: SDKAgent
  private mode: ExecutionMode = "local"
  private modelSelection: ModelSelection

  constructor(options: CodingAgentSessionOptions) {
    this.apiKey = options.apiKey
    this.cwd = options.cwd
    this.force = options.force
    this.mode = options.executionMode ?? "local"
    this.modelSelection = options.model
    this.agent = this.createAgent()
  }

  async sendPrompt({ prompt, onEvent }: SendPromptOptions) {
    await this.ensureAgentFresh()

    const run = await this.agent.send(buildPrompt(prompt), {
      ...(this.mode === "local" ? { model: this.modelSelection } : {}),
      ...(this.mode === "local" && this.force ? { local: { force: true } } : {}),
    })

    this.currentRun = run

    for await (const event of run.stream()) {
      emitSdkMessage(event, onEvent)
    }

    const result = await run.wait()
    // handle result...
  }
}
```

**Event normalization** — converts SDKMessage to app-specific events:

```typescript
function emitSdkMessage(event: SDKMessage, emit: (event: AgentEvent) => void) {
  switch (event.type) {
    case "assistant":
      for (const block of event.message.content) {
        if (block.type === "text") {
          emit({ type: "assistant_delta", text: block.text })
        }
      }
      break
    case "thinking":
      emit({ type: "thinking", text: event.text })
      break
    case "tool_call":
      emit({
        type: "tool",
        name: event.name,
        status: event.status,
      })
      break
    // ... more cases
  }
}
```

**Local ↔ Cloud switching:**

```typescript
private createAgent() {
  const options = {
    apiKey: this.apiKey,
    name: "Lightweight coding agent",
    model: this.modelSelection,
  }

  if (this.mode === "cloud") {
    const repository = detectCloudRepository(this.cwd)
    return Agent.create({
      ...options,
      cloud: { repos: [repository] },
    })
  }

  return Agent.create({
    ...options,
    local: { cwd: this.cwd },
  })
}
```

**Cloud repository detection from git:**

```typescript
function detectCloudRepository(cwd: string): CloudRepository {
  const remote = runGit(cwd, ["config", "--get", "remote.origin.url"])
  if (!remote) {
    throw new Error("Cloud mode requires a git repository with remote.origin.url.")
  }
  const url = normalizeGitHubRemote(remote)
  const branch = runGit(cwd, ["rev-parse", "--abbrev-ref", "HEAD"])
  const startingRef = branch && branch !== "HEAD" ? branch : undefined
  return startingRef ? { url, startingRef } : { url }
}
```

**Model listing with disambiguation:**

```typescript
async listModels(): Promise<ModelChoice[]> {
  const models = await Cursor.models.list({ apiKey: this.apiKey })
  // Dedupe and disambiguate models with same display name
  return dedupeModelChoices(models.flatMap(modelToChoices))
}
```

---

### 3. App Builder

**Path:** `sdk/app-builder`
**Requirements:** Next.js app with API key stored at `~/.app-builder/settings.json`
**Run:** `pnpm install && pnpm dev`

A web app that scaffolds React projects using a local Cursor agent with hot-reload preview.

#### Architecture

```
User → Next.js UI → Local Agent → Filesystem → Vite dev server → iframe preview
```

#### Key Features

1. **Per-session isolated workspace** — Each app builder session gets its own temp directory
2. **Vite React TypeScript template** — Pre-generated project structure
3. **Project name generation** — Uses a separate short-lived agent to generate names via XML tags
4. **Streaming events** — Real-time updates as the agent works

#### Session Management

```typescript
type BuilderSession = {
  id: string
  apiKey: string
  projectPath: string
  previewUrl: string
  port: number
  devProcess?: ChildProcess
  agent?: SDKAgent
}
```

#### Agent Creation for App Building

```typescript
async function getOrCreateAgent(session: BuilderSession) {
  session.agent = await Agent.create({
    apiKey: session.apiKey,
    model: { id: process.env.CURSOR_MODEL ?? "composer-2" },
    local: {
      cwd: session.projectPath,
      envVars: { BROWSER: "none" },  // Prevent browser popup
    },
  })
  return session.agent
}
```

#### Project Name Generation

Uses a separate agent to generate `<projectName>Concise Name</projectName>`:

```typescript
const agent = Agent.create({
  apiKey,
  model: { id: "composer-2" },
})

const run = await agent.send(buildProjectNamePrompt(context))
// Stream to collect text, extract XML tag
const rawName = extractProjectNameXml(assistantText)
const sanitized = sanitizeProjectName(rawName)
```

#### API Key Persistence

```typescript
const settingsPath = path.join(os.homedir(), ".app-builder", "settings.json")

export async function savePersistedCursorApiKey(apiKey: string) {
  const settings = await readPersistedSettings()
  settings.cursorApiKey = apiKey
  await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), { mode: 0o600 })
}
```

---

### 4. Agent Kanban

**Path:** `sdk/agent-kanban`
**Requirements:** Next.js, Cursor API key
**Run:** `pnpm install && pnpm dev`

A Linear-style kanban board for viewing and managing Cursor Cloud Agents.

#### Features

- **List cloud agents** with status, repo/branch, latest activity
- **Group by** status, repository, branch, or created date
- **Artifact previews** — Images/videos from agent workspace
- **Create new agents** from repo + prompt
- **Auto-create PR** option when creating agents

#### Core Data Flow

```typescript
// List agents
const response = await Agent.list({
  apiKey,
  runtime: "cloud",
  limit: 50,
  cursor: nextCursor,
})

// For each agent, fetch runs and artifacts
const agents = await Promise.all(
  rawAgents.map(async (rawAgent) => {
    const [runs, artifacts] = await Promise.all([
      listRunsForAgent(apiKey, agentId),
      listArtifactsForAgent(apiKey, agentId),
    ])
    return enrichAgentCard(rawAgent, runs, artifacts)
  })
)
```

#### Creating a Cloud Agent

```typescript
export async function createCloudAgent(
  apiKey: string,
  input: CreateAgentInput
): Promise<CreateAgentResponse> {
  const repository = await resolveRepository(apiKey, input.repositoryId)

  const createdAgent = await Agent.create({
    apiKey,
    name: input.name || prompt.slice(0, 80),
    model: input.modelId ? { id: input.modelId } : undefined,
    cloud: {
      repos: [{
        url: repository.url,
        ...(input.branch ? { startingRef: input.branch } : {}),
      }],
      autoCreatePR: input.autoCreatePR ?? true,
    },
  })

  // Immediately send the prompt to start the run
  if (createdAgent.send) {
    await createdAgent.send(input.prompt)
  }

  return { agent: normalizeAgent(createdAgent) }
}
```

#### Repository Listing

```typescript
// Repositories from Cursor API (cached 55s)
const response = await Cursor.repositories.list({ apiKey })
const repositories = normalizeRepositoryList(response)

// Cache in memory
repositoryCache.set(apiKey, {
  loadedAt: Date.now(),
  repositories,
  rawById,
})
```

#### Artifact Handling

```typescript
// List artifacts
const artifacts = await agent.listArtifacts()

// Download and proxy through API route
const response = await agent.downloadArtifact(path)
// Returns presigned URL or ArrayBuffer/Uint8Array

// Serve through local API to avoid CORS
const mediaUrl = `/api/agents/${agentId}/artifacts/media?path=${encodedPath}`
```

---

## Links

- [Documentation](https://cursor.com/docs/sdk/typescript)
- [Blog Announcement](https://cursor.com/blog/typescript-sdk)
- [Changelog](https://cursor.com/changelog/sdk-release)
- [Marketplace](https://cursor.com/marketplace/cursor/cursor-sdk)
- [Community Forum](https://forum.cursor.com/t/cursor-sdk-in-public-beta/159285)