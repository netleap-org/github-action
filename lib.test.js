"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { input, packageUrl, defaultHostname } = require("./lib");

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

test("defaultHostname names the device after the run", () => {
  assert.equal(defaultHostname({ GITHUB_RUN_ID: "42", GITHUB_RUN_ATTEMPT: "2" }), "gha-42-2");
});
