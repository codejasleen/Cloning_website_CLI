import "dotenv/config";
import * as readline from "readline";
import Groq from "groq-sdk";

import {
  executeCommand,
  getGithubDetailsAboutUser,
  getTheWeatherOfCity,
  openHtmlInBrowser,
  writeProjectFile,
  OUTPUT_DIR,
} from "./tools.js";

function extractJsonObject(text) {
  const raw = String(text ?? "").trim();
  const matches = raw.match(/\{[\s\S]*\}/g);

  if (!matches || matches.length === 0) {
    throw new Error("No JSON object in model reply.");
  }

  let lastError = null;
  for (const candidate of matches.reverse()) {
    try {
      return JSON.parse(candidate);
    } catch (e) {
      lastError = e;
    }
  }

  throw new Error("Failed to parse JSON: " + (lastError?.message ?? "unknown error"));
}

function toObserveString(result) {
  if (typeof result === "object" && result !== null) {
    try {
      return JSON.stringify(result);
    } catch {
      return String(result);
    }
  }

  return String(result);
}

const tool_map = {
  getTheWeatherOfCity,
  getGithubDetailsAboutUser,
  executeCommand,
  writeProjectFile,
  openHtmlInBrowser,
};

async function invokeTool(name, rawArgs) {
  const fn = tool_map[name];

  if (!fn) {
    return {
      ok: false,
      text: "This tool is not available",
    };
  }

  try {
    if (
      name === "getTheWeatherOfCity" ||
      name === "getGithubDetailsAboutUser"
    ) {
      return {
        ok: true,
        text: toObserveString(await fn(String(rawArgs ?? "").trim())),
      };
    }

    if (name === "executeCommand") {
      return {
        ok: true,
        text: await fn(String(rawArgs ?? "")),
      };
    }

    if (
      name === "writeProjectFile" ||
      name === "openHtmlInBrowser"
    ) {
      let obj;

      try {
        obj =
          typeof rawArgs === "string"
            ? JSON.parse(rawArgs)
            : rawArgs;
      } catch {
        return {
          ok: false,
          text:
            'Invalid JSON for tool_args. Use {"path":"...","content":"..."} or {"path":"index.html"}',
        };
      }

      const path = obj?.path ?? obj?.relativePath ?? "";

      if (name === "writeProjectFile") {
        const text = await writeProjectFile(
          path,
          obj?.content ?? ""
        );

        return {
          ok: true,
          text,
        };
      }

      return {
        ok: true,
        text: await openHtmlInBrowser(path || "index.html"),
      };
    }

    return {
      ok: true,
      text: await fn(rawArgs),
    };
  } catch (e) {
    return {
      ok: false,
      text: e?.message ?? String(e),
    };
  }
}

function buildSystemPrompt() {
  const out = OUTPUT_DIR.replace(/\\/g, "/");

  return `
You are an AI Assistant who works on START, THINK, TOOL, OBSERVE, and OUTPUT steps.

Break the user's request into smaller steps.

Multiple THINK steps are required before OUTPUT.

Respond with EXACTLY ONE valid JSON object.
No markdown. No code fences. No explanations. No text before or after JSON.

Primary capability: building professional marketing landing pages.

When building a site:
- Produce a MODERN and visually impressive landing page.
- Use professional UI, responsive design, and modern typography.
- Use semantic HTML, Flexbox/Grid, and CSS animations.
- Generate: index.html, styles.css, script.js.
- Link CSS/JS in HTML.
- Use multiple writeProjectFile calls.
- Required sections: Header, Hero, Features, Testimonials, Footer.

Working directory:
${out}

After all files exist, call openHtmlInBrowser with {"path":"index.html"}.
Finally, use OUTPUT to summarize.

Tools:
1. getTheWeatherOfCity(cityname: string)
2. getGithubDetailsAboutUser(username: string)
3. executeCommand(cmd: string)
4. writeProjectFile({"path": string, "content": string})
5. openHtmlInBrowser({"path": string})

Rules:
1. Follow JSON format only.
2. One step per message.
3. Wait for OBSERVE before next TOOL.
4. You may use THINK steps to plan.

Output shape:
{
  "step": "START" | "THINK" | "TOOL" | "OUTPUT",
  "content": "string",
  "tool_name": "string",
  "tool_args": "string"
}

IMPORTANT:

For TOOL steps:
- tool_args MUST ALWAYS be a VALID JSON STRING
- Never plain text
- Never objects
- Always escaped JSON strings

Examples:

{
  "step":"TOOL",
  "content":"Creating HTML file",
  "tool_name":"writeProjectFile",
  "tool_args":"{\\"path\\":\\"index.html\\",\\"content\\":\\"<html>Hello</html>\\"}"
}

{
  "step":"TOOL",
  "content":"Opening browser",
  "tool_name":"openHtmlInBrowser",
  "tool_args":"{\\"path\\":\\"index.html\\"}"
}
Do NOT overwrite the same file repeatedly with incomplete content.
Write complete final file content in each writeProjectFile call.
CSS must contain substantial styling, not minimal styling.
Never emit OBSERVE as assistant.
`.trim();
}

