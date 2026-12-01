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
  const link = "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground";
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/75 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow"><FileText className="h-4 w-4" /></span><span>Tube<span className="text-gradient">Script</span></span></Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => <Link key={n.to} to={n.to} search={n.search as never} className={link} activeProps={{ className: "text-primary" }} activeOptions={{ exact: n.to === "/" }}>{n.label}</Link>)}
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
  return (
    <footer className="border-t border-border bg-background/60 py-10 text-sm text-muted-foreground">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-4">
        <div className="md:col-span-2"><p className="font-display text-lg font-bold text-foreground">TubeScript</p><p className="mt-2 max-w-sm">Free YouTube transcript generator with auto language detection, translation, summaries and subtitle downloads.</p></div>
        <div className="flex flex-col gap-2"><p className="font-semibold text-foreground">Product</p><Link to="/">Transcript Tool</Link><Link to="/blog" search={{ category: undefined }}>Blog</Link></div>
        <div className="flex flex-col gap-2"><p className="font-semibold text-foreground">Company</p><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Service</Link><Link to="/disclaimer">Disclaimer</Link></div>
      </div>
      <p className="mt-8 text-center">© {new Date().getFullYear()} TubeScript. Not affiliated with YouTube or Google.</p>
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
