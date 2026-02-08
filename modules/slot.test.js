// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { Command } from "./command.js";
import { normalize } from "./document.js";
import { allSlots } from "./slot.js";
import { MockDOMParser } from "./document.mock.js";

describe("slot", () => {
  const long = `
    <article id="A"><p>A</p>
      <ol>
        <li id="B"><p>B</p>
          <ol>
            <li id="C"><p>C</p>
              <ol>
                <li id="D"><p>D</p></li>
                <li id="E"><p>E</p></li>
                <li id="F"><p>F</p></li>
              </ol>
            </li>
            <li id="G"><p>G</p>
              <ol>
                <li id="H"><p>H</p></li>
                <li id="I"><p>I</p></li>
                <li id="J"><p>J</p></li>
              </ol>
            </li>
          </ol>
        </li>
      </ol>
    </article>
  `;
  const short = `
    <article id="A"><p>A</p>
      <ol>
        <li id="B"><p>B</p>
          <ol>
            <li id="C"><p>C</p>
              <ol>
                <li id="D"><p>D</p></li>
                <li id="E"><p>E</p></li>
              </ol>
            </li>
          </ol>
        </li>
      </ol>
    </article>
  `;
  const min = `
    <article id="A"><p>A</p>
      <ol>
        <li id="B"><p>B</p>
          <ol>
            <li id="C"><p>C</p>
              <ol>
                <li id="D"><p>D</p></li>
              </ol>
            </li>
          </ol>
        </li>
      </ol>
    </article>
  `;

  let document;

  const p = (text) => {
    const element = document.createElement("P");
    element.append(text);
    return element;
  };

  const li = (child) => {
    const element = document.createElement("LI");
    element.append(child);
    return element;
  };

  beforeEach(() => {
    document = new MockDOMParser().parseFromString(short, "text/html");
  });

  it("goes", () => {
    const slots = Array.from(allSlots(document));
    console.log(slots.map((s) => s.toString()));

    const command = Command.create(undefined, false, (command) => {
      // slots.forEach((s) => {
        const element = li(p("X"));

        slots[7].fill(command, element);
      // });
    });

    expect(normalize(document.body).outerHTML).toMatch(/xyz/);
  });
});
