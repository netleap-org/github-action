"use strict";

const { run, fail } = require("./lib");

// Purging the package removes the device from the network; `netleap logout` would leave it on the Devices page.
if (process.env.STATE_installed === "true") {
  try {
    run("sudo", ["apt-get", "purge", "-y", "-qq", "netleap"]);
  } catch (error) {
    fail(`Removing the Netleap device failed: ${error.message}. Delete it on the Devices page.`);
  }
}
