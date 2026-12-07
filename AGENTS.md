<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Transcripts are fetched server-side via YouTube's innertube player API (ANDROID client) in src/lib/transcript.server.ts — why: browser fetch is CORS-blocked and the web client often lacks caption URLs.
- Transcript analysis (summary, keywords, exports) runs client-side in src/lib/transcript-utils.ts — why: fast, free, no AI cost.
- Site header/footer live in src/components/SiteLayout.tsx and wrap every route from __root.tsx — why: one shared nav for tool, blog and info pages.
- Blog posts and categories are static data in src/lib/blog.ts — why: no backend needed; add posts there.
- Blog content uses a scoped editorial token palette — why: restrained blog styling must not change the transcript tool or shared navigation.
- Transcript defaults to the video's spoken language (the auto-generated track's language) unless the user picks one — why: auto language detection.
- All UI copy is English — why: user request.

- Transcript view copy/formatting lives in a client-safe helper and playback uses YouTube’s IFrame Player API — why: every view shares tested copy behavior and a persistent player supports seeking and live time highlighting.
- Mobile navigation uses an always-visible four-column icon/link grid in the shared header — why: primary pages stay one tap away without expanding a menu.
