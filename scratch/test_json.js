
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

const rawResponse = `{"step":"THINK", "content":"Planning the landing page structure and content", "tool_name":"", "tool_args":""}`;
try {
    console.log("Input:", rawResponse);
    const result = extractJsonObject(rawResponse);
    console.log("Success:", result);
} catch (e) {
    console.error("Error:", e.message);
}
