"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { input, packageUrl, defaultHostname, run, sleep, fail } = require("./lib");

const SOCKET = "/run/netleap/daemon.sock";

try {
  const key = input("service-key");
  if (!key) fail("service-key is required");
  console.log(`::add-mask::${key}`);
  if (process.platform !== "linux") fail("Netleap's GitHub Action runs on Linux runners only");

  const url = packageUrl(input("version") || "latest", process.arch);
  const deb = path.join(process.env.RUNNER_TEMP || os.tmpdir(), "netleap.deb");
  run("curl", ["-fsSL", "--retry", "3", "-o", deb, url]);
  run("sudo", ["apt-get", "install", "-y", "-qq", "-o", "DPkg::Lock::Timeout=300", deb]);
  // Recorded before connecting so the post step also cleans up after a failed connect.
  fs.appendFileSync(process.env.GITHUB_STATE, "installed=true\n");

  // The package starts the service, but `netleap up` fails right away until it answers.
  for (let waited = 0; !fs.existsSync(SOCKET); waited += 1) {
    if (waited >= 30) fail(`The Netleap service did not start within 30 seconds (${SOCKET} is missing)`);
    sleep(1000);
  }

  const hostname = input("hostname") || defaultHostname();
  // The key goes in on stdin so it never shows up in the process list.
  run("sudo", ["netleap", "up", "--auth-key=-", `--hostname=${hostname}`], { input: `${key}\n` });

  // `netleap up` exits 0 even if it isn't connected after 30 seconds; fail the step here instead.
  const status = execFileSync("sudo", ["netleap", "status"], { encoding: "utf8" });
  console.log(status);
  if (!/^State: connected/m.test(status)) fail("Netleap did not connect");
} catch (error) {
  fail(error.message);
}
