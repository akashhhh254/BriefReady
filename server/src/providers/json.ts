export function extractJsonObject(rawContent: string): unknown {
  let content = rawContent.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(content);
  if (fenceMatch?.[1]) content = fenceMatch[1].trim();

  const firstBrace = content.indexOf('{');
  const lastBrace = content.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found in provider response.');
  }

  const json = content.slice(firstBrace, lastBrace + 1);
  return JSON.parse(json) as unknown;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
