import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { promises as fs } from "node:fs";
import path from "node:path";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(process.env.PROJECT_DIR || process.cwd());
const MAX_FILE_BYTES = 120_000;

function safePath(input: string): string {
  const resolved = path.resolve(ROOT, input || ".");
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
    throw new Error("Path is outside the selected project.");
  }
  return resolved;
}

export const toolDefinitions = [
  { type: "function", function: { name: "list_files", description: "List files and folders inside the project.", parameters: { type: "object", properties: { path: { type: "string", description: "Relative folder path; default ." } }, required: [] } } },
  { type: "function", function: { name: "read_file", description: "Read a UTF-8 text file inside the project.", parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } } },
  { type: "function", function: { name: "write_file", description: "Create or replace a UTF-8 text file inside the project. Ask before overwriting important files.", parameters: { type: "object", properties: { path: { type: "string" }, content: { type: "string" } }, required: ["path", "content"] } } },
  { type: "function", function: { name: "search_text", description: "Search project text files for a literal phrase.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "run_check", description: "Run a limited, predefined project check: npm test, npm run build, npm run check, node --test, or python -m pytest.", parameters: { type: "object", properties: { command: { type: "string", enum: ["npm test", "npm run build", "npm run check", "node --test", "python -m pytest"] } }, required: ["command"] } } },
  { type: "function", function: { name: "git_status", description: "Show the current Git status and short diff summary.", parameters: { type: "object", properties: {}, required: [] } } }
];

export async function executeTool(name: string, args: Record<string, unknown>): Promise<string> {
  try {
    if (name === "list_files") {
      const dir = safePath(String(args.path || "."));
      const entries = await fs.readdir(dir, { withFileTypes: true });
      return entries.slice(0, 200).map(e => (e.isDirectory() ? "[dir] " : "[file] ") + e.name).join("\n") || "(empty)";
    }
    if (name === "read_file") {
      const file = safePath(String(args.path || ""));
      const stat = await fs.stat(file);
      if (!stat.isFile() || stat.size > MAX_FILE_BYTES) throw new Error("File is not a regular file or is larger than 120 KB.");
      return await fs.readFile(file, "utf8");
    }
    if (name === "write_file") {
      const file = safePath(String(args.path || ""));
      const content = String(args.content ?? "");
      if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) throw new Error("Write blocked: file exceeds 120 KB.");
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, content, "utf8");
      return "Saved " + path.relative(ROOT, file);
    }
    if (name === "search_text") {
      const query = String(args.query || "");
      if (!query) throw new Error("Search query is empty.");
      const matches: string[] = [];
      async function walk(dir: string): Promise<void> {
        if (matches.length >= 80) return;
        for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
          if (["node_modules", ".git", "dist", ".venv", "__pycache__"].includes(ent.name)) continue;
          const full = path.join(dir, ent.name);
          if (ent.isDirectory()) await walk(full);
          else if (ent.isFile()) {
            try {
              const st = await fs.stat(full);
              if (st.size > 80_000) continue;
              const data = await fs.readFile(full, "utf8");
              if (data.includes(query)) matches.push(path.relative(ROOT, full));
            } catch { /* skip binary/unreadable files */ }
          }
        }
      }
      await walk(ROOT);
      return matches.join("\n") || "No matches found.";
    }
    if (name === "run_check") {
      const command = String(args.command || "");
      const allowed: Record<string, [string, string[]]> = {
        "npm test": ["npm", ["test"]],
        "npm run build": ["npm", ["run", "build"]],
        "npm run check": ["npm", ["run", "check"]],
        "node --test": ["node", ["--test"]],
        "python -m pytest": ["python", ["-m", "pytest"]]
      };
      const selected = allowed[command];
      if (!selected) throw new Error("That command is not on the safe check list.");
      const { stdout, stderr } = await execFileAsync(selected[0], selected[1], { cwd: ROOT, timeout: 90_000, maxBuffer: 1_000_000 });
      return (stdout + "\n" + stderr).slice(-18_000) || "Command completed.";
    }
    if (name === "git_status") {
      const { stdout } = await execFileAsync("git", ["status", "--short"], { cwd: ROOT, timeout: 10_000 });
      const { stdout: diff } = await execFileAsync("git", ["diff", "--stat"], { cwd: ROOT, timeout: 10_000 });
      return "STATUS\n" + (stdout || "Clean") + "\nDIFF\n" + (diff || "No unstaged diff");
    }
    throw new Error("Unknown tool: " + name);
  } catch (error) {
    return "Tool error: " + (error instanceof Error ? error.message : String(error));
  }
}

export const projectRoot = ROOT;
