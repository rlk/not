// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Metadata } from "../modules/metadata.js";

const words = [
  "Alpha",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Foxtrot",
  "Golf",
  "Hotel",
  "India",
  "Juliett",
  "Kilo",
  "Lima",
  "Mike",
  "November",
  "Oscar",
  "Papa",
  "Quebec",
  "Romeo",
  "Sierra",
  "Tango",
  "Uniform",
  "Victor",
  "Whiskey",
  "X-ray",
  "Yankee",
  "Zulu",
];

// Returns a number in [a, b).
function random(a, b) {
  return a + Math.floor(Math.random() * (b - a));
}

// Randomly shuffles the given array.
function shuffle(a) {
  for (let i = 0; i < a.length - 1; i++) {
    const j = random(i, a.length);
    [a[i], a[j]] = [a[j], a[i]];
  }
}

// Generates a random HTML article element.
function generateArticle(document, itemCount, wordCounts) {
  const article = document.createElement("article");
  const heading = document.createElement("p");
  const ol = document.createElement("ol");

  const title = wordCounts
    .map((n, i) => n > 0 ? `${words[i]} ${n}` : ``)
    .filter((s) => s.length > 0)
    .join(" ");

  article.append(heading);
  article.append(ol);

  heading.append(title);
  heading.classList.add("heading");

  for (let i = 0; i < itemCount; i++) {
    const li = document.createElement("li");
    const p = document.createElement("p");

    const text = wordCounts.map((n, i) => Array(n).fill(words[i])).flat();
    shuffle(text);

    ol.append(li);
    li.append(p);

    p.append(text.join(" ").trim());
  }

  return article;
}

export async function generateArticles(
  document,
  storage,
  articleCount,
  itemCount,
) {
  for (let i = 0; i < articleCount; i++) {
    const wordCounts = Array(26)
      .fill(random(1, 10), 0, 1)
      .fill(random(1, 10), 1, 2)
      .fill(random(1, 10), 2, 3)
      .fill(0, 3);

    shuffle(wordCounts);

    const data = generateArticle(document, itemCount, wordCounts).outerHTML;
    const meta = await Metadata.of(data, new Date(1000 * i));

    await storage.put(meta, data);
  }
}
