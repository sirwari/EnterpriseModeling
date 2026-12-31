import { randomUUID } from "node:crypto";
import { promises as fs, realpathSync } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { defineTool, type ToolDef } from "./tools.ts";

const ALLOWED_COMMANDS = new Set(["node --version", "node --test", "npm test", "git status --short", "pwd", "ls"]);
const SHELL_META = /[;&|$`><(){}[\]\\!*?~\n\r]/;

function splitCommand(command: string) {
  const parts = command.trim().split(/\s+/);
  return { bin: parts[0] ?? "", argv: parts.slice(1) };
}

export interface WorkspaceToolsOptions { maxReadBytes?: number; runTimeoutMs?: number; }

export function createWorkspaceTools(root: string, { maxReadBytes = 200_000, runTimeoutMs = 20_000 }: WorkspaceToolsOptions = {}): ToolDef<any, any>[] {
  const realRoot = realpathSync(root);
  const resolvePath = async (p = ".") => {
    if (typeof p !== "string" || p.includes("\0")) throw new Error("invalid path");
    const full = path.resolve(realRoot, p);
    if (full !== realRoot && !full.startsWith(realRoot + path.sep)) throw new Error("path escapes workspace: " + p);
    let current = realRoot;
    for (const segment of path.relative(realRoot, full).split(path.sep)) {
      if (/^(?:\.git|\.env(?:\..*)?)$/i.test(segment)) throw new Error("protected path");
      current = path.join(current, segment);
      const stat = await fs.lstat(current).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== "ENOENT") throw err;
      });
      if (stat?.isSymbolicLink()) throw new Error("symlink not allowed");
    }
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
    handler: async ({ path: rel = "." }: { path?: string }) => {
      const entries = await fs.readdir(await resolvePath(rel), { withFileTypes: true });
      return entries
        .filter((e) => !e.name.startsWith(".git"))
        .map((e) => (e.isDirectory() ? e.name + "/" : e.name))
        .sort();
    },
  });

  const read = defineTool({
    name: "read_file",
    description: "Read a UTF-8 text file from the module workspace.",
    risk: "read",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "File path relative to the module workspace." } },
      required: ["path"],
      additionalProperties: false,
    },
    handler: async ({ path: rel }: { path: string }) => {
      const full = await resolvePath(rel);
      const stat = await fs.stat(full);
      if (stat.size > maxReadBytes) throw new Error("file too large to read (" + stat.size + " bytes)");
      return { path: rel, content: await fs.readFile(full, "utf8") };
    },
  });

  const write = defineTool({
    name: "write_file",
    description: "Create or overwrite a UTF-8 text file in the module workspace. Requires write approval.",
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
    handler: async ({ path: rel, content }: { path: string; content: string }) => {
      const full = await resolvePath(rel);
      await fs.mkdir(path.dirname(full), { recursive: true });
      const tmp = full + "." + randomUUID();
      await fs.writeFile(tmp, content, { flag: "wx" });
      try { await fs.rename(tmp, full); }
      finally { await fs.rm(tmp, { force: true }); }
      return { path: rel, bytes: Buffer.byteLength(content) };
    },
  });

  const run = defineTool({
    name: "run_command",
    description: "Trusted workspace only. Exact commands: " + [...ALLOWED_COMMANDS].join(", "),
    risk: "execute",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "Command line, e.g. \"node --test\"." },
        timeoutMs: { type: "integer", minimum: 1, description: "Timeout in milliseconds (max 60000)." },
      },
      required: ["command"],
      additionalProperties: false,
    },
    handler: async ({ command, timeoutMs }: { command: string; timeoutMs?: number }) => {
      if (SHELL_META.test(command)) throw new Error("shell metacharacters are not allowed");
      const { bin, argv } = splitCommand(command);
      if (!ALLOWED_COMMANDS.has(command)) throw new Error("command not allowed: " + bin);
      const timeout = Math.min(timeoutMs ?? runTimeoutMs, 60_000);
      return await new Promise((resolve) => {
        execFile(bin, argv, { cwd: realRoot, env: { PATH: process.env.PATH }, timeout, maxBuffer: 512 * 1024 }, (err, stdout, stderr) => {
          resolve({
            code: err ? err.code ?? 1 : 0,
            stdout: String(stdout).slice(0, 20_000),
            stderr: String(stderr).slice(0, 4_000),
          });
        });
      });
    },
  });

  return [list, read, write, run];
}
