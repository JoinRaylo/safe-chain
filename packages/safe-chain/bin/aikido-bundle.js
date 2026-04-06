#!/usr/bin/env node

import { main } from "../src/main.js";
import { initializePackageManager } from "../src/packagemanager/currentPackageManager.js";
import { setEcoSystem, ECOSYSTEM_RUBY } from "../src/config/settings.js";

setEcoSystem(ECOSYSTEM_RUBY);
initializePackageManager("bundler");

(async () => {
  var exitCode = await main(process.argv.slice(2));
  process.exit(exitCode);
})();
