import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await fs.readFile(path.join(DIR, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set. Skipping GitHub data refresh.');
  process.exit(0);
}

async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables })
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || j));
  return j.data;
}

const main = await gql(`query($login:String!){ user(login:$login){
  createdAt
  pullRequests{ totalCount }
  issues{ totalCount }
  repositories(ownerAffiliations:OWNER, isFork:false, first:100, orderBy:{field:PUSHED_AT,direction:DESC}){
    totalCount
    nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name } } } }
  }
  contributionsCollection{ contributionCalendar{ weeks{ contributionDays{ date contributionCount contributionLevel } } } }
} }`, { login: cfg.username });

const u = main.user;
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const days = u.contributionsCollection.contributionCalendar.weeks
  .flatMap(w => w.contributionDays)
  .map(d => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 }));

// lifetime commits: one query per calendar year since the account was created
let commits = 0;
const now = new Date();
for (let y = new Date(u.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
  const from = `${y}-01-01T00:00:00Z`;
  const end = `${y}-12-31T23:59:59Z`;
  const to = new Date(end) > now ? now.toISOString() : end;
  const d = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){ contributionsCollection(from:$from,to:$to){ totalCommitContributions } } }`, { login: cfg.username, from, to });
  commits += d.user.contributionsCollection.totalCommitContributions;
}

const repos = u.repositories.nodes;
const langMap = {};
for (const r of repos) for (const e of r.languages.edges) langMap[e.node.name] = (langMap[e.node.name] || 0) + e.size;

const out = {
  fetchedAt: now.toISOString().slice(0, 10),
  stats: {
    commits,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    repos: u.repositories.totalCount
  },
  langs: Object.entries(langMap).map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  days
};
await fs.mkdir(path.join(DIR, 'data'), { recursive: true });
await fs.writeFile(path.join(DIR, 'data/github.json'), JSON.stringify(out));
console.log('Saved profile/data/github.json', out.stats);
