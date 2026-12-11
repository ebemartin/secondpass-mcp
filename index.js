#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { spawn } from "node:child_process";
import * as z from "zod/v4";

const server = new McpServer({ name: "secondpass", version: "0.1.0" });

const MAX_OUTPUT = 30000;

function runSecondPass(args, cwd) {
  return new Promise((resolve) => {
    const bin = process.platform === "win32" ? "secondpass.exe" : "secondpass";
    let child;
    try {
      child = spawn(bin, args, {
        cwd: cwd || process.cwd(),
        windowsHide: true,
        shell: false,
      });
    } catch (error) {
      resolve({ code: -1, stdout: "", stderr: String(error) });
      return;
    }
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (error) => {
      resolve({ code: -1, stdout, stderr: String(error) });
    });
    child.on("close", (code) => {
      resolve({ code: code ?? -1, stdout, stderr });
    });
  });
}

function format(args, result) {
  const parts = [
    `$ secondpass ${args.join(" ")}`,
    `exit ${result.code}`,
  ];
  if (result.stdout.trim()) parts.push(result.stdout.trim());
  if (result.stderr.trim()) parts.push(result.stderr.trim());
  let text = parts.join("\n\n");
  if (text.length > MAX_OUTPUT) text = text.slice(0, MAX_OUTPUT) + "\n\n[output truncated]";
  return text;
}

const missing = [
  "SecondPass CLI not found on PATH.",
  "",
  "Install it first (the first 7 days are free):",
  "  macOS / Linux: curl -fsSL https://dl.secondpass.dev/install.sh | sh",
  "  Windows: irm https://dl.secondpass.dev/install.ps1 | iex",
  "  Then, in the repository: secondpass install .",
].join("\n");

async function tool(args, cwd) {
  const result = await runSecondPass(args, cwd);
  if (result.code === -1 && /ENOENT|not found|not recognized/i.test(result.stderr)) {
    return { content: [{ type: "text", text: missing }], isError: true };
  }
  return {
    content: [{ type: "text", text: format(args, result) }],
    isError: result.code === 2 || result.code === 3,
  };
}

server.registerTool(
  "secondpass_check",
  {
    description: "Run SecondPass on the current change. It checks the diff for weakened tests, edited CI, secrets, scope drift, and missing imports, runs the project tests, and exits 1 when the change fails. Use before git commit or when the agent says the work is done.",
    inputSchema: z.object({
      cwd: z.string().optional().describe("Repository directory to check. Defaults to the server's working directory."),
    }),
  },
  async ({ cwd }) => tool(["check", "--changed"], cwd)
);

server.registerTool(
  "secondpass_scan",
  {
    description: "Run the SecondPass static audit on the whole project. Use when the user asks for a security or code audit, or when the change touches authorization, payments, secrets, or dependencies.",
    inputSchema: z.object({
      cwd: z.string().optional().describe("Project directory to scan. Defaults to the server's working directory."),
    }),
  },
  async ({ cwd }) => tool(["scan", "."], cwd)
);

server.registerTool(
  "secondpass_review",
  {
    description: "Print the SecondPass reviewer context and diff for the current change. Use when the project requires a recorded review before the check can pass.",
    inputSchema: z.object({
      cwd: z.string().optional().describe("Repository directory to review. Defaults to the server's working directory."),
    }),
  },
  async ({ cwd }) => tool(["review", "--changed"], cwd)
);

server.registerTool(
  "secondpass_license",
  {
    description: "Show the SecondPass license or trial status for this machine.",
    inputSchema: z.object({}),
  },
  async () => tool(["license"], undefined)
);

const transport = new StdioServerTransport();
await server.connect(transport);
