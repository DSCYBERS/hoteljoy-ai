# AI Hotel OS — Antigravity multi-subagent repair & expansion pack

This is an agent **configuration**, not an implemented code fix. Place its `.agents` folder in the root of the **existing** AI Hotel OS repository without replacing any existing agents/rules of the same name. Review and merge conflicts. The orchestrator prompt is in `MASTER_PROMPT.md`.

Custom agent files: `.agents/agents/*.md`; permanent rule: `.agents/rules/hotel-os-guardrails.md`; skill: `.agents/skills/hotel-os-acceptance/SKILL.md`.

Open the project in Antigravity, start with `MASTER_PROMPT.md`, optionally use `/agents` to check loaded agents. Antigravity can use `/swarm` for independent tracks, `/boost` for difficult race conditions and `/teamwork` for milestone-based coordination when available on your account. Agents should not be given destructive shell permissions by default.

No live codebase, credentials, or third-party OTA access was available to the creator of this pack. An Antigravity agent must inspect and verify them within your own repo/environment.
