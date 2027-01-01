import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const appDir = path.join(repoRoot, "apps", "rackward");
const configPath = path.join(appDir, "config.json");
const composePath = path.join(appDir, "docker-compose.yml");

function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

function parseVersion(value) {
  const match = String(value).match(/^v?(\d+)\.(\d+)\.(\d+)/);
  return match ? match.slice(1).map(Number) : null;
}

function isNewer(next, current) {
  if (!current) return true;
  for (let i = 0; i < 3; i += 1) {
    if (next[i] !== current[i]) return next[i] > current[i];
  }
  return false;
}

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const compose = fs.readFileSync(composePath, "utf8");
const previousVersion = config.version;
const current = parseVersion(previousVersion);

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "alv67-runtipi-appstore",
};
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const response = await fetch(
  "https://api.github.com/repos/Bestbow35/rackward/releases/latest",
  { headers },
);
if (!response.ok) {
  throw new Error(
    `GitHub API error ${response.status}: ${await response.text()}`,
  );
}

const release = await response.json();
const nextTag = release.tag_name;
const next = parseVersion(nextTag);
if (!next) {
  throw new Error(`Unexpected release tag: ${nextTag}`);
}

if (!isNewer(next, current)) {
  console.log(`Rackward is up to date: ${previousVersion}`);
  setOutput("updated", "false");
  process.exit(0);
}

const majorChange = Boolean(current && next[0] !== current[0]);

const imagePattern = /(ghcr\.io\/bestbow35\/rackward:)[^\s'"]+/;
if (!imagePattern.test(compose)) {
  throw new Error("Rackward image not found in docker-compose.yml");
}
const nextCompose = compose.replace(imagePattern, `$1${nextTag}`);
fs.writeFileSync(composePath, nextCompose);

config.version = nextTag;
config.tipi_version = Number(config.tipi_version || 0) + 1;
config.updated_at = Date.now();
fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

setOutput("updated", "true");
setOutput("major", String(majorChange));
setOutput("version", nextTag);
setOutput("previous", previousVersion);

console.log(
  `Updating Rackward ${previousVersion} -> ${nextTag} (major=${majorChange})`,
);
