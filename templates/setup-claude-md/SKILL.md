---
name: setup-claude-md
description: Writes or updates CLAUDE.md for this workspace from what is on disk and a short interview with the user about their projects, tickets, branches, commits and working rules. Use when the user runs /setup-claude-md or asks to set up or update their CLAUDE.md.
---

# Set up CLAUDE.md

Write a CLAUDE.md that fits this user and this workspace. Every rule in it must come from this workspace or from the user's answers. Don't copy rules from other projects and don't invent conventions.

## 1. Look before asking

Read only; change nothing yet. The workspace root is the folder this session started in.

- **Existing instructions**: `CLAUDE.md` in the workspace root and in each top-level folder, and `~/.claude/CLAUDE.md`. If the root `CLAUDE.md` exists, this run updates it: keep what the user wrote unless they ask to change it.
- **Projects**: list the top-level folders, skipping names that start with `.` or `_`, and `node_modules`. For each, note whether it is a git repo and its stack from its manifest (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `*.csproj` and so on). Read the README's first lines only when the name doesn't say what it is.
- **Git habits**, per repo: `git config user.email`, local branch names (`git branch --format='%(refname:short)'`), the user's last 20 commit subjects (`git log --author=<email> -20 --format=%s`) and the remote branches (`git branch -r`). Look for a ticket ID pattern such as `ABC-123`, a branch naming pattern, a commit subject format and the long-lived base branches.
- **Team**: if `.claude/agents/*.md` exist, note each agent's name and home folders.
- Never open or quote `.env` files, keys or other credential files.

## 2. Ask the user

Summarise what you found in a few lines, then ask these together (use your question tool if you have one), offering what you detected as the default answer:

1. Which of these projects do you work on, and what is your role?
2. Do you use tickets? If so, the ID format and whether Claude should ask for one before starting work.
3. How do you name branches, and which base branches do you cut from?
4. What format do commit messages follow? Anything that must never appear in them?
5. How should Claude work: when to commit or push, code comments, which tests or checks to run, anything it must never do?

Skip a question the user has already answered. If the user skips one, leave that section out.

## 3. Propose

Show the full draft (for an update, show only the sections that change) and wait for the user to confirm. If they change something, show it again.

Use this outline and keep only the sections that have real content:

```md
# {workspace} rules

These rules apply to every project in this workspace.

## Projects

| Folder | What it is | Stack |
|---|---|---|
| `api` | Orders REST API | Node, Express |

## Before starting work
- ...

## Branches
Format: `...`, for example `...`

## Commits
Format: ...

## Writing code
- ...

## Team
- `web-dev` owns `web`, `ui-kit`
```

Style:

- Short bullets in plain words, one rule per bullet.
- Examples come from this workspace: real folder, branch and ticket names.
- No secrets, tokens, passwords or private hostnames.

## 4. Write

- Write the root `CLAUDE.md` once the user confirms.
- Offer a `CLAUDE.md` inside a project folder only for projects with rules of their own, such as their own build and test commands. Write one only if the user says yes.
- Never overwrite an existing `CLAUDE.md` without showing the change first.
- Don't change any other file.

## 5. Finish

List the files you wrote. Tell the user that Claude reads CLAUDE.md at the start of every session, and that running `/setup-claude-md` again updates it.
