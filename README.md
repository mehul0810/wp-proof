# wp-proof

Disposable WordPress proof environments for plugin release readiness.

`wp-proof` is a small CLI wrapper around `wp-env` for repeatable localhost
proof runs. It supports Docker-backed release proof by default and a lighter
Playground runtime for fast no-Docker smoke checks. It is intended for product
orchestrators and implementation workers that need a clean WordPress install
for plugin activation, admin smoke tests, Playwright screenshots, package
checks, and release-readiness evidence.

## Status

MVP scaffold. The current implementation focuses on:

- project config creation,
- Docker and Playground runtime selection,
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

Use Playground for a fast no-Docker smoke instance:

```bash
wp-proof init --plugin . --slug my-plugin --runtime playground --force
wp-proof start
```

Run a full proof cycle:

```bash
wp-proof proof --destroy
```

## Configuration

`wp-proof init` creates `wp-proof.config.json`.

```json
{
  "runtime": "docker",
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

## Runtime Strategy

Use `runtime: "docker"` for production release gates. It uses `wp-env` with
Docker, supports WP-CLI passthrough, and is the closest fit for package,
database, multisite, and release-readiness checks.

Use `runtime: "playground"` for lightweight smoke tests when Docker is not
available or when a product worker needs a quick browser-checkable site. It uses
`wp-env start --runtime playground`. WP-CLI passthrough is intentionally blocked
in this mode because `wp-env run` is not available for the Playground runtime.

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
