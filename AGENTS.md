# Working on the Netleap GitHub Action

Use this repository’s Issues to track public bugs, changes and acceptance criteria. Open the linked issue before starting work. Keep implementation notes and verification results in the issue or pull request. Keep customer details and credentials out of public issues and pull requests.

Start a branch from the latest `main` and open a pull request. Describe what changed, why, the public issue it references, the checks run and any README updates. Use `Closes #N` when the change satisfies the issue. A maintainer reviews and merges the pull request.

Run `node --test lib.test.js` for changes. Enable the repository’s push check in a new clone with `git config --local core.hooksPath .githooks`. The README describes the supported inputs and runner lifecycle. Keep local drafts under the ignored `.scratch/` directory.
