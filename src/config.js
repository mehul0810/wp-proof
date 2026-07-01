const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CONFIG_FILE = 'wp-proof.config.json';
const DEFAULT_WP_ENV_FILE = '.wp-env.wp-proof.json';

function inferSlug(cwd = process.cwd()) {
  return path.basename(cwd).replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'plugin';
}

function defaultConfig(cwd = process.cwd(), overrides = {}) {
  const slug = overrides.slug || inferSlug(cwd);
  const runtime = overrides.runtime || 'docker';
  const defaultSeed = runtime === 'playground' ? [] : [
    `wp plugin activate ${slug}`,
  ];

  return {
    runtime,
    plugin: overrides.plugin || '.',
    slug,
    wp: overrides.wp || null,
    php: overrides.php || '8.2',
    port: Number(overrides.port || 8890),
    testsPort: Number(overrides.testsPort || overrides['tests-port'] || 8891),
    stateDir: overrides.stateDir || overrides['state-dir'] || '.wp-proof/state',
    wpEnvFile: overrides.wpEnvFile || DEFAULT_WP_ENV_FILE,
    config: {
      WP_DEBUG: true,
      SCRIPT_DEBUG: true,
    },
    extraPlugins: [],
    themes: [],
    seed: defaultSeed,
    proof: [
      'npm test',
    ],
  };
}

function configPath(cwd = process.cwd(), explicitPath) {
  return path.resolve(cwd, explicitPath || DEFAULT_CONFIG_FILE);
}

function readConfig(cwd = process.cwd(), explicitPath) {
  const file = configPath(cwd, explicitPath);
  if (!fs.existsSync(file)) {
    const error = new Error(`Missing ${path.basename(file)}. Run "wp-proof init" first or pass --config <path>.`);
    error.exitCode = 2;
    throw error;
  }

  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  return normalizeConfig(parsed, path.dirname(file));
}

function normalizeConfig(config, baseDir = process.cwd()) {
  const normalized = {
    ...defaultConfig(baseDir, config),
    ...config,
  };

  normalized.runtime = normalized.runtime || 'docker';
  normalized.port = Number(normalized.port);
  normalized.testsPort = Number(normalized.testsPort);
  normalized.extraPlugins = Array.isArray(normalized.extraPlugins) ? normalized.extraPlugins : [];
  normalized.themes = Array.isArray(normalized.themes) ? normalized.themes : [];
  normalized.seed = Array.isArray(normalized.seed) ? normalized.seed : [];
  normalized.proof = Array.isArray(normalized.proof) ? normalized.proof : [];
  normalized.config = normalized.config && typeof normalized.config === 'object' ? normalized.config : {};
  normalized.baseDir = baseDir;

  if (!normalized.plugin) {
    throw new Error('wp-proof config requires a "plugin" path.');
  }

  if (!normalized.slug) {
    throw new Error('wp-proof config requires a "slug".');
  }

  if (!['docker', 'playground'].includes(normalized.runtime)) {
    throw new Error('wp-proof config "runtime" must be "docker" or "playground".');
  }

  return normalized;
}

function resolveProjectPath(baseDir, value) {
  if (!value || value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  return path.isAbsolute(value) ? value : path.resolve(baseDir, value);
}

function generateWpEnvConfig(config) {
  const plugins = [
    resolveProjectPath(config.baseDir, config.plugin),
    ...config.extraPlugins.map((plugin) => resolveProjectPath(config.baseDir, plugin)),
  ];

  const themes = config.themes.map((theme) => resolveProjectPath(config.baseDir, theme));

  const wpEnvConfig = {
    plugins,
    themes,
    config: config.config,
    port: config.port,
    testsPort: config.testsPort,
    phpVersion: String(config.php),
  };

  if (config.wp) {
    wpEnvConfig.core = config.wp;
  }

  return wpEnvConfig;
}

function writeJson(file, value, force = false) {
  if (fs.existsSync(file) && !force) {
    const error = new Error(`${file} already exists. Pass --force to overwrite.`);
    error.exitCode = 2;
    throw error;
  }

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function wpEnvPath(config, outPath) {
  return path.resolve(config.baseDir, outPath || config.wpEnvFile || DEFAULT_WP_ENV_FILE);
}

module.exports = {
  DEFAULT_CONFIG_FILE,
  DEFAULT_WP_ENV_FILE,
  configPath,
  defaultConfig,
  generateWpEnvConfig,
  normalizeConfig,
  readConfig,
  writeJson,
  wpEnvPath,
};
