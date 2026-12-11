import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "frontend/public/project-docs");
await mkdir(output, { recursive: true });
await mkdir(path.join(root, "frontend/public/portfolio"), { recursive: true });
await copyFile(
  path.join(root, "docs/screenshots/dashboard.png"),
  path.join(root, "frontend/public/portfolio/dashboard.png"),
);
const documents = [
  ["Architecture decisions", "architecture/DECISIONS.md"],
  ["Database dictionary", "architecture/DATABASE.md"],
  ["API contract", "development/API.md"],
  ["Operations and recovery", "deployment/OPERATIONS.md"],
  ["Security and permissions", "security/THREAT_MODEL.md"],
  ["Initial verification report", "qa/ENGINEERING_REPORT.md"],
  ["Final release review", "qa/FINAL_RELEASE_REVIEW.md"],
  ["Performance assessment", "qa/PERFORMANCE_ASSESSMENT.md"],
  ["Third-party licensing", "deployment/LICENSING.md"],
];
const links = [];
await copyFile(path.join(root, "docs/deployment/FRONTEND_NOTICES.txt"), path.join(output, "THIRD_PARTY_NOTICES.txt"));
links.push('<li><a href="THIRD_PARTY_NOTICES.txt">Frontend third-party notices</a></li>');
for (const [title, source] of documents) {
  try {
    const text = await readFile(path.join(root, "docs", source), "utf8");
    const name = path.basename(source, ".md") + ".txt";
    await writeFile(path.join(output, name), text);
    links.push(`<li><a href="${name}">${title}</a></li>`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
await writeFile(
  path.join(output, "index.html"),
  `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ResolveOps · Technical documentation</title><style>body{font:17px/1.7 system-ui,sans-serif;background:#f5f7fb;color:#17263e;margin:0}main{max-width:850px;margin:40px auto;padding:32px;background:white;border:1px solid #d8dfe8;border-radius:16px}a{color:#174cc1}li{margin:12px 0}:focus-visible{outline:3px solid #245ce0;outline-offset:4px}@media(max-width:600px){main{margin:12px;padding:20px}}</style></head><body><main><a href="/">← ResolveOps</a><h1>Engineering you can inspect</h1><p>React and TypeScript provide the interface. A Java 21 Spring Boot modular monolith enforces business rules. PostgreSQL stores records; Redis provides server sessions, quotas, and a policy cache.</p><p>These are the actual project documents, available as readable text without registration. Source is available at <a href="https://github.com/MasterBlasterMedia/ResolveOps">MasterBlasterMedia/ResolveOps on GitHub</a>.</p><ul>${links.join("")}</ul><p><a href="/swagger-ui/index.html">Interactive API documentation</a> · <a href="/v3/api-docs">OpenAPI JSON</a></p><p>AI-assisted portfolio implementation. Synthetic demonstration data; no production usage or certification claims.</p></main></body></html>`,
);
