import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { toolDefinitions, executeTool, projectRoot } from "./tools.js";

type Message = Record<string, unknown>;
const endpoint = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const model = process.env.AI_MODEL || "gpt-4o-mini";
const apiKey = process.env.AI_API_KEY;

if (!apiKey) {
  console.error("Missing AI_API_KEY. Copy .env.example to .env and add an API key.");
  process.exit(1);
}

const rl = readline.createInterface({ input, output });
const messages: Message[] = [{
  role: "system",
  content: `You are a careful coding agent working in: ${projectRoot}
Understand the project before editing. Make small, focused changes. Explain your plan briefly.
Use tools for project files; never claim a change or test succeeded unless the tool confirms it.
Do not read secrets (.env, credentials, private keys). Do not overwrite user work without explaining what will change.
Only run the predefined checks offered by tools. Ask the user before destructive or external actions.
Keep context compact: inspect only relevant files and summarize large outputs.`
}];

async function askModel(): Promise<Message> {
  const response = await fetch(endpoint + "/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + apiKey },
    body: JSON.stringify({ model, messages, tools: toolDefinitions, tool_choice: "auto", temperature: 0.2 })
  });
  if (!response.ok) throw new Error("AI API " + response.status + ": " + (await response.text()).slice(0, 1200));
  const data = await response.json() as { choices?: { message?: Message }[] };
  const message = data.choices?.[0]?.message;
  if (!message) throw new Error("The AI provider returned no message.");
  return message;
}

async function respond(): Promise<void> {
  for (let turn = 0; turn < 8; turn++) {
    const message = await askModel();
    messages.push(message);
    const calls = message.tool_calls as { id: string; function: { name: string; arguments: string } }[] | undefined;
    if (!calls?.length) {
      console.log("\n" + String(message.content || "(No text response)") + "\n");
      return;
    }
    for (const call of calls) {
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(call.function.arguments) as Record<string, unknown>; }
      catch { /* invalid arguments are passed as an empty object */ }
      console.log("  ↳ " + call.function.name);
      const result = await executeTool(call.function.name, args);
      messages.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
  console.log("Stopped after 8 tool rounds to keep resource use bounded. Ask me to continue.");
}

console.log("\nCLAUD-CODE 0.1 — lightweight coding agent");
console.log("Project: " + projectRoot);
console.log("Model: " + model + " | Type /exit to quit | Type /clear to reset history\n");

while (true) {
  const prompt = await rl.question("you> ");
  if (prompt.trim() === "/exit") break;
  if (prompt.trim() === "/clear") {
    messages.splice(1);
    console.log("Conversation cleared.\n");
    continue;
  }
  if (!prompt.trim()) continue;
  messages.push({ role: "user", content: prompt });
  try { await respond(); }
  catch (error) { console.error("\nError: " + (error instanceof Error ? error.message : String(error)) + "\n"); }
}
rl.close();
