import { createFileRoute } from "@tanstack/react-router";
import { Search, Download, Languages, Sparkles, Play, Zap } from "lucide-react";
import { UrlBox } from "@/components/UrlBox";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Free YouTube Transcript Generator – Copy, Translate & Download | TubeScript" },
      { name: "description", content: "Get any YouTube video transcript instantly. Search, translate to 100+ languages, summarize, and download as TXT, SRT, VTT, CSV or JSON. Free, fast, no signup." },
      { property: "og:title", content: "TubeScript – Free YouTube Transcript Generator" },
      { property: "og:description", content: "Instant YouTube transcripts with search, translation, summary, keywords and SRT/VTT downloads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebApplication", name: "TubeScript",
        applicationCategory: "UtilitiesApplication", operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }),
    }, {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      }),
    }],
  }),
  component: Index,
});

const FAQ = [
  ["How do I get the transcript of a YouTube video?", "Paste the video link into the box above and click 'Get Transcript'. The full transcript appears in seconds, with timestamps."],
  ["Is TubeScript free to use?", "Yes, it is 100% free. There is no signup, no account and no daily limit."],
  ["Does it detect the video's language automatically?", "Yes. TubeScript loads the transcript in the language spoken in the video. You can switch to any other caption language or translation from the dropdowns."],
  ["Can I translate a YouTube transcript?", "Yes. Use the 'Translate to' dropdown to translate the transcript into 100+ languages such as English, Hindi, Spanish, French and Arabic."],
  ["Which download formats are supported?", "You can download TXT, SRT and VTT subtitle files, CSV, JSON and Markdown with clickable timestamps."],
  ["Does it work with YouTube Shorts and live streams?", "Yes, as long as the video has captions, either auto-generated or uploaded by the creator."],
  ["Why does a video show no transcript?", "Some videos have captions turned off by the creator, are private, or are too new for YouTube to generate auto-captions. In those cases no transcript is available."],
  ["Can I jump to a specific part of the video?", "Yes. Click any line or timestamp and the video player jumps to that moment. The current line is highlighted as the video plays."],
  ["Can I use transcripts for blog posts or notes?", "Yes. Use Paragraph view and Copy all to get clean text, or the Smart Summary and Keywords tabs to pull out key points and tags."],
  ["Is my data stored anywhere?", "No. Your recent videos are saved only in your own browser, and you can clear them at any time."],
];


