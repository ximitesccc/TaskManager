'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const APP_URL = pathToFileURL(path.resolve(__dirname, '..', '..', 'assets', 'index.html')).href;
const OUT_DIR = path.resolve(__dirname, '..', '..', 'build', 'ui-test');

fs.mkdirSync(OUT_DIR, { recursive: true });

function outPath(name) {
  return path.join(OUT_DIR, name);
}

module.exports = { APP_URL, OUT_DIR, outPath };
