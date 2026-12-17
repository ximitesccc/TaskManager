#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');
const path = require('path');

const checks = [
  'pages.js',
  'native-mock.js',
  'shizuku-mock.js',
  'game-demo.js',
  'game-native.js',
  'cleanup.js',
  'startup-native.js',
  'settings.js',
  'topbar-320.js',
  'game-320.js',
  'desktop.js',
  'anim.js',
  'anim2.js',
  'shot.js',
];

let failed = false;
for (const check of checks) {
  console.log(`\n=== ${check} ===`);
  const result = spawnSync(process.execPath, [path.join(__dirname, check)], { stdio: 'inherit' });
  if (result.error) {
    console.error(result.error);
    failed = true;
    break;
  }
  if (result.status !== 0) {
    console.error(`check failed: ${check} (exit ${result.status})`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
