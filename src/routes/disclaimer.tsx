import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/SiteLayout";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({ meta: [{ title: "Disclaimer | TubeScript" }, { name: "description", content: "TubeScript is an independent tool and is not affiliated with YouTube or Google." }] }),
  component: () => (
    <Page title="Disclaimer">
      <p>TubeScript is an independent tool and is not affiliated with, endorsed by or sponsored by YouTube or Google LLC. YouTube is a trademark of Google LLC.</p>
      <p>Transcripts are generated from captions that YouTube makes publicly available. Auto-generated captions may contain errors, so always verify important quotes against the original video.</p>
    </Page>
  ),
});
