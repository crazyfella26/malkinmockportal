# malkinmockportal 🎀

Chapter-wise NEET-UG mock portal ready for free hosting on **Vercel**.

## Included
- Login gate: **Welcome back, Malkin ji! 🎀** with passcode `malkinhuyaar`
- Pookie pink & white UI with custom silhouette navbar mark
- **No Full-Length Mocks** — only 100% FREE chapter-wise mocks:
  - Biology (30 chapters × 25 mocks = 750 tests)
  - Physics (27 chapters × 25 mocks = 675 tests)
  - Chemistry (19 chapters × 25 mocks = 475 tests)
- Real NEET-UG formats (`mcq`, `assertion-reason`, `statement`, `match`)
- Unseen-first question tracking, `Flag Question`, `Review Later`, floating palette, timer, score modal, performance summary, and review explanations in `localStorage`

## Deploy on Vercel
1. Extract this zip and push to a GitHub repository.
2. Go to Vercel → **Add New → Project** → import the repository → **Deploy**.
3. Drop custom JSON packs at `public/data/<subject>/<chapter-slug>/test-01.json` (`{ "questions": [...] }`) whenever you want to override fallback sets.
