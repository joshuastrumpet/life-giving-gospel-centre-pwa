# Rules for working on this project

1. Read `docs/PRD.md` and `docs/ARCHITECTURE.md` first.
2. The Android project at `D:\Projects\Life Giving Gospel Centre` is **read-only**. Never change it.
3. Version 2 screenshots in `reference/v2-screenshots` are the final word on appearance. Then the Android code.
4. Before each phase, read that screen's Android source line by line.
5. Plan first. Work one phase at a time, then stop, show the user and wait for approval.
6. Explain in simple language, step by step.
7. Zero cost: no paid services. No CDNs: fonts, scripts and styles ship with the app.
8. Tamil text: `word-break: keep-all; overflow-wrap: normal; hyphens: none;`.
9. Never commit secrets (`.env`, Firebase service keys, `google-services.json`). The GitHub repo is public.
10. Push nothing to GitHub until the user says so.
11. Before calling a phase done, run `npm test` and `npm run build`, and compare with the screenshots.
