import { existsSync } from "node:fs";
import { basename, isAbsolute, join, resolve } from "node:path";

/** A folder the agent named, inside the project. "work" when the project folder is itself work means the project folder. */
export function inProject(base, to, fallback) {
  base = resolve(base);
  if (!to) return resolve(base, fallback);
  if (isAbsolute(to)) return resolve(to);
  const parts = to.split(/[\\/]+/).filter(Boolean);
  if (parts[0] === basename(base) && !existsSync(join(base, parts[0]))) parts.shift();
  return resolve(base, ...parts.length ? parts : ["."]);
}
