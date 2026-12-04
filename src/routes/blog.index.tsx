import { createFileRoute, Link } from "@tanstack/react-router";
import { CATEGORIES, POSTS } from "@/lib/blog";

export const Route = createFileRoute("/blog/")({
  validateSearch: (s: Record<string, unknown>) => ({ category: typeof s["category"] === "string" ? (s["category"] as string) : undefined }),
  head: () => ({ meta: [{ title: "Blog – YouTube Transcript, Captions & SEO Tips | TubeScript" }, { name: "description", content: "Guides on YouTube transcripts, subtitles, content repurposing, YouTube SEO, translation and creator tips." }, { property: "og:title", content: "TubeScript Blog" }, { property: "og:description", content: "Guides on YouTube transcripts, subtitles, content repurposing, YouTube SEO, translation and creator tips." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Blog,
});

function Blog() {
  const { category } = Route.useSearch();
  const cats = category ? CATEGORIES.filter((c) => c.slug === category) : CATEGORIES;
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-xs font-semibold ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`;
  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">TubeScript <span className="text-primary">Blog</span></h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Guides and tips on YouTube transcripts, subtitles, SEO and turning videos into content.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link to="/blog" search={{ category: undefined }} className={chip(!category)}>All</Link>
        {CATEGORIES.map((c) => <Link key={c.slug} to="/blog" search={{ category: c.slug }} className={chip(category === c.slug)}>{c.name}</Link>)}
      </div>
      {cats.map((c) => {
        const posts = POSTS.filter((p) => p.category === c.slug);
        return (
          <section key={c.slug} className="mt-12">
            <h2 className="font-display text-2xl font-bold">{c.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="rounded-2xl border border-border bg-card p-5 transition hover:border-primary">
                  <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} • {p.readMin} min read</p>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug">{p.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.excerpt}</p>
                </Link>
              ))}
              {!posts.length && <p className="text-sm text-muted-foreground">Posts coming soon.</p>}
            </div>
          </section>
        );
      })}
    </main>
  );
}
