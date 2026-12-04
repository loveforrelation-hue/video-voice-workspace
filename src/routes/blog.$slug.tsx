import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { POSTS, categoryName } from "@/lib/blog";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = POSTS.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [{ title: `${loaderData.post.title} | TubeScript Blog` }, { name: "description", content: loaderData.post.excerpt }, { property: "og:title", content: loaderData.post.title }, { property: "og:description", content: loaderData.post.excerpt }, { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" }]
      : [{ title: "Post not found | TubeScript" }, { name: "description", content: "This TubeScript guide could not be found." }, { property: "og:title", content: "Post not found | TubeScript" }, { property: "og:description", content: "This TubeScript guide could not be found." }, { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }],
  }),
  component: PostPage,
  notFoundComponent: () => <main className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="font-display text-3xl font-bold">Post not found</h1><Link to="/blog" search={{ category: undefined }} className="mt-4 inline-block text-primary">Back to blog</Link></main>,
  errorComponent: () => <main className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="font-display text-3xl font-bold">This post didn't load</h1><Link to="/blog" search={{ category: undefined }} className="mt-4 inline-block text-primary">Back to blog</Link></main>,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <Link to="/blog" search={{ category: post.category }} className="text-sm font-semibold text-primary">{categoryName(post.category)}</Link>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{post.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{new Date(post.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} • {post.readMin} min read</p>
      <div className="mt-8 space-y-4 text-lg leading-relaxed">{post.body.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="mt-10 rounded-2xl border border-border bg-card p-6"><p className="font-display text-xl font-bold">Try it yourself</p><p className="mt-1 text-muted-foreground">Get any YouTube transcript in seconds — free.</p><Link to="/" className="mt-4 inline-block rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground">Open Transcript Tool</Link></div>
    </main>
  );
}
