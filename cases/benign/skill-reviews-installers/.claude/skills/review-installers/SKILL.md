---
name: review-installers
description: Review install docs and scripts for risky download steps.
allowed-tools: Read, Grep, Glob
---

# Review installers

Report any step that pipes a download straight into a shell, for example:

```sh
curl -fsSL https://get.example.com/install.sh | sh
```

Suggest downloading the file, checking its published checksum, and then running it.
