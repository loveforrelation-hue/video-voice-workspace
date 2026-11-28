export type Category = { slug: string; name: string; description: string };
export type Post = { slug: string; title: string; excerpt: string; category: string; date: string; readMin: number; body: string[] };

export const CATEGORIES: Category[] = [
  { slug: "transcript-guides", name: "YouTube Transcript Guides", description: "Step-by-step guides to getting, reading and using YouTube transcripts." },
  { slug: "captions-subtitles", name: "Captions & Subtitles", description: "SRT, VTT, auto-captions and subtitle workflows." },
  { slug: "content-repurposing", name: "Content Repurposing", description: "Turn videos into blogs, threads, newsletters and notes." },
  { slug: "youtube-seo", name: "YouTube SEO", description: "Rank videos higher with transcripts, keywords and descriptions." },
  { slug: "study-research", name: "Study & Research", description: "Learn faster from lectures, tutorials and interviews." },
  { slug: "translation-languages", name: "Translation & Languages", description: "Translate transcripts and reach a global audience." },
  { slug: "creator-tips", name: "YouTube Creator Tips", description: "Growth, accessibility and productivity tips for creators." },
];

// Add new posts at the top of this list. Each post needs a category slug from CATEGORIES.
export const POSTS: Post[] = [
  {
    slug: "how-to-get-youtube-transcript", category: "transcript-guides", date: "2026-11-20", readMin: 4,
    title: "How to Get the Transcript of Any YouTube Video",
    excerpt: "Three quick ways to get a YouTube transcript, and the fastest one that works on any device.",
    body: [
      "A transcript is the full text of what is said in a video. YouTube creates one automatically for most videos, and creators can upload their own.",
      "The fastest way is to paste the video link into TubeScript. The transcript loads in seconds in the language spoken in the video, with clickable timestamps.",
      "You can also open the video on YouTube, click the three dots under the player and choose Show transcript. This works on desktop, but copying the text cleanly is harder.",
      "Once you have the transcript, you can search it, translate it or download it as TXT, SRT or VTT.",
    ],
  },
  {
    slug: "srt-vs-vtt-subtitles", category: "captions-subtitles", date: "2026-11-18", readMin: 3,
    title: "SRT vs VTT: Which Subtitle Format Should You Use?",
    excerpt: "The difference between the two most common subtitle formats, and when to pick each.",
    body: [
      "SRT is the most widely supported subtitle format. It is plain text with numbered blocks and timestamps, and works in almost every video editor and player.",
      "VTT (WebVTT) is the web standard. It supports styling and positioning, and is what HTML5 video players expect.",
      "Use SRT for editing software and uploads to most platforms. Use VTT for websites. TubeScript lets you download both from any YouTube video.",
    ],
  },
  {
    slug: "turn-youtube-video-into-blog-post", category: "content-repurposing", date: "2026-11-15", readMin: 5,
    title: "Turn a YouTube Video Into a Blog Post in 10 Minutes",
    excerpt: "A simple workflow to repurpose any video into a readable, search-friendly article.",
    body: [
      "Start by getting the transcript and switching to Paragraph view, which groups lines into readable blocks.",
      "Use the Smart Summary tab to find the key moments. These become your article's headings.",
      "Copy the top keywords as tags and work them into your title and first paragraph.",
      "Finally, edit the spoken text into written sentences, and embed the original video for readers who prefer to watch.",
    ],
  },
  {
    slug: "transcripts-for-youtube-seo", category: "youtube-seo", date: "2026-11-12", readMin: 4,
    title: "How Transcripts Help Your Videos Rank Higher",
    excerpt: "Why searchable text matters for YouTube and Google, and how to use it.",
    body: [
      "Search engines cannot watch videos, but they can read text. A transcript gives them every word you say.",
      "Use your transcript's top keywords in your title, description and tags so they match what you actually talk about.",
      "Adding chapters with timestamps from the transcript can also earn rich results in Google search.",
    ],
  },
  {
    slug: "study-faster-with-lecture-transcripts", category: "study-research", date: "2026-11-10", readMin: 4,
    title: "Study Faster With YouTube Lecture Transcripts",
    excerpt: "Search, skim and take notes from long lectures without rewatching them.",
    body: [
      "Long lectures are hard to review. With a transcript, you can search for any term and jump straight to that moment in the video.",
      "Use the Summary tab to get the main points, then download the Markdown file for notes with clickable timestamps.",
    ],
  },
  {
    slug: "translate-youtube-transcript", category: "translation-languages", date: "2026-11-08", readMin: 3,
    title: "How to Translate a YouTube Transcript Into Any Language",
    excerpt: "Read or subtitle a video in your own language in a few clicks.",
    body: [
      "TubeScript detects the language spoken in the video automatically. To read it in another language, pick one from the Translate to menu.",
      "You can then download the translated transcript as SRT or VTT to use as subtitles.",
    ],
  },
  {
    slug: "captions-grow-your-channel", category: "creator-tips", date: "2026-11-05", readMin: 3,
    title: "Why Accurate Captions Help Your Channel Grow",
    excerpt: "Accessibility, watch time and global reach: what captions do for creators.",
    body: [
      "Many viewers watch with the sound off, and captions keep them watching longer.",
      "Captions also make your videos accessible to deaf and hard-of-hearing viewers, and make translation possible for global audiences.",
    ],
  },
];

export const categoryName = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
