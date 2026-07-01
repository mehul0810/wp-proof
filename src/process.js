const { spawnSync } = require('node:child_process');
const path = require('node:path');

function run(command, args = [], options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || process.cwd(),
    env: {
      ...process.env,
      ...(options.env || {}),
    },
    shell: Boolean(options.shell),
    stdio: options.stdio || 'inherit',
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0 && options.check !== false) {
    const error = new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}`);
    error.exitCode = result.status || 1;
    throw error;
  }

  return result;
}

function commandExists(command) {
  const probe = process.platform === 'win32' ? 'where' : 'command';
  const args = process.platform === 'win32' ? [command] : ['-v', command];
  const result = spawnSync(probe, args, {
    shell: process.platform !== 'win32',
    stdio: 'ignore',
  });

  return result.status === 0;
}

function proofUrl(config) {
  return `http://localhost:${config.port}`;
}

function runtime(config) {
  return config.runtime || 'docker';
}

function wpEnvArgs(config, action, wpEnvFile) {
  const args = ['wp-env', action, '--config', wpEnvFile];

  if (action === 'start' && runtime(config) === 'playground') {
    args.push('--runtime', 'playground');
  }

  return args;
}

function wpEnvHome(config) {
  return path.resolve(config.baseDir, config.stateDir || '.wp-proof/state');
}

function wpEnvEnv(config) {
  return {
    WP_PROOF_RUNTIME: runtime(config),
    WP_PROOF_URL: proofUrl(config),
    WP_ENV_HOME: wpEnvHome(config),
  };
}

function runWpEnv(config, action, wpEnvFile) {
  return run('npx', wpEnvArgs(config, action, wpEnvFile), {
    cwd: config.baseDir,
    env: wpEnvEnv(config),
  });
}

function runWpCli(config, wpEnvFile, args) {
  if (runtime(config) === 'playground') {
    const error = new Error('WP-CLI passthrough requires the docker runtime. Playground runtime does not support wp-env run.');
    error.exitCode = 2;
    throw error;
  }

  return run('npx', ['wp-env', 'run', 'cli', '--config', wpEnvFile, 'wp', ...args], {
    cwd: config.baseDir,
    env: wpEnvEnv(config),
  });
}

function runConfiguredCommand(config, command) {
  if (command.startsWith('wp ')) {
    return runWpCli(config, config.__wpEnvFile, command.slice(3).trim().split(/\s+/).filter(Boolean));
  }

  return run(command, [], {
    cwd: config.baseDir,
    shell: true,
    env: wpEnvEnv(config),
  });
}

module.exports = {
  commandExists,
  proofUrl,
  run,
  runConfiguredCommand,
  runWpCli,
  runWpEnv,
  runtime,
  wpEnvEnv,
  wpEnvHome,
};
