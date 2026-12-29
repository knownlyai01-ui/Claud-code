# Claud-code

A lightweight, API-driven coding agent built primarily with **Node.js + TypeScript**, with optional **Python** helpers. It is designed for modest devices such as Android phones using Termux: the phone runs the CLI and project tools while a configured remote model performs inference.

This is an independent implementation. It does not contain Anthropic's proprietary Claude Code source, and it does not claim identical model quality or feature parity.

## Current MVP

- Chat with an OpenAI-compatible model endpoint.
- Agent tools for listing, reading, writing and searching project files.
- Project-root path boundary checks.
- Limited predefined test/build commands; no arbitrary shell execution.
- Git status and diff summary.
- Bounded file sizes, tool rounds and command timeouts.
- Optional Python standard-library project inventory helper.

## Requirements

Node.js 20+, npm, optional Python 3.10+, and an API key for an OpenAI-compatible model endpoint. The phone runs the lightweight client; model inference is remote. API usage may cost money depending on provider and plan.

## Setup

```bash
git clone https://github.com/knownlyai01-ui/Claud-code.git
cd Claud-code
npm install
cp .env.example .env
```

Edit `.env`, set `AI_API_KEY`, configure `AI_BASE_URL` and `AI_MODEL`, and set `PROJECT_DIR` to the folder the agent should work in. Then run:

```bash
npm run dev
```

Build with `npm run build`; run the compiled CLI with `npm start`.

## Android / Termux

Install Termux from its official F-Droid or GitHub distribution, then:

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git python
git clone https://github.com/knownlyai01-ui/Claud-code.git
cd Claud-code
npm install
cp .env.example .env
```

Edit `.env` with a terminal text editor, add your API key, set `PROJECT_DIR`, then run `npm run dev`. Keep project files and dependencies on internal storage where possible. Never commit or share `.env`.

Optional Python inventory helper:

```bash
python python/analyze.py /path/to/project
```

## Security limitations

This is an early MVP, not a production-grade autonomous coding system. It intentionally does not execute arbitrary terminal commands, install packages, access files outside the selected project, or perform Git writes. Review agent-generated changes before using them. Add approval gates and stronger sandboxing before expanding tool permissions.

## Roadmap

1. Streaming and provider presets.
2. Context budgeting and ignore-file support.
3. Diff previews and explicit approval before writes.
4. Git branch/commit workflows with confirmation.
5. MCP client support and reusable skills.
6. Web UI and session persistence.
7. Optional Python-powered code indexing.
8. Tests, permissions, audit log and recovery.

Claude Code-like workflows are the target; 99% feature parity is a multi-stage engineering project, not a feature this starter version already has.
