# Project memory

## Product intent & audience

- Vite + React site for video transcripts.
- Pages: homepage, about, blog, transcript detail pages, contact and legal pages.
- Audience inferred: people looking to read/search video transcripts rather than watch.

## Brand personality & voice

- Not yet observed; content appears informational/editorial.

## Visual design & UX direction

- Multi-page structure implies routing (home, about, blog, transcripts, contact/legal); content-heavy pages suggest a reading-focused layout.
- No colors/typography confirmed yet.

## Decisions, constraints & rationale

- Package manager: npm hit a known peer-dependency resolution bug during install; **pnpm** works and was used to install dependencies successfully. Prefer pnpm for this project.
- Build verified successfully after install (no errors).
- Dev server starts automatically in this environment.

## Open questions & assumptions

- Routing library and data source for transcripts not yet confirmed.
- Whether transcripts are static content or fetched from a backend/API is unknown.
- Branding/design direction undefined; may need to establish or ask.