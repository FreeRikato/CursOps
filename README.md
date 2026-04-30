# Cursops

I am planning to build a telegram bot integrated with cursor sdk, the idea is that the telegram bot lives inside a telegram group and senior developer or people with appropriate permission can trigger the bot to kickoff agent work in ec2 vm.


Here is how the flow looks like:
```txt
Telegram Group/DM
  → Bot parses command
    → Task Router (repo mapping, RBAC)
      → @cursor/sdk Agent.create()
        → Cursor Cloud VM (sandbox + PR)
          → GitHub webhook
            → Bot posts PR link back to Telegram thread
```


- [ ] Phase 1: The "Hello World" (Local Bot + Local Agent)
**Goal:** Get a Telegram bot to trigger a Cursor Agent on your local machine.
*   **Step 1.1:** Create a Telegram Bot via `@BotFather` and set up a basic Node.js project with `telegraf` and `@cursor/sdk`.
*   **Step 1.2:** Hardcode a local directory path.
*   **Step 1.3:** Implement a simple `/test [prompt]` command that creates a **local** agent (`local: { cwd: ... }`) and returns the text result to Telegram.
*   **Success Metric:** You send `/test "What is in this folder?"` to the bot, and it replies with a summary of your local files.

- [ ] Phase 2: Security & Mapping (The "Task Router")
**Goal:** Control who can run commands and which repos they can target.
*   **Step 2.1:** Implement a simple RBAC. Create a list of `AUTHORIZED_USER_IDS`. The bot should ignore anyone not on that list.
*   **Step 2.2:** Create a "Repo Map" config file (e.g., `repos.json`).
    *   Example: `"backend" -> "https://github.com/org/api-repo"`
*   **Step 2.3:** Update the command to: `/run [repo-alias] [prompt]`.
*   **Success Metric:** An unauthorized user tries to run a command and gets a "Permission Denied" message. An authorized user triggers a command targeting a specific alias.

- [ ] Phase 3: The Cloud Jump (Cursor Cloud VM)
**Goal:** Move the agent execution from your laptop to Cursor’s Cloud infrastructure.
*   **Step 3.1:** Get your **Service Account API Key** from the Cursor Team Dashboard.
*   **Step 3.2:** Update your code to use `cloud` instead of `local` in `Agent.create()`.
*   **Step 3.3:** Enable `autoCreatePR: true` in the cloud options.
*   **Step 3.4:** Deploy this bot code to your **EC2 instance** (use PM2 to keep it running).
*   **Success Metric:** You send a command to the bot; it replies "Agent started (ID: bc-xxx)." You check your GitHub and see a new branch/PR being created by the agent.

- [ ] Phase 4: The Feedback Loop (Notifications)
**Goal:** Make the bot notify the group when the PR is actually ready.
*   **Step 4.1:** Implement "Wait and Notify." After `agent.send()`, use `run.wait()` to wait for the agent to finish.
*   **Step 4.2:** Extract the PR URL from `result.git.branches[0].prUrl`.
*   **Step 4.3:** (Advanced) Set up a simple Express endpoint on your bot to receive **GitHub Webhooks**. When GitHub sends a `pull_request` "opened" event, the bot matches the branch name and posts the link to the Telegram group.
*   **Success Metric:** The bot posts: *"Work complete! I've opened a PR here: [link]"* in the Telegram thread.

- [ ] Phase 5: Polishing & UX (Streaming & Images)
**Goal:** Improve the "Real-time" feel of the bot.
*   **Step 5.1:** Implement **Streaming Status**. Instead of waiting in silence, have the bot edit its message with status updates (e.g., "Cloning repo...", "Thinking...", "Applying fixes...").
*   **Step 5.2:** Support **Images**. Update the bot to handle photo uploads so you can send a screenshot of a UI bug and say `/fix [repo] Fix this alignment.`
*   **Step 5.3:** Implement **Persistence**. Save `agentId` and `message_thread_id` to a small SQLite database so if the bot restarts, it can still track active runs.
*   **Success Metric:** You can see the agent's "Thinking" status in real-time within the Telegram chat.

---

### Quick "Pro-Tips" for your build:
1.  **Use Telegram Threads:** If your group uses "Topics" (Threads), make sure your bot replies to the specific thread it was called in using `reply_to_message_id`.
2.  **Handle the 409:** The Cursor SDK documentation notes that cloud agents can be "Busy." Make sure Phase 3 includes a `try/catch` block to tell the user "Agent is currently busy, try again in a minute."
3.  **Cost Monitoring:** Since the SDK is token-based, add a simple logging mechanism in Phase 2 to track how many requests each user is making.
