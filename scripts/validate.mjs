import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const appsDir = path.join(root, "apps");
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

if (!fs.existsSync(appsDir)) {
  errors.push("apps/ directory is missing");
} else {
  const apps = fs
    .readdirSync(appsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  check(apps.length > 0, "apps/ has no app directories");

  for (const app of apps) {
    const appDir = path.join(appsDir, app);
    const requiredFiles = [
      "config.json",
      "docker-compose.yml",
      "metadata/description.md",
      "metadata/logo.jpg",
    ];

    for (const file of requiredFiles) {
      check(
        fs.existsSync(path.join(appDir, file)),
        `${app}: missing ${file}`,
      );
    }

    let config;
    try {
      config = JSON.parse(
        fs.readFileSync(path.join(appDir, "config.json"), "utf8"),
      );
    } catch (error) {
      errors.push(`${app}: config.json is not valid JSON: ${error.message}`);
      continue;
    }

    const requiredFields = [
      "name",
      "id",
      "available",
      "short_desc",
      "author",
      "port",
      "categories",
      "description",
      "tipi_version",
      "version",
      "source",
      "exposable",
      "supported_architectures",
      "created_at",
      "updated_at",
      "dynamic_config",
      "form_fields",
    ];

    for (const field of requiredFields) {
      check(
        Object.prototype.hasOwnProperty.call(config, field),
        `${app}: config.json missing field ${field}`,
      );
    }

    check(config.id === app, `${app}: config.json id must match folder name`);
    check(
      Number.isInteger(config.port) && config.port >= 1024 && config.port <= 65535,
      `${app}: port must be an integer between 1024 and 65535`,
    );
    check(
      Number.isInteger(config.tipi_version) && config.tipi_version >= 1,
      `${app}: tipi_version must be a positive integer`,
    );
    check(
      Array.isArray(config.supported_architectures) &&
        config.supported_architectures.includes("arm64") &&
        config.supported_architectures.includes("amd64"),
      `${app}: supported_architectures must include arm64 and amd64`,
    );

    const composePath = path.join(appDir, "docker-compose.yml");
    if (fs.existsSync(composePath)) {
      const compose = fs.readFileSync(composePath, "utf8");
      check(
        /x-runtipi:\s*\n\s+schema_version:\s*2\b/.test(compose),
        `${app}: docker-compose.yml must declare x-runtipi schema_version 2`,
      );
      check(
        /is_main:\s*true\b/.test(compose),
        `${app}: docker-compose.yml must mark the main service`,
      );
      check(
        /internal_port:\s*['"]?8080['"]?/.test(compose),
        `${app}: main service must use internal_port 8080`,
      );
      check(
        compose.includes("${APP_DATA_DIR}:/var/lib/rackward"),
        `${app}: data must be mounted from \${APP_DATA_DIR} to /var/lib/rackward`,
      );

      if (app === "rackward") {
        check(
          compose.includes(`ghcr.io/bestbow35/rackward:${config.version}`),
          `${app}: image tag in docker-compose.yml must match config.json version`,
        );
        check(
          compose.includes("5514:5514/tcp") && compose.includes("5514:5514/udp"),
          `${app}: syslog ports 5514/tcp and 5514/udp must be exposed`,
        );
      }
    }

    const descriptionPath = path.join(appDir, "metadata/description.md");
    if (fs.existsSync(descriptionPath)) {
      check(
        fs.statSync(descriptionPath).size > 0,
        `${app}: metadata/description.md is empty`,
      );
    }

    const logoPath = path.join(appDir, "metadata/logo.jpg");
    if (fs.existsSync(logoPath)) {
      check(fs.statSync(logoPath).size > 0, `${app}: metadata/logo.jpg is empty`);
    }
  }
}

if (errors.length > 0) {
  console.error("Validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Validation OK");
