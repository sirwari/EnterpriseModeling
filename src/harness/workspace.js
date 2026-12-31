import { promises as fs } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { defineTool } from "./tools.js";

const ALLOWED_COMMANDS = new Set(["node", "npm", "python3", "ls", "cat", "pwd", "git"]);
const SHELL_META = /[;&|$`><(){}[\]\\!*?~\n\r]/;

function splitCommand(command) {
  const parts = command.trim().split(/\s+/);
  return { bin: parts[0], argv: parts.slice(1) };
}

// File + test tools rooted in a module workspace. Path traversal is rejected,
// commands are allowlisted and run without a shell.
export function createWorkspaceTools(root, { maxReadBytes = 200_000, runTimeoutMs = 20_000 } = {}) {
  const realRoot = path.resolve(root);
  const resolvePath = (p = ".") => {
    if (typeof p !== "string" || p.includes("\0")) throw new Error("invalid path");
    const full = path.resolve(realRoot, p);
    if (full !== realRoot && !full.startsWith(realRoot + path.sep)) throw new Error("path escapes workspace: " + p);
    return full;
  };

  const list = defineTool({
    name: "list_files",
    description: "List files and directories inside the module workspace. Use before reading to discover paths.",
    risk: "read",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "Directory relative to the module workspace (default .)." } },
      additionalProperties: false,
    },
    handler: async ({ path: rel = "." }) => {
      const dir = resolvePath(rel);
      const entries = await fs.readdir(dir, { withFileTypes: true });
      return entries
        .filter((e) => !e.name.startsWith(".git"))
        .map((e) => (e.isDirectory() ? e.name + "/" : e.name))
        .sort();
    },
  });

  const read = defineTool({
    name: "read_file",
    description: "Read a UTF-8 text file from the module workspace. Returns the content or an error if missing.",
    risk: "read",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "File path relative to the module workspace." } },
      required: ["path"],
      additionalProperties: false,
    },
    handler: async ({ path: rel }) => {
      const full = resolvePath(rel);
      const stat = await fs.stat(full);
      if (stat.size > maxReadBytes) throw new Error("file too large to read (" + stat.size + " bytes)");
      return { path: rel, content: await fs.readFile(full, "utf8") };
    },
  });

  const write = defineTool({
    name: "write_file",
    description: "Create or overwrite a UTF-8 text file in the module workspace. Always produces a revision proposal awaiting validation/approval.",
    risk: "write",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "File path relative to the module workspace." },
        content: { type: "string", description: "Full file content to write." },
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
    handler: async ({ path: rel, content }) => {
      const full = resolvePath(rel);
      await fs.mkdir(path.dirname(full), { recursive: true });
      await fs.writeFile(full, content, "utf8");
      return { path: rel, bytes: Buffer.byteLength(content) };
    },
  });

  const run = defineTool({
    name: "run_command",
    description: "Run an allowlisted command inside the module workspace (node, npm, python3, git, ls, cat, pwd). No shell operators.",
    risk: "execute",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "Command line, e.g. \"node --test tests/\"." },
        timeoutMs: { type: "integer", description: "Timeout in milliseconds (max 60000)." },
      },
      required: ["command"],
      additionalProperties: false,
    },
    handler: async ({ command, timeoutMs }) => {
      if (SHELL_META.test(command)) throw new Error("shell metacharacters are not allowed");
      const { bin, argv } = splitCommand(command);
      if (!ALLOWED_COMMANDS.has(bin)) throw new Error("command not allowed: " + bin);
      const timeout = Math.min(timeoutMs ?? runTimeoutMs, 60_000);
      return await new Promise((resolve) => {
        execFile(bin, argv, { cwd: realRoot, timeout, maxBuffer: 512 * 1024 }, (err, stdout, stderr) => {
          resolve({
            code: err?.code ?? 0,
            stdout: String(stdout).slice(0, 20_000),
            stderr: String(stderr).slice(0, 4_000),
          });
        });
      });
    },
  });

  return [list, read, write, run];
}
