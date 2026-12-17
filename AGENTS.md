# Collaboration agreement

Antigravity implements the current numbered prompt. Codex reviews the pushed changes and writes the next consolidated prompt for the user to relay. Target six prompts with a seventh reserved for defects.

1. Read PROJECT_PLAN.md, docs/PROGRESS.md and the current prompt. Check branch, remote and working tree. Work on main at https://github.com/ZainUlAbideen02/web-dopplr. Pull with git pull --ff-only when clean. Preserve uncommitted work and report divergence. Never force-push.
2. Address the review findings in the current prompt before new features. Keep later phases out of the current change. Do not replace working features or overwrite this plan during scaffolding.
3. Run relevant builds, lint, tests and visual checks. Record evidence, failures, pending work and reproduction commands in docs/PROGRESS.md. Keep docs/REQUIREMENTS.md current once created.
4. Stage intended files only. Inspect the staged diff for secrets, personal paths, model binaries and datasets. Commit, push to origin/main and verify the remote SHA. Report the branch, SHA, test results, setup commands and limitations. Stop at the handoff.
5. Codex fetches and fast-forwards, checks the actual diff and tests against the plan, then provides one prompt combining fixes with the next phase. The user relays prompts between agents.

Keep credentials, source documents, machine-specific paths, uploaded images, raw data and weights out of this public repository. Include safe environment templates and reproducible setup instructions. Do not fabricate metrics, approvals or successful checks.

Sanitized copies of the approved DOPPLR notebook and PDF may be committed under
`docs/research/`. Preserve the original classroom report meaning, remove absolute
paths, credential-like metadata, notebook outputs and execution state, and never
commit the semester requirements DOCX or private source references.
