import { log, color, CliError } from '../lib/ui.js';
import { clientFor, requireLogin, Project } from '../lib/ctx.js';
import { parseSpec } from '../lib/resolve.js';
import { RELEASE_STATUSES, releaseStatus } from '../lib/manifest.js';

export const help = `Sets the release status the registry shows for a filter, a runtime or a
tags package: ${RELEASE_STATUSES.join(', ')}.

Examples:
  bevara status mm_solver stable                    the latest version
  bevara status mm_solver@1.0.9 latest              one version
  bevara status theora@"<1.2.0" experimental        a version range
  bevara status theora "in development"
  bevara status theora unknown                      clear it

It can also be declared at publish, in bevara.json: "status": "experimental".`;

export async function run({ args, opts }) {
  if (args.length < 2) throw new CliError(`usage: bevara status <filter[@range]> <${RELEASE_STATUSES.join('|')}>`);
  const status = releaseStatus(args.slice(1).join(' '));
  if (!RELEASE_STATUSES.includes(status)) throw new CliError(`status must be one of ${RELEASE_STATUSES.join(', ')} (got "${args.slice(1).join(' ')}")`);
  const { client } = clientFor(opts, Project.load({ required: false }));
  requireLogin(client);
  const { name, range } = parseSpec(args[0]);
  const res = await client.post(`/filters/${encodeURIComponent(name)}/status`, { version: range === 'latest' ? undefined : range, status });
  if (opts.json) return console.log(JSON.stringify(res, null, 2));
  log.ok(`${color.bold(res.name ?? name)}@${res.versions.join(', ')}: ${statusLabel(status)}`);
}

export const statusLabel = (s) => ({ latest: color.cyan('latest'), stable: color.green('stable'), experimental: color.yellow('experimental'), 'in-development': color.magenta('in development') }[s] ?? color.dim('unknown'));
