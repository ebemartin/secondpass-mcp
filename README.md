# SecondPass MCP server

An MCP server that lets any agent run the SecondPass verification check as a
tool. It runs locally, shells out to the installed `secondpass` CLI, and returns
the real output and exit code. No code leaves the machine.

Site: https://secondpass.dev
Verification pages: https://secondpass-skill.pages.dev/verify/

## Tools

| Tool | What it does |
|---|---|
| `secondpass_check` | Runs `secondpass check --changed`: weakened tests, CI edits, secrets, scope drift, missing imports, and the project tests. Exit 1 means the change fails. |
| `secondpass_scan` | Runs `secondpass scan .`: the static audit for authorization, payments, secrets, dependencies, and deployment surface. |
| `secondpass_review` | Runs `secondpass review --changed`: the reviewer context and diff. |
| `secondpass_license` | Shows the license or trial status. |

## Install in Claude Code

```bash
claude mcp add secondpass -- npx -y github:ebemartin/secondpass-mcp
```

## Install in Cursor, Windsurf, Cline, or another MCP client

Add this to the client's MCP config:

```json
{
  "mcpServers": {
    "secondpass": {
      "command": "npx",
      "args": ["-y", "github:ebemartin/secondpass-mcp"]
    }
  }
}
```

## Requirements

- Node.js 20 or newer.
- The SecondPass CLI on `PATH`. The first 7 days are free:
  - macOS / Linux: `curl -fsSL https://dl.secondpass.dev/install.sh | sh`
  - Windows: `irm https://dl.secondpass.dev/install.ps1 | iex`
  - Then, in the repository: `secondpass install .`

If the CLI is missing, the tool returns the install command instead of failing
silently.

## Privacy

The server runs on the user's machine. It reads the repository the CLI is
pointed at and returns the CLI's output to the agent. It does not upload code,
does not collect telemetry, and does not create an account.

## License

MIT. The SecondPass CLI is proprietary and is not included in this repository.
See `LICENSE`.
