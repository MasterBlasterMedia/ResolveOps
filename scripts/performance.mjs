// Bounded, read-only local benchmark. No production URL is accepted.
import { performance } from "node:perf_hooks";
import { setTimeout as delay } from "node:timers/promises";
import { writeFile, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
const exec = promisify(execFile);
const port = process.env.PERF_PORT ?? "8080";
if (!["8080", "18080"].includes(port))
  throw Error("Only local review ports are allowed");
const origin = `http://localhost:${port}`;
const project = port === "18080" ? "resolveops-review-clean" : "resolveops";
async function visitor() {
  const jar = new Map();
  async function request(path, options = {}) {
    const response = await fetch(origin + "/api/v1" + path, {
      ...options,
      signal: AbortSignal.timeout(15000),
      headers: {
        ...options.headers,
        Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      },
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const i = pair.indexOf("=");
      jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
    return response;
  }
  const csrf = await (await request("/auth/csrf")).json();
  const login = await request("/auth/demo", {
    method: "POST",
    headers: { [csrf.headerName]: csrf.token },
  });
  if (!login.ok) throw Error(`Demo initialization failed: ${login.status}`);
  await login.text();
  return request;
}
const clients = [];
for (let i = 0; i < 10; i++) clients.push(await visitor());
const samples = [];
const resources = [];
let sampling = true;
const sampler = (async () => {
  while (sampling) {
    try {
      const r = await exec("docker", [
        "stats",
        "--no-stream",
        "--format",
        "{{json .}}",
        ...["backend", "frontend", "postgres", "redis"].map(
          (service) => `${project}-${service}-1`,
        ),
      ]);
      resources.push({
        at: new Date().toISOString(),
        containers: r.stdout.trim().split(/\r?\n/).map(JSON.parse),
      });
    } catch {
      resources.push({ error: "Unable to sample Docker stats" });
    }
    if (sampling) await delay(3000);
  }
})();
const paths = [
  "/dashboard",
  "/tickets?page=0&size=20",
  "/reports?from=2026-01-01&to=2026-12-31",
  "/tickets?search=VPN&sort=deadline",
];
for (const users of [1, 5, 10]) {
  console.log(
    `Measuring ${users} independent sessions, 20 reads each, maximum one request/second/session`,
  );
  await Promise.all(
    clients.slice(0, users).map(async (request, user) => {
      for (let n = 0; n < 20; n++) {
        const path = paths[n % paths.length];
        const start = performance.now();
        let status = 0;
        try {
          const response = await request(path);
          status = response.status;
          await response.arrayBuffer();
        } catch {
          status = 0;
        }
        const ms = performance.now() - start;
        samples.push({ users, user, path, status, ms });
        await delay(Math.max(0, 1000 - ms));
      }
    }),
  );
}
sampling = false;
await sampler;
const results = [];
for (const users of [1, 5, 10])
  for (const path of paths) {
    const group = samples.filter((x) => x.users === users && x.path === path);
    const times = group.map((x) => x.ms).sort((a, b) => a - b);
    const errors = group.filter((x) => x.status !== 200).length;
    results.push({
      users,
      path,
      requests: group.length,
      medianMs: times[Math.ceil(times.length * 0.5) - 1],
      p95Ms: times[Math.ceil(times.length * 0.95) - 1],
      errorRate: errors / group.length,
      statuses: group.reduce(
        (out, x) => ((out[x.status] = (out[x.status] ?? 0) + 1), out),
        {},
      ),
    });
  }
await mkdir(".runtime", { recursive: true });
await writeFile(
  ".runtime/performance.json",
  JSON.stringify(
    {
      at: new Date().toISOString(),
      environment: {
        platform: os.platform(),
        cpu: os.cpus()[0].model,
        logicalProcessors: os.cpus().length,
        memoryGiB: os.totalmem() / 2 ** 30,
        node: process.version,
      },
      results,
      resources,
      samples,
    },
    null,
    2,
  ),
);
console.log(JSON.stringify(results, null, 2));
