import { describe, expect, it } from "vitest";
import { dedupeKey, htmlToText, normalizeCompany } from "./text";

describe("htmlToText", () => {
  it("strips tags and keeps line breaks for blocks and list items", () => {
    expect(
      htmlToText(
        "<p>Hello <b>world</b></p><ul><li>React</li><li>Next.js</li></ul>",
      ),
    ).toBe("Hello world\n• React\n• Next.js");
  });

  it("handles entity-escaped HTML, as Greenhouse sends it", () => {
    expect(htmlToText("&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;")).toBe(
      "Build & ship",
    );
  });

  it("decodes numeric entities and drops scripts", () => {
    expect(htmlToText("<script>x()</script>It&#39;s &#x2013; fine")).toBe(
      "It's – fine",
    );
  });

  it("returns an empty string for empty input", () => {
    expect(htmlToText(null)).toBe("");
  });
});

describe("dedupeKey", () => {
  it("ignores company suffixes, case and punctuation", () => {
    expect(dedupeKey("Acme, Inc.", "Senior Frontend Engineer")).toBe(
      dedupeKey("acme", "senior frontend engineer"),
    );
    expect(normalizeCompany("Grab Pte. Ltd.")).toBe("grab");
  });

  it("ignores parenthesised notes in titles", () => {
    expect(dedupeKey("Acme", "Frontend Engineer (Remote)")).toBe(
      dedupeKey("Acme", "Frontend Engineer"),
    );
  });

  it("keeps different titles apart", () => {
    expect(dedupeKey("Acme", "Frontend Engineer")).not.toBe(
      dedupeKey("Acme", "Backend Engineer"),
    );
  });
});
