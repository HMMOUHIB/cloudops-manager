// Generates docs/API_ENDPOINTS.md from the live OpenAPI document of a running API (default http://localhost:4000).
//   node scripts/gen-api-docs.mjs [baseUrl]
import { writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4000';
const spec = await (await fetch(`${base}/api/docs-json`)).json();

const PUBLIC = new Set(['/api/auth/login', '/api/auth/register', '/api/health', '/api/health/ready']);
const rows = [];
for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const isPublic = PUBLIC.has(path);
    const roles = op['x-roles'] ? op['x-roles'].join(', ') : isPublic ? '-' : 'ADMIN, DEVOPS, VIEWER';
    rows.push({ tag: op.tags?.[0] ?? 'Other', method: method.toUpperCase(), path, summary: op.summary ?? '', auth: isPublic ? 'Public' : 'JWT', roles });
  }
}
const tags = [...new Set(rows.map((r) => r.tag))];
const lines = [
  '# API endpoints',
  '',
  `_Generated from the OpenAPI document served at \`/api/docs-json\` by \`node scripts/gen-api-docs.mjs\` (${rows.length} operations, ${tags.length} groups). Do not edit by hand._`,
  '',
  'Interactive documentation: `http://localhost:4000/api/docs` (Swagger UI, use **Authorize** with the token returned by `POST /api/auth/login`).',
  '',
  '- **Auth**: `Public` = no token; `JWT` = `Authorization: Bearer <token>`.',
  '- **Roles**: roles allowed by the `@Roles` guard. "ADMIN, DEVOPS, VIEWER" means any authenticated user, but **resource-level scoping** still applies: ADMIN sees everything, DEVOPS and VIEWER only see projects they are assigned to or that belong to one of their teams (anything else answers 404).',
  '- Errors: 401 missing/invalid token, 403 role not allowed, 404 not found or not visible, 409 conflict, 422 validation, 429 rate limit.',
  '- List endpoints accept `page`, `limit` (max 100), `search`, `sortBy`, `order` plus resource-specific filters, and answer `{ items, meta: { page, limit, total, totalPages } }`.',
  '',
];
for (const tag of tags) {
  lines.push(`## ${tag}`, '', '| Method | Path | Purpose | Auth | Allowed roles |', '|---|---|---|---|---|');
  for (const r of rows.filter((x) => x.tag === tag)) lines.push(`| ${r.method} | \`${r.path}\` | ${r.summary} | ${r.auth} | ${r.roles} |`);
  lines.push('');
}
writeFileSync(new URL('../docs/API_ENDPOINTS.md', import.meta.url), lines.join('\n'));
console.log(`docs/API_ENDPOINTS.md written: ${rows.length} operations`);
