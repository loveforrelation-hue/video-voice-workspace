import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/SiteLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Service | TubeScript" }, { name: "description", content: "The terms for using the TubeScript YouTube transcript generator." }, { property: "og:title", content: "Terms of Service | TubeScript" }, { property: "og:description", content: "The terms for using the TubeScript YouTube transcript generator." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <Page title="Terms of Service">
      <p>By using TubeScript you agree to these terms.</p>
      <h2>Use of the service</h2>
      <p>TubeScript is provided free of charge for personal and commercial use. Do not use it to abuse, overload or scrape the service automatically.</p>
      <h2>Content ownership</h2>
      <p>Transcripts belong to the original video creators. You are responsible for respecting copyright when you reuse transcript text.</p>
      <h2>No warranty</h2>
      <p>The service is provided "as is". Caption availability and accuracy depend on YouTube and the video's creator.</p>
      <h2>Changes</h2>
      <p>We may update these terms from time to time. Continued use means you accept the updated terms.</p>
    </Page>
  ),
});
