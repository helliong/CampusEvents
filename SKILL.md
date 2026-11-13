---
name: git-commits
description: Create safe, focused Git commits with Conventional Commit titles and a mandatory detailed body passed through a second -m flag. Use when the user explicitly asks to commit changes, organize changes into commits, or prepare commit messages. Do not create a commit unless authorized.
---

# Git commits

## Scope and authorization

- Apply this skill whenever preparing or creating Git commits.
- Do not commit automatically after making code changes unless the user requested a commit or an existing project instruction explicitly authorizes it.
- Never push, create tags, open pull requests, amend commits, or rewrite history unless separately requested.
- Preserve the user's uncommitted work. Do not switch branches or discard changes without permission.

## Commit message format

Use **exactly two `-m` flags** for each commit:

```powershell
git commit -m "<type>(<optional-scope>): <short summary>" -m "<meaningful description of what changed and why>"
```

1. The first `-m` is the subject. Use lowercase type, optional concise scope, a colon and one space.
2. Keep the subject concise (ideally at most 72 characters), specific, and without a trailing period.
3. The second `-m` is **required for every commit**, including small or documentation-only commits.
4. Write a useful body explaining **what changed and why**. Mention important behavior changes or limitations when relevant. Do not simply repeat the subject.
5. Use English for commit text by default. If the repository consistently uses another language, follow its convention.
6. Avoid vague subjects such as `fix: fixes`, `chore: update files`, or `feat: changes`.

## Allowed types

- `feat`: add user-facing or developer-facing functionality.
- `fix`: correct a defect. Use `fix`, not `fixed`, to follow Conventional Commits.
- `docs`: change documentation only.
- `refactor`: change internal structure without changing behavior.
- `style`: formatting or whitespace changes without behavioral effects.
- `perf`: improve performance.
- `test`: add or adjust automated tests.
- `build`: change build tooling, packaging, or dependencies.
- `ci`: change continuous integration configuration or workflows.
- `chore`: other maintenance changes that do not fit the types above.
- `revert`: revert a previous change; identify the reverted commit in the body.

Choose the type from the actual diff, not merely from the user's task wording. Use a scope when it helps identify the affected area, for example `auth`, `api`, `ui`, or `config`.

For breaking changes, use `!` after the type/scope and explain the incompatibility in the body, including a `BREAKING CHANGE:` footer when required by repository tooling.

## Workflow before every commit

1. Check repository state and branch with `git status --short --branch`.
2. Review relevant changes with `git diff` and, if necessary, `git diff --cached`.
3. Identify which files belong to the requested task. Do not mix unrelated files or other people's edits into the commit.
4. Stage only the required files using explicit paths with `git add -- <path>`. For mixed files, stage only relevant hunks if safe; otherwise stop and ask.
5. Review the staged content with `git diff --cached --stat`, `git diff --cached`, and `git diff --cached --check`.
6. Check for secrets, credentials, tokens, private keys, personal data, generated artifacts, and environment files. Never knowingly commit these unless a safe, explicit exception applies (for example, a sanitized `.env.example`).
7. Run checks appropriate to the change and available in the repository (for example tests, lint, typecheck, or build). Do not invent commands or claim that checks passed when they were not run. If checks fail, investigate and report the result; do not hide failures or bypass hooks.
8. Choose the type and scope based on the staged diff. Write a specific subject and meaningful body.
9. Create the commit with **two `-m` flags**. Never use a single-message-only commit.
10. Verify the resulting commit with `git show -1 --format=fuller --stat` and check the remaining working tree with `git status --short`.

## Safety and grouping

- Prefer small, logical, reviewable commits. Split unrelated features, fixes, documentation updates, and refactors where practical.
- Do not use `git add .` or `git add -A` by default: they can capture unrelated work.
- Do not use `--no-verify`, `git reset --hard`, `git clean -fd`, `git push --force`, or `git commit --amend` without explicit approval.
- Never include secrets or accidentally staged files just to finish a commit.
- Respect existing repository rules (`AGENTS.md`, hooks, and project-specific Git conventions), unless they conflict with an explicit user instruction; raise the conflict rather than silently guessing.
- If a hook fails, resolve task-related issues when safe; otherwise explain the blocker. Do not silently skip hooks.

## Examples

```powershell
git commit -m "feat(ui): add responsive navigation" -m "Implemented a mobile navigation menu with keyboard controls. Adjusted the layout for smaller viewports."

git commit -m "fix(api): handle empty responses" -m "Prevented a runtime error when the endpoint returns no data. Added a fallback state for the affected view."

git commit -m "docs(readme): clarify local setup" -m "Documented environment variables and the development startup command to make onboarding more reliable."
```

## Report after committing

Tell the user the commit hash, subject, which changes were included, and which checks ran (passed, failed, or skipped). State explicitly if unrelated working-tree changes remain. Do not claim the commit was pushed unless a push was explicitly requested and successfully completed.
