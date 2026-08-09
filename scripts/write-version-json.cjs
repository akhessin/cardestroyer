// Emits dist/version.json after every build (npm "postbuild" hook).
// The CI deploy-verification gate reads this tiny file instead of grepping
// the ~800KB app bundle: GitHub runners repeatedly failed to read the big
// asset's content (3 false-failed deploys on 2026-08-09) while small
// fetches from the same runner worked every time.
const fs = require('fs');
const path = require('path');
const { version } = require(path.join(__dirname, '..', 'package.json'));
const out = path.join(__dirname, '..', 'dist', 'version.json');
fs.writeFileSync(out, JSON.stringify({ version, builtAt: new Date().toISOString() }));
console.log(`✓ wrote ${out}: ${version}`);
