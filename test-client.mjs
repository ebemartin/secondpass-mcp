import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["index.js"],
  cwd: process.cwd(),
});

const client = new Client({ name: "secondpass-mcp-test", version: "0.1.0" });
await client.connect(transport);

const tools = await client.listTools();
console.log("TOOLS", tools.tools.map((tool) => tool.name).join(", "));

const license = await client.callTool({ name: "secondpass_license", arguments: {} });
console.log("LICENSE", JSON.stringify(license).slice(0, 800));

await client.close();
