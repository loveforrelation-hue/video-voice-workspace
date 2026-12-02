import { queryOptions } from "@tanstack/react-query";
import { getTranscript } from "./transcript.functions";

export const transcriptQuery = (videoId: string, tlang?: string) =>
  queryOptions({
    queryKey: ["transcript", videoId, tlang ?? ""],
    queryFn: () => getTranscript({ data: { videoId, ...(tlang ? { tlang } : {}) } }),
    staleTime: 30 * 60_000,
  });
