# Runtimes

- **Local**: Agent runs inline in Node process. Files from disk. Dev scripts, CI checks against working tree.
- **Cloud (Cursor-hosted)**: Isolated VM with cloned repo. Parallel agents, survives disconnect.
- **Cloud (self-hosted)**: Same shape, you manage VMs via self-hosted pool. Code/secrets stay in your environment.
