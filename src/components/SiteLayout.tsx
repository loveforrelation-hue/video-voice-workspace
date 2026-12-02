import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { FileText, Moon, Sun, Menu, X } from "lucide-react";

const NAV = [
  { to: "/", label: "Transcript Tool", search: undefined },
  { to: "/blog", label: "Blog", search: { category: undefined } },
  { to: "/about", label: "About", search: undefined },
  { to: "/contact", label: "Contact", search: undefined },
] as const;

export function SiteHeader() {
  const [dark, setDark] = useState(true);
  const [open, setOpen] = useState(false);
  useEffect(() => { setDark(localStorage.getItem("ts-dark") !== "0"); }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const link = "rounded-full border border-transparent px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:border-primary/30 hover:bg-accent hover:text-foreground";
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/75 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow"><FileText className="h-4 w-4" /></span><span>Tube<span className="text-gradient">Script</span></span></Link>
        <nav className="hidden items-center gap-1 rounded-full border border-border bg-card p-1 md:flex">
          {NAV.map((n) => <Link key={n.to} to={n.to} search={n.search as never} className={link} activeProps={{ className: "bg-gradient-primary !text-primary-foreground shadow-glow" }} activeOptions={{ exact: n.to === "/" }}>{n.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <button aria-label="Toggle dark mode" className="grid h-10 w-10 place-items-center rounded-full border border-primary/30 bg-card transition hover:rotate-12 hover:shadow-glow" onClick={() => { localStorage.setItem("ts-dark", dark ? "0" : "1"); setDark(!dark); }}>{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <Link to="/" className="hidden rounded-xl bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow transition hover:-translate-y-0.5 sm:inline-flex">Try Free</Link>
          <button aria-label="Menu" className="rounded-lg border border-border p-2 md:hidden" onClick={() => setOpen(!open)}>{open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}</button>
        </div>
      </div>
      {open && <nav className="flex flex-col border-t border-border px-4 py-2 md:hidden">{NAV.map((n) => <Link key={n.to} to={n.to} search={n.search as never} className={link} onClick={() => setOpen(false)}>{n.label}</Link>)}</nav>}
    </header>
  );
}

export function SiteFooter() {
  const head = "mb-5 text-sm font-bold uppercase tracking-widest text-foreground";
  const a = "text-muted-foreground transition hover:text-foreground";
  return (
    <footer className="mt-16 border-t border-border bg-background/60">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-foreground"><span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow"><FileText className="h-5 w-5" /></span><span>Tube<span className="text-gradient">Script</span></span></Link>
            <p className="mt-4 max-w-sm leading-relaxed text-muted-foreground">Free YouTube transcript generator with auto language detection, translation, summaries and subtitle downloads.</p>
          </div>
          <nav aria-label="Tools" className="flex flex-col gap-3"><p className={head}>Tools</p><Link to="/" className={a}>Transcript Generator</Link><Link to="/" className={a}>Subtitle Downloader</Link><Link to="/" className={a}>Caption Extractor</Link></nav>
          <nav aria-label="Resources" className="flex flex-col gap-3"><p className={head}>Resources</p><Link to="/blog" search={{ category: undefined }} className={a}>Blog</Link><Link to="/" hash="faq" className={a}>FAQ</Link><Link to="/about" className={a}>About Us</Link></nav>
          <nav aria-label="Legal" className="flex flex-col gap-3"><p className={head}>Legal</p><Link to="/privacy" className={a}>Privacy Policy</Link><Link to="/terms" className={a}>Terms of Service</Link><Link to="/disclaimer" className={a}>Disclaimer</Link><Link to="/contact" className={a}>Contact Us</Link></nav>
        </div>
        <div className="mt-12 border-t border-border pt-8 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} TubeScript. All rights reserved. Not affiliated with YouTube or Google.</div>
      </div>
    </footer>
  );
}

export function Page({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
      {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
      <div className="mt-8 space-y-4 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-foreground">{children}</div>
    </main>
  );
}
