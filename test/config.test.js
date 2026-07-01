const assert = require('node:assert/strict');
const path = require('node:path');

const {
  defaultConfig,
  generateWpEnvConfig,
  normalizeConfig,
} = require('../src/config');
const { parseArgs } = require('../src/cli');
const { proofUrl, runtime, wpEnvEnv } = require('../src/process');

const tests = [];

function test(name, fn) {
  tests.push([name, fn]);
}

test('defaultConfig infers a plugin slug from cwd', () => {
  const config = defaultConfig('/tmp/PreviewShare');
  assert.equal(config.slug, 'previewshare');
  assert.equal(config.plugin, '.');
  assert.equal(config.php, '8.2');
  assert.equal(config.runtime, 'docker');
  assert.deepEqual(config.seed, ['wp plugin activate previewshare']);
});

test('defaultConfig supports playground runtime without WP-CLI seed', () => {
  const config = defaultConfig('/tmp/PreviewShare', {
    runtime: 'playground',
  });

  assert.equal(config.runtime, 'playground');
  assert.deepEqual(config.seed, []);
});

test('generateWpEnvConfig emits wp-env compatible plugin paths', () => {
  const baseDir = path.resolve('/tmp/example-plugin');
  const config = normalizeConfig({
    plugin: '.',
    slug: 'example-plugin',
    wp: 'WordPress/WordPress#7.0',
    php: '8.3',
    port: 9000,
    testsPort: 9001,
    extraPlugins: ['../dependency-plugin'],
    themes: ['../theme'],
    config: {
      WP_DEBUG: true,
    },
  }, baseDir);

  const wpEnv = generateWpEnvConfig(config);

  assert.equal(wpEnv.core, 'WordPress/WordPress#7.0');
  assert.equal(wpEnv.phpVersion, '8.3');
  assert.equal(wpEnv.port, 9000);
  assert.equal(wpEnv.testsPort, 9001);
  assert.deepEqual(wpEnv.plugins, [
    baseDir,
    path.resolve('/tmp/dependency-plugin'),
  ]);
  assert.deepEqual(wpEnv.themes, [
    path.resolve('/tmp/theme'),
  ]);
});

test('parseArgs handles inline and positional args', () => {
  const parsed = parseArgs(['cli', '--config=proof.json', '--', 'plugin', 'list']);

  assert.equal(parsed.config, 'proof.json');
  assert.deepEqual(parsed._, ['cli', 'plugin', 'list']);
});

test('normalizeConfig rejects unsupported runtimes', () => {
  assert.throws(
    () => normalizeConfig({
      runtime: 'native',
      plugin: '.',
      slug: 'example-plugin',
    }, '/tmp/example-plugin'),
    /runtime/,
  );
});

test('process helpers expose runtime proof environment', () => {
  const config = normalizeConfig({
    runtime: 'playground',
    plugin: '.',
    slug: 'example-plugin',
    port: 9010,
  }, '/tmp/example-plugin');

  assert.equal(runtime(config), 'playground');
  assert.equal(proofUrl(config), 'http://localhost:9010');
  assert.equal(wpEnvEnv(config).WP_PROOF_RUNTIME, 'playground');
  assert.equal(wpEnvEnv(config).WP_PROOF_URL, 'http://localhost:9010');
});

let failures = 0;

for (const [name, fn] of tests) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`not ok - ${name}`);
    console.error(error.stack || error.message || error);
  }
}

if (failures > 0) {
  process.exit(1);
}
