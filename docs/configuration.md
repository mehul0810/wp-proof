# Configuration

`wp-proof` uses a project-level `wp-proof.config.json` file as the stable MVP contract between product orchestrators and the Node CLI. The CLI can then generate a `.wp-env` config, run `wp-env` with either Docker or Playground, execute proof steps, and collect evidence.

The MVP configuration should stay small and explicit. It should describe what to prove, which environment to use, and which checks produce release evidence.

## Example

```json
{
  "runtime": "docker",
  "plugin": ".",
  "slug": "example-plugin",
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
    "wp plugin activate example-plugin"
  ],
  "proof": [
    "npm test"
  ]
}
```

## Field Intent

### `runtime`

Runtime used for the disposable WordPress environment.

- `docker`: default release-proof runtime. Uses `wp-env` with Docker and supports `wp-proof cli` / WP-CLI-backed seed commands.
- `playground`: fast no-Docker smoke runtime. Uses `wp-env start --runtime playground`; keep seed/proof steps browser or HTTP oriented because `wp-env run` is unavailable.

### `plugin`

Local path to the plugin source checkout or proof target. The MVP maps this path into the generated `plugins` list for `wp-env`.

### `slug`

WordPress plugin slug. The default seed command uses it to activate the plugin.

### `wp`

Optional WordPress core target passed through to generated `wp-env` config. `null` means `wp-env` default.

### `php`

PHP version passed through as `phpVersion` in generated `wp-env` config.

### `port` and `testsPort`

Ports for the generated disposable WordPress environments.

### `stateDir`

Local state directory used through `WP_ENV_HOME`. Keep this inside the project or temporary worktree so disposable proof state is easy to clean.

### `wpEnvFile`

Generated `.wp-env` config path. This file is an implementation artifact; do not treat it as the durable proof contract.

### `config`

WordPress constants written into the generated `wp-env` config.

### `extraPlugins` and `themes`

Additional local paths to map into the disposable environment.

### `seed`

Ordered setup commands. Commands that start with `wp ` are executed through `wp-env run cli wp ...`; other commands run from the project directory.

In `playground` runtime, `wp ` commands are not supported. Prefer an empty `seed` list, project-local scripts, or browser-level proof commands.

### `proof`

Ordered proof commands. Use this for package checks, browser smoke tests, or project-specific validation commands.

Proof commands receive `WP_PROOF_RUNTIME` and `WP_PROOF_URL` environment variables so browser tests can target the active disposable site without hard-coding ports.

## Current Command Flow

1. `wp-proof init` writes `wp-proof.config.json`.
2. `wp-proof config` writes the generated `.wp-env` config.
3. `wp-proof start` starts the disposable environment.
4. `wp-proof seed` runs setup commands.
5. `wp-proof test` runs proof commands.
6. `wp-proof proof` runs start, seed, proof, and then stop or destroy.

## `.wp-env` Generation Concepts

The Node CLI translates `wp-proof.config.json` into a generated `.wp-env` config for disposable proof.

Generation rules:

- Keep generated files inside the proof workspace or project worktree.
- Map `plugin` plus `extraPlugins` into `plugins`.
- Map `themes` into `themes`.
- Apply `wp`, `php`, `port`, and `testsPort` when supported by `wp-env`.
- Set debug constants by default for proof runs.
- Pass `--runtime playground` only when the project explicitly selects the Playground runtime.
- Record the generated config in later evidence bundles.

The generated file is an implementation detail. The durable API is `wp-proof.config.json`.

## Overrides

The MVP currently supports CLI flags for initialization and generated config paths. Later versions can support overrides in this order:

1. Defaults built into the CLI.
2. `wp-proof.config.json`.
3. Local untracked override file, such as `wp-proof.local.json`.
4. CLI flags.

Local overrides are appropriate for Studio paths, ports, and credentials. Shared configuration should avoid machine-specific values.
