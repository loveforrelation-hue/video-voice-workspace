import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About Us | TubeScript" }, { name: "description", content: "TubeScript is a free YouTube transcript generator built to make video content searchable, readable and reusable." }, { property: "og:title", content: "About TubeScript" }, { property: "og:description", content: "TubeScript is a free YouTube transcript generator built to make video content searchable, readable and reusable." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <Page title="About TubeScript" intro="We make every YouTube video readable, searchable and reusable — for free.">
      <p>TubeScript started with a simple frustration: getting clean text out of a YouTube video took too many steps. So we built a tool that does it in one paste.</p>
      <h2>What we do</h2>
      <p>TubeScript fetches a video's captions, detects the spoken language automatically, and gives you a transcript you can search, translate, summarize and download as TXT, SRT, VTT, CSV, JSON or Markdown.</p>
      <h2>Who it's for</h2>
      <p>Students reviewing lectures, creators repurposing content, marketers researching topics, journalists quoting interviews, and anyone who would rather read than rewatch.</p>
      <h2>Our promise</h2>
      <p>Free to use, no signup, and no tracking of the videos you look up. Your history stays in your own browser.</p>
    </Page>
  ),
});
