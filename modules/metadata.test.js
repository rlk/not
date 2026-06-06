// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Metadata } from "./metadata.js";

setParser(new MockDOMParser());

describe("Metadata constructor", () => {
  it("sets hash and date", async () => {
    const md = await Metadata.of("<article><p>Title</p><p>Text</p></article>");
    expect(md.hash).toEqual(expect.stringMatching(/^9521.*dc09$/));
    expect(md.date).not.toBeUndefined();
  });
});

describe("Metadata blurb extractor", () => {
  it("chooses the root text", async () => {
    const md = await Metadata.of("<article><p>Title</p><p>Text</p></article>");
    expect(md.blurb).toEqual("Title");
  });

  it("falls back to empty", async () => {
    const md = await Metadata.of("<div>one</div><div>two</div>");
    expect(md.blurb).toEqual("⋯");
  });
});

describe("Metadata words extractor", () => {
  it("enumerates all editables", async () => {
    const md = await Metadata.of("<p>alpha</p><p>bravo</p><p>charlie</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("converts to lower case", async () => {
    const md = await Metadata.of("<p>Alpha BRAVO ChArLiE</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("sorts", async () => {
    const md = await Metadata.of("<p>bravo charlie alpha</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("eliminates duplicates", async () => {
    const md = await Metadata.of("<p>alpha bravo alpha charlie</p>");
    expect(md.words).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("handles digits", async () => {
    const md = await Metadata.of("<p>alpha1 bravo2 charlie3 456</p>");
    expect(md.words).toEqual(["456", "alpha1", "bravo2", "charlie3"]);
  });

  it("handles non-ASCII characters", async () => {
    const md = await Metadata.of("<p>¿Qué año es?</p>");
    expect(md.words).toEqual(["año", "es", "qué"]);
  });

  it("handles non-Latin characters", async () => {
    const md = await Metadata.of("<p>Τι χρονιά είναι;</p>");
    expect(md.words).toEqual(["είναι", "τι", "χρονιά"]);
  });
});

describe("Metadata score extractor", () => {
  it("scores equal count equally", async () => {
    const md = await Metadata.of("<p>alpha alpha bravo bravo</p>");
    expect(md.score.get("alpha")).toEqual(md.score.get("bravo"));
  });

  it("scores higher count higher", async () => {
    const md = await Metadata.of("<p>alpha alpha bravo</p>");
    expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
  });

  describe("scores higher near the root", () => {
    let md;

    beforeEach(async () => {
      md = await Metadata.of(`
        <article>
          <p class="heading">alpha</p>
          <ol>
            <li>
              <p class="heading">bravo</p>
              <ol>
                <li>
                  <p class="heading">charlie</p>
                </li>
              </ol>
            </li>
            <li>
              <p>zulu</p>
            </li>
          </ol>
        </article>`);
    });

    it("scores heading 1 higher than heading 2", () => {
      expect(md.score.get("alpha")).toBeGreaterThan(md.score.get("bravo"));
    });

    it("scores heading 2 higher than heading 3", () => {
      expect(md.score.get("bravo")).toBeGreaterThan(md.score.get("charlie"));
    });

    it("scores heading 3 higher than text", () => {
      expect(md.score.get("charlie")).toBeGreaterThan(md.score.get("zulu"));
    });
  });
});
