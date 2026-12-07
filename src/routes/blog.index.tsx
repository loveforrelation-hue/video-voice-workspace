import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Search, Clock, BookOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CATEGORIES, POSTS, categoryName, type Post } from "@/lib/blog";

export const Route = createFileRoute("/blog/")({
  validateSearch: (s: Record<string, unknown>) => ({ category: typeof s["category"] === "string" ? (s["category"] as string) : undefined }),
  head: () => ({ meta: [{ title: "Blog – YouTube Transcript, Captions & SEO Tips | TubeScript" }, { name: "description", content: "Guides on YouTube transcripts, subtitles, content repurposing, YouTube SEO, translation and creator tips." }, { property: "og:title", content: "TubeScript Blog" }, { property: "og:description", content: "Guides on YouTube transcripts, subtitles, content repurposing, YouTube SEO, translation and creator tips." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Blog,
});

function Blog() {
  const { category } = Route.useSearch();
  const [query, setQuery] = useState("");
  const posts = POSTS.filter((p) => (!category || p.category === category) && `${p.title} ${p.excerpt} ${categoryName(p.category)}`.toLowerCase().includes(query.trim().toLowerCase()));
  const featured = !category && !query.trim() ? POSTS[0] : undefined;
  const chip = (on: boolean) => `h-9 shrink-0 rounded-md border px-3 text-xs font-medium ${on ? "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background" : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"}`;
  return (
    <main className="blog-editorial min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
        <header className="grid items-end gap-6 border-b border-border pb-8 lg:grid-cols-[1fr_340px]">
          <div><p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground"><BookOpen className="h-4 w-4" /> The TubeScript Journal</p><h1 className="font-display text-3xl font-bold md:text-5xl">YouTube, in words.</h1><p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">Practical guides to transcripts, captions and making more of every video.</p></div>
          <div className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3"><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input aria-label="Search articles" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search articles…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />{query && <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Clear search" onClick={() => setQuery("")}><X /></Button>}</div>
        </header>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0">
            {featured && <section className="mb-8 border-b border-border pb-8"><p className="mb-3 text-xs font-semibold uppercase text-primary">Editor's pick</p><Link to="/blog/$slug" params={{ slug: featured.slug }} className="group block"><h2 className="max-w-2xl text-2xl font-bold leading-tight transition group-hover:text-primary md:text-3xl">{featured.title}</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">{featured.excerpt}</p><div className="mt-5 flex flex-wrap items-center gap-4"><PostMeta post={featured} /><span className="inline-flex items-center gap-2 text-sm font-semibold">Read guide <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></div></Link></section>}
            <nav aria-label="Blog categories" className="mb-6 flex gap-2 overflow-x-auto pb-2">
              <Button asChild variant="outline" className={chip(!category)}><Link to="/blog" search={{ category: undefined }}>All articles</Link></Button>
              {CATEGORIES.map((c) => <Button asChild variant="outline" key={c.slug} className={chip(category === c.slug)}><Link to="/blog" search={{ category: c.slug }}>{shortCategory(c.slug)}</Link></Button>)}
            </nav>
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{category ? shortCategory(category) : "Latest articles"}</h2><span className="text-xs text-muted-foreground">{posts.length} {posts.length === 1 ? "article" : "articles"}</span></div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {posts.map((p) => <article key={p.slug} className="flex flex-col rounded-lg border border-border bg-card p-5 transition hover:border-foreground/30"><p className="text-xs font-medium text-primary">{shortCategory(p.category)}</p><Link to="/blog/$slug" params={{ slug: p.slug }} className="group mt-3 flex flex-1 flex-col"><h3 className="text-lg font-semibold leading-snug group-hover:underline underline-offset-4">{p.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p><div className="mt-auto flex items-center justify-between gap-2 pt-6"><PostMeta post={p} /><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" /></div></Link></article>)}
            </div>
            {!posts.length && <div className="border-y border-border py-12 text-center"><Search className="mx-auto mb-3 h-6 w-6 text-muted-foreground" /><h3 className="font-semibold">No articles found</h3><p className="mt-2 text-sm text-muted-foreground">Try a different search or category.</p><Button variant="outline" className="mt-4" onClick={() => setQuery("")}>Clear search</Button></div>}
          </div>
          <aside className="space-y-8 border-t border-border pt-8 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <section><h2 className="mb-4 text-sm font-semibold">Browse topics</h2><nav aria-label="Browse topics" className="space-y-1">{CATEGORIES.map((c) => <Button asChild variant="ghost" key={c.slug} className="h-auto w-full justify-between gap-3 whitespace-normal px-2 py-2.5 text-left text-sm text-muted-foreground"><Link to="/blog" search={{ category: c.slug }} activeOptions={{ exact: true, includeSearch: true }} activeProps={{ className: "bg-muted text-foreground" }}><span>{shortCategory(c.slug)}</span><span className="text-xs">{POSTS.filter((p) => p.category === c.slug).length}</span></Link></Button>)}</nav></section>
            <section className="border-t border-border pt-6"><h2 className="mb-4 text-sm font-semibold">Start here</h2><div className="space-y-5">{POSTS.slice(0, 3).map((p, i) => <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="flex gap-3 text-sm leading-snug hover:underline underline-offset-4"><span className="text-xs text-muted-foreground">0{i + 1}</span><span>{p.title}</span></Link>)}</div></section>
            <section className="border-t border-border pt-6"><BookOpen className="mb-3 h-5 w-5 text-primary" /><h2 className="font-semibold">From video to text.</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Your next transcript is one link away.</p><Button asChild variant="outline" className="mt-4 w-full"><Link to="/">Open transcript tool <ArrowRight /></Link></Button></section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function shortCategory(slug: string) {
  const names: Record<string, string> = { "transcript-guides": "Transcripts", "captions-subtitles": "Captions & subtitles", "content-repurposing": "Content repurposing", "youtube-seo": "YouTube SEO", "study-research": "Study & research", "translation-languages": "Translation", "creator-tips": "Creator tips" };
  return names[slug] ?? categoryName(slug);
}

function PostMeta({ post }: { post: Post }) {
  return <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground"><time dateTime={post.date}>{new Date(`${post.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time><span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{post.readMin} min</span></div>;
}
