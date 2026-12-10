// Checks tool arguments against the tool's inputSchema, for the subset of JSON Schema deckspec's tools use:
// object with properties, required, additionalProperties:false; string (enum, pattern, minLength); array of those;
// integer (minimum, maximum); boolean. Returns a list of problems in plain words, empty when the arguments are valid.
export function validateArgs(schema, args) {
  const problems = [];
  if (args == null) args = {};
  if (typeof args !== "object" || Array.isArray(args)) return ["arguments must be an object"];
  const props = schema.properties || {};
  for (const key of schema.required || []) if (args[key] === undefined || args[key] === null || args[key] === "") problems.push(`${key} is required`);
  for (const [key, value] of Object.entries(args)) {
    const p = Object.prototype.hasOwnProperty.call(props, key) ? props[key] : undefined; // not inherited names like constructor
    if (!p) { if (schema.additionalProperties === false) problems.push(`${key} is not an argument of this tool`); continue; }
    check(key, p, value, problems);
  }
  return problems;
}

function check(name, p, value, problems) {
  if (value === undefined) return;
  if (p.type === "array") {
    if (!Array.isArray(value)) return problems.push(`${name} must be a list`);
    if (p.minItems && value.length < p.minItems) problems.push(`${name} needs at least ${p.minItems} items`);
    value.forEach((v, i) => check(`${name}[${i}]`, p.items || {}, v, problems));
    return;
  }
  if (p.type === "string") {
    if (typeof value !== "string") return problems.push(`${name} must be text`);
    if (p.enum && !p.enum.includes(value)) return problems.push(`${name} "${value}" is not allowed; use one of: ${p.enum.join(", ")}`);
    if (p.pattern && !new RegExp(p.pattern).test(value)) return problems.push(`${name} "${value}" must match ${p.pattern}`);
    if (p.minLength && value.trim().length < p.minLength) return problems.push(`${name} must not be empty`);
    return;
  }
  if (p.type === "integer") {
    if (!Number.isInteger(value)) return problems.push(`${name} must be a whole number`);
    if (p.minimum != null && value < p.minimum) problems.push(`${name} must be at least ${p.minimum}`);
    if (p.maximum != null && value > p.maximum) problems.push(`${name} must be at most ${p.maximum}`);
    return;
  }
  if (p.type === "boolean" && typeof value !== "boolean") problems.push(`${name} must be true or false`);
  if (p.type === "object" && (typeof value !== "object" || Array.isArray(value))) problems.push(`${name} must be an object`);
}
