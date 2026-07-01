const fs = require('node:fs');
const path = require('node:path');
const {
  configPath,
  defaultConfig,
  generateWpEnvConfig,
  readConfig,
  writeJson,
  wpEnvPath,
} = require('./config');
const {
  commandExists,
  proofUrl,
  runConfiguredCommand,
  runWpCli,
  runWpEnv,
  runtime,
  wpEnvHome,
} = require('./process');

const VERSION = require('../package.json').version;

function parseArgs(argv) {
  const parsed = {
    _: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === '--') {
      parsed._.push(...argv.slice(index + 1));
      break;
    }

    if (!token.startsWith('--')) {
      parsed._.push(token);
      continue;
    }

    const [rawKey, inlineValue] = token.slice(2).split('=');
    const key = rawKey;

    if (inlineValue !== undefined) {
      parsed[key] = inlineValue;
      continue;
    }

    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      parsed[key] = true;
      continue;
    }

    parsed[key] = next;
    index += 1;
  }

  return parsed;
}

function printHelp() {
  console.log(`wp-proof ${VERSION}

Disposable WordPress proof environments for plugin release readiness.

Usage:
  wp-proof init [--plugin <path>] [--slug <slug>] [--runtime docker|playground] [--force]
  wp-proof config [--config <path>] [--out <path>] [--force]
  wp-proof doctor [--config <path>]
  wp-proof start|stop|destroy [--config <path>] [--out <path>]
  wp-proof cli [--config <path>] -- <wp-cli args>
  wp-proof seed [--config <path>]
  wp-proof test [--config <path>]
  wp-proof proof [--config <path>] [--destroy]

Examples:
  wp-proof init --plugin . --slug previewshare
  wp-proof init --plugin . --slug previewshare --runtime playground
  wp-proof config
  wp-proof start
  wp-proof cli -- plugin list
  wp-proof proof --destroy
`);
}

function loadAndGenerate(options) {
  const config = readConfig(process.cwd(), options.config);
  const file = wpEnvPath(config, options.out);
  config.__wpEnvFile = file;

  if (!fs.existsSync(file) || options.force) {
    writeJson(file, generateWpEnvConfig(config), true);
  }

  return { config, file };
}

async function commandInit(options) {
  const target = configPath(process.cwd(), options.config);
  const config = defaultConfig(process.cwd(), options);

  writeJson(target, config, Boolean(options.force));
  console.log(`Created ${path.relative(process.cwd(), target)}`);
}

async function commandConfig(options) {
  const config = readConfig(process.cwd(), options.config);
  const file = wpEnvPath(config, options.out);
  writeJson(file, generateWpEnvConfig(config), Boolean(options.force));
  console.log(`Generated ${path.relative(process.cwd(), file)}`);
}

async function commandDoctor(options) {
  let config = null;
  let file = null;

  if (options.config && fs.existsSync(path.resolve(process.cwd(), options.config))) {
    const loaded = loadAndGenerate(options);
    config = loaded.config;
    file = loaded.file;
  }

  const checks = [
    ['node', true],
    ['npm', commandExists('npm')],
    ['npx', commandExists('npx')],
  ];

  if (!config || runtime(config) === 'docker') {
    checks.push(['docker', commandExists('docker')]);
  }

  for (const [name, ok] of checks) {
    console.log(`${ok ? 'ok' : 'missing'} ${name}`);
  }

  if (config) {
    console.log(`ok config ${path.relative(process.cwd(), options.config)}`);
    console.log(`ok wp-env ${path.relative(process.cwd(), file)}`);
    console.log(`runtime ${runtime(config)}`);
    console.log(`url ${proofUrl(config)}`);
    console.log(`state ${wpEnvHome(config)}`);
  }
}

async function commandLifecycle(action, options) {
  const { config, file } = loadAndGenerate(options);
  runWpEnv(config, action, file);
}

async function commandCli(options) {
  const { config, file } = loadAndGenerate(options);
  const args = options._.slice(1);
  if (!args.length) {
    throw new Error('wp-proof cli requires WP-CLI args after --.');
  }
  runWpCli(config, file, args);
}

async function commandSeed(options) {
  const { config, file } = loadAndGenerate(options);
  config.__wpEnvFile = file;
  for (const command of config.seed) {
    runConfiguredCommand(config, command);
  }
}

async function commandTest(options) {
  const { config, file } = loadAndGenerate(options);
  config.__wpEnvFile = file;
  for (const command of config.proof) {
    runConfiguredCommand(config, command);
  }
}

async function commandProof(options) {
  const { config, file } = loadAndGenerate(options);
  config.__wpEnvFile = file;
  let started = false;

  try {
    runWpEnv(config, 'start', file);
    started = true;
    for (const command of config.seed) {
      runConfiguredCommand(config, command);
    }
    for (const command of config.proof) {
      runConfiguredCommand(config, command);
    }
  } finally {
    if (options.destroy) {
      runWpEnv(config, 'destroy', file);
    } else if (started) {
      runWpEnv(config, 'stop', file);
    }
  }
}

async function main(argv) {
  const options = parseArgs(argv);
  const command = options._[0];

  if (!command || command === 'help' || options.help) {
    printHelp();
    return;
  }

  if (command === 'version' || options.version) {
    console.log(VERSION);
    return;
  }

  if (command === 'init') return commandInit(options);
  if (command === 'config') return commandConfig(options);
  if (command === 'doctor') return commandDoctor(options);
  if (['start', 'stop', 'destroy'].includes(command)) return commandLifecycle(command, options);
  if (command === 'cli') return commandCli(options);
  if (command === 'seed') return commandSeed(options);
  if (command === 'test') return commandTest(options);
  if (command === 'proof') return commandProof(options);

  const error = new Error(`Unknown command "${command}". Run "wp-proof help".`);
  error.exitCode = 2;
  throw error;
}

module.exports = {
  main,
  parseArgs,
};
