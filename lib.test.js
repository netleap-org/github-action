"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  input,
  packageUrl,
  checksumsUrl,
  packageFilename,
  curlArgs,
  aptPurgeArgs,
  verifyChecksum,
  defaultHostname,
} = require("./lib");

test("input reads hyphenated names the way the runner sets them", () => {
  assert.equal(input("service-key", { "INPUT_SERVICE-KEY": "  nlsvc_x \n" }), "nlsvc_x");
  assert.equal(input("version", {}), "");
});

test("packageUrl maps runner architectures and versions to download paths", () => {
  assert.equal(packageUrl("latest", "x64"), "https://downloads.netleap.org/netleap/latest/netleap-latest_amd64.deb");
  assert.equal(packageUrl("", "arm64"), "https://downloads.netleap.org/netleap/latest/netleap-latest_arm64.deb");
  assert.equal(packageUrl("0.3.0", "x64"), "https://downloads.netleap.org/netleap/v0.3.0/netleap_0.3.0_amd64.deb");
  assert.equal(packageUrl("v0.3.0", "arm64"), "https://downloads.netleap.org/netleap/v0.3.0/netleap_0.3.0_arm64.deb");
  assert.throws(() => packageUrl("0.3", "x64"), /version must look like/);
  assert.throws(() => packageUrl("latest", "ia32"), /x64 and arm64/);
});

test("checksumsUrl and packageFilename resolve sibling SHA256SUMS and entry name", () => {
  const latest = packageUrl("latest", "x64");
  assert.equal(checksumsUrl(latest), "https://downloads.netleap.org/netleap/latest/SHA256SUMS");
  assert.equal(packageFilename(latest), "netleap-latest_amd64.deb");

  const pinned = packageUrl("v0.3.0", "arm64");
  assert.equal(checksumsUrl(pinned), "https://downloads.netleap.org/netleap/v0.3.0/SHA256SUMS");
  assert.equal(packageFilename(pinned), "netleap_0.3.0_arm64.deb");
});

test("curlArgs enforces HTTPS, TLS 1.2, timeouts and retries", () => {
  const args = curlArgs("/tmp/netleap.deb", "https://downloads.netleap.org/netleap/latest/netleap-latest_amd64.deb");
  assert.deepEqual(args, [
    "-fsSL",
    "--proto",
    "=https",
    "--tlsv1.2",
    "--connect-timeout",
    "15",
    "--max-time",
    "120",
    "--retry",
    "3",
    "--retry-delay",
    "2",
    "-o",
    "/tmp/netleap.deb",
    "https://downloads.netleap.org/netleap/latest/netleap-latest_amd64.deb",
  ]);
});

test("aptPurgeArgs waits for the dpkg lock", () => {
  assert.deepEqual(aptPurgeArgs(), ["apt-get", "purge", "-y", "-qq", "-o", "DPkg::Lock::Timeout=300", "netleap"]);
});

test("verifyChecksum accepts matching entries and deletes unverified packages on failure", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "netleap-action-test-"));
  try {
    const file = path.join(dir, "netleap.deb");
    const content = Buffer.from("fake deb payload");
    const digest = crypto.createHash("sha256").update(content).digest("hex");

    fs.writeFileSync(file, content);
    verifyChecksum(file, `${digest}  netleap-latest_amd64.deb\n`, "netleap-latest_amd64.deb");
    assert.equal(fs.existsSync(file), true);

    verifyChecksum(file, `${digest.toUpperCase()} *netleap_0.3.0_arm64.deb\n`, "netleap_0.3.0_arm64.deb");
    assert.equal(fs.existsSync(file), true);

    fs.writeFileSync(file, Buffer.from("tampered payload"));
    assert.throws(
      () => verifyChecksum(file, `${digest}  netleap-latest_amd64.deb\n`, "netleap-latest_amd64.deb"),
      /Checksum mismatch for netleap-latest_amd64\.deb/,
    );
    assert.equal(fs.existsSync(file), false);

    fs.writeFileSync(file, content);
    assert.throws(
      () => verifyChecksum(file, `${digest}  other.deb\n`, "netleap-latest_amd64.deb"),
      /SHA256SUMS has no entry for netleap-latest_amd64\.deb/,
    );
    assert.equal(fs.existsSync(file), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("defaultHostname names the device after the run", () => {
  assert.equal(defaultHostname({ GITHUB_RUN_ID: "42", GITHUB_RUN_ATTEMPT: "2" }), "gha-42-2");
});