async function promptLine() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((res) => {
    rl.question("\\nYou> ", (line) => {
      rl.close();
      res(line);
    });
  });
}

async function runOneTurn(messages, client) {
  const model =
    process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const maxSteps = 120;

  for (let stepIndex = 0; stepIndex < maxSteps; stepIndex++) {
    const response =
      await client.chat.completions.create({
        model,
        messages,
        temperature: 0,
      });

    const raw =
      response.choices[0]?.message?.content ?? "";

    let parsed;
    try {
      parsed = extractJsonObject(raw);
    } catch {
      console.log("\n[Invalid JSON from model] Raw response:");
      console.log(raw);
      console.log("-------------------\n");

      messages.push({
        role: "user",
        content:
          "Your last response was not valid JSON. Please reply with ONLY the JSON object.",
      });

      continue;
    }

    messages.push({
      role: "assistant",
      content: JSON.stringify(parsed),
    });

    const step = parsed.step;

    if (step === "START") {
      console.log("STARTING STEP ....\n");
      console.log(parsed);
      messages.push({ role: "user", content: "Continue." });
    } else if (step === "THINK") {
      console.log("THINKING .....\n");
      console.log(parsed);
      messages.push({ role: "user", content: "Continue." });
    } else if (step === "TOOL") {
      console.log("TOOL calling ....\\n");

      console.log(`calling ${parsed.tool_name}`);

      const name = parsed.tool_name;
      let args = parsed.tool_args ?? "";

      if (
        name === "writeProjectFile" ||
        name === "openHtmlInBrowser"
      ) {
        try {
          JSON.parse(args);
        } catch {
          console.log("Invalid tool_args received");

          messages.push({
            role: "user",
            content:
              'tool_args was invalid. Reply again with VALID escaped JSON string only.',
          });

          continue;
        }
      }

      if (!tool_map[name]) {
        messages.push({
          role: "user",
          content: JSON.stringify({
            step: "OBSERVE",
            content: "This tool is not available",
          }),
        });
      } else {
        const { ok, text } = await invokeTool(
          name,
          args
        );

        console.log(text);

        messages.push({
          role: "user",
          content: JSON.stringify({
            step: "OBSERVE",
            content: text,
          }),
        });
      }
    } else if (step === "OUTPUT") {
      console.log("OUTPUT");
      console.log(parsed);
      return;
    } else {
      console.log("Unknown step:\\n", parsed);

      messages.push({
        role: "user",
        content: `Invalid step "${step}". Use START, THINK, TOOL, or OUTPUT only.`,
      });
    }
  }

  console.error(
    "Stopped: exceeded max steps for this message."
  );
}

async function main() {
  if (!process.env.GROQ_API_KEY) {
    console.error("Set GROQ_API_KEY in .env");
    process.exit(1);
  }

  const client = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  console.log(
    `Assignment ~02 CLI — conversational agent (${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}).\nScaler output: ${OUTPUT_DIR.replace(/\\\\/g, "/")}\nEmpty line to exit.`
  );

  const messages = [
    {
      role: "system",
      content: buildSystemPrompt(),
    },
  ];

  for (;;) {
    const line = (await promptLine()).trim();

    if (!line) {
      console.log("Bye.");
      break;
    }

    messages.push({
      role: "user",
      content: line,
    });

    try {
      await runOneTurn(messages, client);
    } catch (e) {
      if (e?.message?.includes("429") || e?.status === 429) {
        console.error("\n[Rate Limit Reached] You have exceeded your Groq API quota. Please wait a few minutes or switch to a smaller model (like llama-3.1-8b-instant) in your .env file.");
      } else {
        console.error("Error:", e?.message ?? e);
      }
    }
  }
}

main();