# wp-proof

Disposable WordPress proof environments for plugin release readiness.

`wp-proof` is a small CLI wrapper around `wp-env` for repeatable localhost
proof runs. It is intended for product orchestrators and implementation workers
that need a clean WordPress install for plugin activation, admin smoke tests,
Playwright screenshots, package checks, and release-readiness evidence.

## Status

MVP scaffold. The current implementation focuses on:

- project config creation,
- `.wp-env` config generation,
- `wp-env` lifecycle wrappers,
- WP-CLI passthrough,
- seed/proof command hooks,
- dependency-light local tests.

## Install Locally

```bash
npm install
npm link
```

## Quick Start

From a WordPress plugin repository:

```bash
wp-proof init --plugin . --slug my-plugin
wp-proof config
wp-proof doctor --config wp-proof.config.json
wp-proof start
wp-proof cli -- plugin list
wp-proof seed
wp-proof test
wp-proof destroy
```

Run a full proof cycle:

```bash
wp-proof proof --destroy
```

## Configuration

`wp-proof init` creates `wp-proof.config.json`.

```json
{
  "plugin": ".",
  "slug": "my-plugin",
  "wp": null,
  "php": "8.2",
  "port": 8890,
  "testsPort": 8891,
  "stateDir": ".wp-proof/state",
  "wpEnvFile": ".wp-env.wp-proof.json",
  "config": {
    "WP_DEBUG": true,
    "SCRIPT_DEBUG": true
  },
  "extraPlugins": [],
  "themes": [],
  "seed": [
    "wp plugin activate my-plugin"
  ],
  "proof": [
    "npm test"
  ]
}
```

## Disposable vs Studio Proof

Use `wp-proof` for disposable localhost evidence that should be repeatable and
safe to destroy. Use long-lived WordPress Studio instances for custom-domain
integration reproduction, owner visual review, and parity checks that need real
local data.

## Validation

```bash
npm run lint
npm test
```
