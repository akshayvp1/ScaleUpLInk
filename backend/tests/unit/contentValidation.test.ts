import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { parseCreatePostInput } from "../../src/services/post/postService";
import { parseCreateStoryInput } from "../../src/services/story/storyService";

describe("parseCreatePostInput", () => {
  it("accepts a text-only post and normalizes hashtags", () => {
    const input = parseCreatePostInput({ caption: "  Hello  ", hashtags: ["#Startup", "startup", "bad tag!", 4] });
    expect(input).toEqual({ content: "Hello", mediaUrl: undefined, mediaType: "image", hashtags: ["startup"] });
  });

  it("accepts a media-only video post", () => {
    const input = parseCreatePostInput({ mediaUrl: "https://cdn.example.com/v.mp4", mediaType: "video" });
    expect(input.mediaType).toBe("video");
    expect(input.content).toBe("");
  });

  it("rejects an empty post", () => {
    expect(() => parseCreatePostInput({ caption: "   " })).toThrow("Add some text or media");
  });

  it("rejects non-https media", () => {
    expect(() => parseCreatePostInput({ caption: "x", mediaUrl: "javascript:alert(1)" })).toThrow("https");
  });
});

describe("parseCreateStoryInput", () => {
  it("uses a 5 second duration for images", () => {
    expect(parseCreateStoryInput({ media: "https://cdn.example.com/a.jpg" }).duration).toBe(5);
  });

  it("caps video stories at 60 seconds", () => {
    const story = parseCreateStoryInput({ media: "https://cdn.example.com/a.mp4", mediaType: "video", duration: 95.2 });
    expect(story).toMatchObject({ mediaType: "video", duration: 60 });
  });

  it("requires an https media url", () => {
    expect(() => parseCreateStoryInput({ media: "" })).toThrow("https");
  });
});
