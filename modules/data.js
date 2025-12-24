// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./note.js";

export class Data {
  constructor(document, storage, selection) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.search = undefined;
    this.results = undefined;

    this.setup();
  }

  // Is this keydown event for the search box? Otherwise it's for the outliner.
  searchKey(event) {
    if (event.key.match(/F\d+/)) {
      return false;
    }
    if (event.metaKey && event.key === "s") {
      return false;
    }
    return true;
  }

  // Configures data search and select event handling on the current DOM.
  setup() {
    this.search = this.document.querySelector("#search");
    this.results = this.document.querySelector("#results");
    this.new = this.document.querySelector("#new");

    const stopEventTypes = [
      "compositionstart",
      "compositionend",
      "beforeinput",
      "focusout",
      "focusin",
      "cut",
      "copy",
      "paste",
    ];

    // Search has default behavior. Stop events from bubbling to the outliner.
    stopEventTypes.forEach((type) => {
      search.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    });

    // But do allow Function key press events to bubble to the outliner.
    search.addEventListener("keydown", (event) => {
      if (this.searchKey(event)) {
        event.stopPropagation();
      }
      if (event.key === "Enter") {
        this.blur();
      }
    });

    // Perform a search each time the search input changes.
    search.addEventListener("input", (event) => {
      this.doSearch(event.target.value.split(/\s+/));
    });

  }

  // Activate the search bar.
  focus() {
    if (search) {
      search.focus();
    }
  }

  // Deactivate the search bar.
  blur() {
    if (search) {
      search.blur();
    }
  }

  // Creates a search result list item that can load its keyed data.
  createResult([key, _]) {
    const item = this.document.createElement("li");
    const text = this.document.createTextNode(key);

    item.appendChild(text);
    item.addEventListener("click", (_) => {
      this.storage.get(key, (note) => {
        Note.load(this.document, note);
        this.selection.reset();
        this.blur();
      });
    });
    return item;
  }

  // Creates a list of search results, sorted by decreasing score.
  showResults(results) {
    results.sort((a, b) => b[1] - a[1]);

    this.results.replaceChildren();
    results.slice(0, 10).forEach((result) => {
      this.results.appendChild(this.createResult(result));
    });
  }

  // Searches the database for each given word and merges the scored results.
  doSearch(words) {
    const merged = new Map();
    words.forEach((word) => {
      this.storage.search(word.toLowerCase(), (results) => {
        results.forEach((result) => {
          if (merged.has(result.key)) {
            merged.set(result.key, result.score + merged.get(result.key));
          } else {
            merged.set(result.key, result.score);
          }
        });
        this.showResults([...merged]);
      });
    });
  }

  // Triggers the loading of one of the items in the results list.
  doSelect(index) {
    if (this.results.children[index]) {
      this.results.children[index].dispatchEvent(new Event("click"));
    }
  }
}
