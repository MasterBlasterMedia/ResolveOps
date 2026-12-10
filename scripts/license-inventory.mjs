import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
const lock = JSON.parse(await readFile("frontend/package-lock.json", "utf8"));
const rows = [];
const notices = [];
for (const [location, entry] of Object.entries(lock.packages)) {
  if (!location) continue;
  rows.push({
    name: location.replace(/^node_modules\//, ""),
    version: entry.version,
    scope: entry.dev ? "development" : "runtime",
    license: entry.license ?? "UNRESOLVED",
  });
  if (entry.dev) continue;
  const directory = path.join("frontend", location);
  const files = await readdir(directory).catch(() => []);
  const names = files.filter((f) =>
    /^(licen[cs]e|notice|copying)(\.|$)/i.test(f),
  );
  notices.push(
    `\n=== ${location} ${entry.version} (${entry.license ?? "UNRESOLVED"}) ===\n`,
  );
  for (const file of names)
    notices.push(await readFile(path.join(directory, file), "utf8"));
  if (!names.length)
    notices.push(
      "No top-level notice file in installed package; consult package source and license identifier above.",
    );
}
await writeFile(
  "docs/deployment/FRONTEND_LICENSES.json",
  JSON.stringify(rows, null, 2) + "\n",
);
await writeFile("docs/deployment/FRONTEND_NOTICES.txt", notices.join("\n").replace(/[\t ]+$/gm, ""));
console.log(
  JSON.stringify(
    {
      packages: rows.length,
      runtime: rows.filter((x) => x.scope === "runtime").length,
      unresolved: rows.filter((x) => x.license === "UNRESOLVED"),
    },
    null,
    2,
  ),
);
