import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/SiteLayout";

const EMAIL = "contact@tubescript.app";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact Us | TubeScript" }, { name: "description", content: "Questions, feedback or partnership ideas? Get in touch with the TubeScript team." }, { property: "og:title", content: "Contact TubeScript" }, { property: "og:description", content: "Questions, feedback or partnership ideas? Get in touch with the TubeScript team." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Contact,
});

function Contact() {
  const [f, setF] = useState({ name: "", subject: "", message: "" });
  const input = "mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground outline-hidden focus:border-primary";
  return (
    <Page title="Contact Us" intro="Found a bug, have a feature idea or want to partner with us? We'd love to hear from you.">
      <p>Email us directly at <a className="font-semibold text-primary" href={`mailto:${EMAIL}`}>{EMAIL}</a>, or use the form below.</p>
      <form className="space-y-4 rounded-2xl border border-border bg-card p-6" onSubmit={(e) => { e.preventDefault(); location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(f.subject || "Hello from TubeScript")}&body=${encodeURIComponent(`${f.message}\n\n— ${f.name}`)}`; }}>
        <label className="block text-sm font-semibold text-foreground">Your name<input required className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="block text-sm font-semibold text-foreground">Subject<input className={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
        <label className="block text-sm font-semibold text-foreground">Message<textarea required rows={5} className={input} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
        <button className="rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90">Send message</button>
      </form>
    </Page>
  );
}