function Index() {
  return (
    <div className="bg-background text-foreground">
      <main className="mx-auto max-w-7xl px-4">
        <section className="flex min-h-[calc(100svh-70px)] flex-col justify-center py-6 text-center md:min-h-0 md:py-16">
          <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-card px-3 py-1 text-xs font-semibold text-foreground/90"><span className="h-2 w-2 rounded-full bg-primary shadow-glow" />AI-Powered • 100% Free • No Signup</p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tighter md:text-7xl">Extract <span className="text-gradient">YouTube Transcripts</span><br />in Seconds, Instantly</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">Get the transcript of any YouTube video, Short or live stream in seconds. Copy it, add timestamps or translate it into any language.</p>
          <div className="mt-6 md:mt-10"><UrlBox /></div>
        </section>

        <section className="grid gap-4 border-t border-border py-14 md:grid-cols-3">
          {[
            [Zap, "Instant & free", "Paste a link and get the transcript in seconds. No signup."],
            [Languages, "100+ languages", "Auto-detected original language, or translate into any language."],
            [Play, "Video sync", "Lines highlight as the video plays. Click any line to jump."],
            [Sparkles, "Smart summary", "Understand the key points without watching the whole video."],
            [Download, "6 export formats", "TXT, SRT, VTT, CSV, JSON, Markdown."],
            [Search, "Search & keywords", "Find anything instantly, plus top keywords and tags in one click."],
          ].map(([I, t, d]) => {
            const Icon = I as typeof Zap;
            return <div key={t as string} className="rounded-2xl border border-border bg-card p-5"><Icon className="h-5 w-5 text-primary" /><h3 className="mt-3 font-display font-bold">{t as string}</h3><p className="mt-1 text-sm text-muted-foreground">{d as string}</p></div>;
          })}
        </section>

        <section className="pb-16">
          <article className="mb-12 rounded-3xl border border-border bg-linear-to-br from-accent/70 via-card to-secondary p-6 font-sans md:p-10 [&_p]:mt-4 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-bold">
            <h2 className="font-display text-2xl font-bold md:text-4xl">Free YouTube Transcript Generator</h2>
            <p>TubeScript is a free YouTube transcript generator that converts any YouTube video into clean, readable and searchable text in seconds. Paste a link from a regular video, a YouTube Short or a live stream, and the tool instantly pulls the captions in the language spoken in the video. There is no sign-up, no software to install and no limit on how many transcripts you can create. Whether you are a student, a content creator, a marketer or a researcher, you get an accurate YouTube video to text conversion right in your browser.</p>
            <h3>Why use a YouTube transcript generator?</h3>
            <p>Watching a 40-minute video just to find one quote wastes time. A transcript lets you skim, search and copy exactly what you need. Bloggers turn videos into articles and show notes, teachers and students study lectures faster, journalists quote interviews word for word, and YouTubers reuse their own scripts to write SEO-friendly descriptions, chapters and tags. Transcripts also make video content accessible to people who are deaf or hard of hearing and to anyone who prefers reading over listening.</p>
            <h3>Features that go beyond a basic transcript</h3>
            <p>TubeScript does far more than show captions. The Full Story view joins the whole transcript into one flowing paragraph without timestamps or line breaks, ready to copy into a document. The Timestamps view keeps every line linked to the video, so a single click jumps playback to that moment while the current line is highlighted. The Translate button converts the transcript into more than 100 languages, including Hindi, Spanish, Arabic, French and German. You also get a Smart Summary of the key moments, a list of top keywords you can copy as tags, and detailed stats such as word count, speaking speed and reading time.</p>
            <p>When you are done, download the transcript as SRT or VTT subtitles, plain TXT, CSV, JSON or Markdown. Subtitle files work with video editors and players, while text formats are perfect for notes, ChatGPT prompts, research and blog drafts. Your recent videos are saved in your browser history, so you can reopen any transcript in one click.</p>
            <h3>How to get the transcript of a YouTube video</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>Open YouTube and copy the link of the video, Short or live stream.</li>
              <li>Paste the link into the box at the top of this page and click Get Transcript.</li>
              <li>Read the Full Story, switch to Timestamps, or use Translate to change the language.</li>
              <li>Copy the text or download it in the format you need.</li>
            </ol>
            <h3>Automatic language detection</h3>
            <p>Many YouTube transcript tools default to English even when the video is in another language. TubeScript detects the spoken language automatically and loads the matching captions first. If the creator uploaded several caption tracks, you can switch between them from the language menu at any time, or translate the text into the language you prefer.</p>
            <h3>Fast, private and free</h3>
            <p>TubeScript is built for speed. Transcripts load in about a second for most videos, and analysis such as summaries, keywords and exports runs directly in your browser. We do not ask for your email, and we do not store the videos you look up on our servers. The tool works on desktop, tablet and mobile, in light or dark mode.</p>
            <p>Note that a transcript can only be generated when a video has captions, either uploaded by the creator or auto-generated by YouTube. Private, age-restricted or members-only videos cannot be transcribed. For everything else, TubeScript is the quickest way to get a YouTube transcript online for free.</p>
          </article>
          <div id="faq" className="scroll-mt-24">
          <h2 className="mb-6 text-center font-display text-3xl font-bold">Frequently asked questions</h2>
          {FAQ.map(([qq, a]) => (
            <details key={qq} className="group mb-4 rounded-2xl border border-border bg-card px-6 py-5 backdrop-blur-xl transition open:border-primary/40 open:bg-accent/40"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-foreground [&::-webkit-details-marker]:hidden"><h3 className="min-w-0">{qq}</h3><span aria-hidden className="shrink-0 text-xl font-bold leading-none text-primary transition group-open:rotate-45">+</span></summary><p className="mt-3 leading-relaxed text-muted-foreground">{a}</p></details>
          ))}
          </div>
        </section>
      </main>
    </div>
  );
}
