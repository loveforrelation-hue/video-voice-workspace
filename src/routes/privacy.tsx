import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/SiteLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy | TubeScript" }, { name: "description", content: "How TubeScript handles your data. No accounts, no stored transcripts." }, { property: "og:title", content: "Privacy Policy | TubeScript" }, { property: "og:description", content: "How TubeScript handles your data. No accounts, no stored transcripts." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <Page title="Privacy Policy" intro="Short version: we don't collect personal data, and your history stays on your device.">
      <h2>Information we collect</h2>
      <p>TubeScript does not require an account. When you request a transcript, the video ID is sent to our server only to fetch public captions from YouTube. We do not store transcripts.</p>
      <h2>Local storage</h2>
      <p>Your recent videos and dark mode setting are saved in your browser's local storage. You can clear them at any time.</p>
      <h2>Third parties</h2>
      <p>Videos are played with the embedded YouTube player, which is subject to Google's privacy policy.</p>
      <h2>Contact</h2>
      <p>Questions about privacy? Reach us through the Contact page.</p>
    </Page>
  ),
});
