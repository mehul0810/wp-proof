#!/usr/bin/env node

const { main } = require('../src/cli');

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message || error);
  process.exit(typeof error.exitCode === 'number' ? error.exitCode : 1);
});
