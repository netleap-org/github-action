# Netleap Zero Trust for GitHub Actions

Let GitHub Actions jobs reach private Resources, such as a staging database or an internal package registry, through [Netleap](https://www.netleap.org). The action installs the Netleap Linux client on the runner, connects it with a [Service Key](https://www.netleap.org/docs/services), and removes the device from your network when the job ends, even if the job failed.

You don't open firewall rules or IP allowlists for GitHub's runners. The job gets exactly the Resources assigned to the Service Account, and you rotate or revoke its keys in the Netleap Admin Console.

## Usage

```yaml
name: Reach a private Resource
on: [push]
jobs:
  reach-private-resource:
    runs-on: ubuntu-latest
    steps:
      - uses: netleap-org/github-action@v1
        with:
          service-key: ${{ secrets.NETLEAP_SERVICE_KEY }}

      - name: Access a private Resource
        run: curl -fsS --retry 5 --retry-delay 2 --retry-all-errors http://staging-api.internal:8080/health
```

The retry in the last step matters: the route to a Domain Resource's address can reach the device a moment after its DNS answer, so the first connection to a new address can fail.

## Before you begin

- **A Service Account and a Service Key.** Create the Service Account under **Team → Services** in the Admin Console and generate a key for it, as [Create a Service Key](https://www.netleap.org/docs/linux-headless#create-a-service-key) shows. Store the key as a repository or organization secret named `NETLEAP_SERVICE_KEY`. A pre-authorized device key works too; the device then belongs to the admin who created the key.
- **Access to the Resource.** Devices enrolled with the key belong to the Service Account and get the Resources assigned to it. Open the Resource, click **Assign Access**, switch to **Service Account**, and pick it.
- **Room under the device limit.** Each running job is one of the Service Account's devices until it's removed.

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `service-key` | Yes | | A Netleap Service Key, or a pre-authorized device key. |
| `hostname` | No | `gha-<run ID>-<run attempt>` | Device name shown on the **Devices** page. |
| `version` | No | `latest` | Netleap Linux client version to install, such as `0.3.0`. |

## How it works

1. Downloads the Netleap Linux package for the runner's architecture (x64 or arm64) from `downloads.netleap.org`, verifies it against `SHA256SUMS`, and installs it. The package starts the Netleap service.
2. Waits for the service, then runs `netleap up` with the key on standard input, so the key never shows up in the process list or the log.
3. Fails the step unless `netleap status` reports the device as connected.
4. After the job, purges the package, which removes the device from your network.

If the runner is lost before the job ends, the device stays in your network, offline. Delete it on the **Devices** page.

## Requirements

- A Linux runner with `systemd`, `apt-get`, and passwordless `sudo`, such as GitHub's `ubuntu-latest` and `ubuntu-24.04-arm` runners. Self-hosted runners work if they meet the same requirements.
- Docker container jobs (`container:`) aren't supported: the client needs `/dev/net/tun` and the `NET_ADMIN` capability.
- For Windows runners, install the MSI and run `netleap up --auth-key=-` yourself, as [CI/CD pipelines with Netleap](https://www.netleap.org/docs/cicd-pipelines-with-netleap) shows.

## Support

Documentation: [netleap.org/docs](https://www.netleap.org/docs). Questions and problems: [support@netleap.org](mailto:support@netleap.org) or [netleap.org/support](https://www.netleap.org/support).

## Development

Report public bugs and feature requests in [Issues](https://github.com/netleap-org/github-action/issues). Run `node --test lib.test.js` locally. For the branch and review workflow, see [AGENTS.md](AGENTS.md).
