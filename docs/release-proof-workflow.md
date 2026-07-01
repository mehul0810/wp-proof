# Release Proof Workflow

`wp-proof` exists to create repeatable WordPress release evidence before a plugin or theme is promoted. The MVP should support two proof modes: disposable localhost proof and long-lived Studio parity proof.

## Proof Modes

### Disposable localhost proof

Use disposable proof when the worker needs a fast, isolated check of a candidate branch, pull request, tag, or packaged build.

Disposable proof has two runtimes:

- `docker`: the default release-proof path, backed by `wp-env` and Docker.
- `playground`: the fast no-Docker smoke path, backed by `wp-env --runtime=playground`.

Typical use cases:

- Validate that a candidate installs and activates on a clean WordPress site.
- Reproduce a release blocker without depending on an existing local Studio site.
- Capture smoke evidence for a pull request before human review.
- Compare behavior across WordPress and PHP versions where `.wp-env` can provide the matrix.

Expected behavior:

- Generate a temporary `.wp-env.json` from `wp-proof.config.json` and the selected proof target.
- Start `wp-env` in an isolated workspace using the configured runtime.
- Install and activate the target plugin or theme when the runtime supports the configured setup commands.
- Run configured smoke commands.
- Export proof artifacts, then stop or destroy the environment unless explicitly kept for debugging.

Docker disposable proof is the default for CI-like validation and implementation worker handoffs. Playground disposable proof is appropriate for quick browser/UI smoke where Docker is unavailable or unnecessary.

### Long-lived Studio parity proof

Use Studio parity proof when the release needs confirmation against the owner's real local workflow, site shape, or integrations.

Typical use cases:

- Validate workflows that rely on persistent content, settings, licenses, uploads, or other local state.
- Confirm behavior in the same Studio site used for product work.
- Record release evidence when a clean `.wp-env` site is insufficient to represent production-like usage.
- Run manual QA steps that need a browser, existing data, or connected services.

Expected behavior:

- Do not overwrite the Studio site or assume it is disposable.
- Use configuration to point at the expected local site path, URL, plugin path, and optional WP-CLI command runner.
- Run read-oriented checks first, then explicit smoke actions.
- Capture evidence without resetting content, deleting uploads, or changing unrelated plugins.

Studio parity proof is the escalation path when a disposable site passes but release confidence still depends on the owner's working environment.

## Release Quality Gates

A release proof should be considered complete only when the evidence covers the agreed gate set for that product.

Minimum MVP gates:

- Environment created or selected successfully.
- WordPress version, PHP version, product version, and proof target are recorded.
- Product installs and activates without fatal errors.
- Public entry points load without HTTP 500 responses.
- Configured WP-CLI smoke commands exit successfully when using the Docker runtime.
- Configured browser or HTTP smoke checks pass when enabled.
- Debug log is collected and scanned for fatal errors.
- Evidence bundle is written to a timestamped proof directory.

Recommended release gates:

- Packaged artifact proof, not only source checkout proof.
- Upgrade proof from the current public version to the candidate version.
- Deactivation and reactivation proof for plugins.
- Multisite proof when the product supports multisite.
- Known critical flows captured as screenshots or command output.
- Release metadata proof, including readme version, changelog entry, and stable tag when applicable.

## Evidence Output

Each proof run should produce a compact evidence bundle that can be attached to a pull request, issue, or release note.

Expected output directory:

```text
.wp-proof/runs/YYYYMMDD-HHMMSS-target/
```

Expected files:

- `summary.md`: human-readable result, target, mode, gates, failures, and next action.
- `manifest.json`: machine-readable metadata for the run.
- `wp-env.json`: generated `.wp-env` content used for disposable proof.
- `commands.log`: ordered command transcript with exit codes.
- `debug.log`: WordPress debug log when available.
- `screenshots/`: browser proof images when configured.
- `http/`: saved HTTP responses or status checks when configured.

The summary should lead with the decision:

- `Pass`: all required gates passed.
- `Fail`: at least one required gate failed.
- `Blocked`: proof could not complete because an environment, dependency, or credential was unavailable.
- `Needs Studio proof`: disposable proof passed, but release criteria require parity confirmation.

## Worker Handoff Rules

- Prefer disposable proof unless the task explicitly requires Studio parity.
- Do not treat source checkout activation as release proof when a packaged artifact is available.
- Keep the proof target, command list, and environment versions in the evidence bundle.
- Do not edit product files during proof unless the task is explicitly implementation work.
- If proof fails, preserve artifacts and report the first failing gate before proposing follow-up work.
