# Cloud Agents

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

# Resuming Agents

```typescript
await using agent = await Agent.resume("bc-abc123", {
  apiKey: process.env.CURSOR_API_KEY!,
});
const run = await agent.send("Also update the changelog");
await run.wait();
```

Runtime auto-detected from ID prefix: `bc-` = cloud, otherwise local.

# Cloud Agent Lifecycle

```typescript
await Agent.archive(agentId);     // Soft-delete
await Agent.unarchive(agentId);   // Restore
await Agent.delete(agentId);      // Permanent deletion
```
