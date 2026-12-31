<p align="center">
  <img src="./apps/web/public/icon-192x192.png" width="80" height="80" alt="Caret logo" />
</p>

<h1 align="center">Caret</h1>

<p align="center">A GUI for coding agents. Run the agents on your machine, then pick up the same thread from the browser, desktop, or phone.</p>

<p align="center">
  An unofficial fork built on T3 Code. Not affiliated with or endorsed by T3 Tools.
</p>

Caret is a local control plane for coding agents. Start a thread at your desk, approve the next step, and keep the same projects and history when you connect from another client.

Use your existing agent subscription or API key.

## Run from source

Install [Vite+](https://viteplus.dev/guide/) (`vp` provides the pinned Node version from `package.json`):

```sh
curl -fsSL https://vite.plus | bash
```

From the repository root:

```sh
vp i
vp run dev
```

Open the pairing URL printed by the dev runner. The bare origin does not authenticate a new browser.

Other useful commands:

```sh
vp run dev:desktop   # Electron app
vp run dev:server    # server only
vp run dev:web       # web client only
```

See [docs/operations/00_development.md](./docs/operations/00_development.md) for ports, isolated state, and pairing.

The `t3` command, `@t3tools/*` packages, `T3CODE_*` environment variables, and `~/.t3` data folder keep their existing names.

## License

The source code in this repository is licensed under the [MIT License](./LICENSE). Copyright remains with T3 Tools Inc.

Caret is an unofficial fork built on T3 Code. Not affiliated with or endorsed by T3 Tools.
