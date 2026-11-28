import { describe, it, expect } from "vitest";
import { extractVideoId, fmtTime, toSRT, toStory } from "@/lib/transcript-utils";
import { parseXml } from "@/lib/transcript.server";

describe("transcript utils", () => {
  it("extracts ids from all url types", () => {
    for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1", "https://youtu.be/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"]) expect(extractVideoId(u)).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("hello")).toBeNull();
  });
  it("formats time", () => { expect(fmtTime(3725)).toBe("1:02:05"); expect(fmtTime(65)).toBe("1:05"); });
  it("parses srv3 xml", () => {
    expect(parseXml('<p t="1500" d="2000">We&#39;re <s>here</s></p>')).toEqual([{ start: 1.5, dur: 2, text: "We're here" }]);
  });
  it("srt", () => { expect(toSRT([{ start: 1, dur: 2, text: "hi" }])).toContain("00:00:01,000 --> 00:00:03,000"); });
  it("story joins all lines without timestamps or breaks", () => { expect(toStory([{ start: 0, dur: 1, text: "Hello there" }, { start: 5, dur: 1, text: "my friend ." }])).toBe("Hello there my friend."); });
});
