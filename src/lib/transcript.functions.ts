import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchTranscript } from "./transcript.server";

export const getTranscript = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ videoId: z.string().regex(/^[\w-]{11}$/), lang: z.string().max(20).optional(), tlang: z.string().max(20).optional() }).parse(d))
  .handler(async ({ data }) => fetchTranscript(data.videoId, data.lang, data.tlang));
