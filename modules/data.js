// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./note.js";

export class Data {
  constructor(document, storage, selection) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.searchElement = undefined;
    this.spinnerElement = undefined;
    this.resultsElement = undefined;
    this.createElement = undefined;
    this.backKeyStack = [];
    this.foreKeyStack = [];

    this.#setup();
    this.luckyAsync("Untitled"); // TODO: Recall the user's last-viewed note.
  }

  // Is this keydown event for the search box? Otherwise it's for the outliner.
  #searchKey(event) {
    if (event.key.match(/F\d+/)) {
      return false;
    }
    if (event.metaKey && event.key === "s") {
      return false;
    }
    return true;
  }

  // Configures data search and select event handling on the current DOM.
  #setup() {
    this.searchElement = this.document.querySelector("#search");
    this.spinnerElement = this.document.querySelector("#spinner");
    this.resultsElement = this.document.querySelector("#results");
    this.createElement = this.document.querySelector("#create");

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
      if (this.#searchKey(event)) {
        event.stopPropagation();
      }
      if (event.key === "Enter") {
        if (event.metaKey) {
          this.createAsync();
        } else {
          this.blur();
        }
      }
    });

    // Perform a search each time the Search bar changes.
    search.addEventListener("input", (event) => {
      create.firstElementChild.textContent = event.target.value.trim();
      this.#showCreate();
      this.searchAsync();
    });

    create.firstElementChild.addEventListener("click", (_) => {
      this.createAsync();
    });
  }

  #showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  #hideCreate() {
    this.createElement.hidden = true;
  }

  #startSpinner() {
    this.spinnerElement.classList.add("spinning");
  }

  #stopSpinner() {
    this.spinnerElement.classList.remove("spinning");
  }

  // Updates the document with the contents of the note and activates it.
  #load(note) {
    this.backKeyStack.push(note.key);
    Note.load(this.document, note);
    this.selection.reset();
    this.blur();
    return note;
  }

  // Activates the Search bar.
  focus() {
    this.searchElement.focus();
    this.#showCreate();
    this.selection.blur();
  }

  // Deactivates the Search bar.
  blur() {
    this.searchElement.blur();
    this.#hideCreate();
    this.selection.focus();
  }

  // Creates a search result list item that can load its keyed data.
  #createResult(key) {
    const item = this.document.createElement("li");

    item.append(key);
    item.addEventListener("click", (_) => {
      this.storage.getAsync(key).then((note) => this.#load(note));
    });
    return item;
  }

  // Creates a list of search results.
  #showResults(results) {
    const newChildren = results.slice(0, 9).map((result) =>
      this.#createResult(result)
    );
    this.resultsElement.replaceChildren(...newChildren);
  }

  // Promises to search the database for every word in `text`. Combines the
  // results and returns them sorted by descending score.
  searchAndRankAsync(text) {
    const words = text.split(/\s+/);
    this.#startSpinner();

    return Promise.all(
      words.map((word) => this.storage.searchAsync(word.toLowerCase())),
    ).then((values) => {
      const scores = new Map();
      values.forEach((results) => {
        results.forEach((result) => {
          scores.set(result.key, result.score + scores.get(result.key) ?? 0);
        });
      });
      const ranking = [...scores].sort((x, y) => y[1] - x[1]).map((x) => x[0]);

      this.#stopSpinner();
      return ranking;
    });
  }

  // Searches the database the search bar text and displays the ranked results.
  searchAsync() {
    const text = this.searchElement.value.trim();
    if (text.length > 0) {
      return this.searchAndRankAsync(text)
        .then((results) => this.#showResults(results));
    }
    return Promise.resolve();
  }

  // Promises to search the database for every word in `text` and load the
  // highest ranking result. If no match, loads a new Note using `text`.
  luckyAsync(text) {
    return this.searchAndRankAsync(text)
      .then((results) =>
        (results.length > 0)
          ? this.storage.getAsync(results[0])
          : Note.newEmpty(text)
      )
      .then((note) => this.#load(note));
  }

  // Triggers the loading of one of the items in the results list.
  select(index) {
    if (this.resultsElement.children[index]) {
      this.resultsElement.children[index].dispatchEvent(new Event("click"));
    }
  }

  // Promises to create a new Note with heading taken from the Search bar.
  createAsync() {
    if (this.createElement.firstElementChild.textContent.length > 0) {
      const note = Note.newEmpty(
        this.createElement.firstElementChild.textContent,
      );
      return this.storage.putAsync(note).then((_) => this.#load(note));
    } else {
      return Promise.resolve();
    }
  }

  // Promises to pop the back stack, load, and return the note given there.
  goBackAsync() {
    if (this.backKeyStack.length > 0) {
      return this.storage.getAsync(this.backKeyStack.pop())
        .then((note) => this.#load(note));
    }
    return this.lucky("Untitled");
  }

  // Promises to store the current Note.
  storeAsync() {
    if (this.document.querySelector("main").children.length > 0) {
      return this.storage.putAsync(Note.of(this.document.body.outerHTML));
    }
    return Promise.resolve();
  }

  // Promises to rename the Note in respons to a change to the root item text.
  // Returns the resulting name, which might not have changed.
  renameAsync(newName) {
    const oldName = this.backKeyStack.at(-1);

    return this.storage.getAsync(newName)
      .then((note) => {
        if (note) {
          return this.confirmRenameAsync(newName);
        } else {
          return newName;
        }
      })
      .then((ok) => {
        if (ok) {
          if (this.backKeyStack.length > 0) {
            return this.storage.deleteAsync(this.backKeyStack.pop())
              .then(() => this.storeAsync())
              .then((key) => key && this.backKeyStack.push(key))
              .then(() => this.searchAsync())
              .then(() => newName);
          }
        }
        return oldName;
      });
  }

  // Promises to delete the Note in respons to a deletion of the root item.
  deleteAsync() {
    return this.confirmDeleteAsync()
      .then((ok) => {
        if (ok) {
          this.document.querySelector("main").replaceChildren();

          if (this.backKeyStack.length > 0) {
            const key = this.backKeyStack.pop();
            return this.storage.deleteAsync(key)
              .then(() => this.purgeHistory(key))
              .then(() => this.goBackAsync())
              .then(() => this.searchAsync());
          }
        }
        return Promise.resolve();
      });
  }

  // Confirms a renaming.
  confirmRenameAsync(name) {
    return new Promise((resolve) => {
      resolve(confirm([
        `"${name}" already exists and will be overwritten ‼️`,
        `This cannot be undone.`,
        `Proceed?`,
      ].join("\n")));
    });
  }

  // Confirms a deletion.
  confirmDeleteAsync() {
    return new Promise((resolve) => {
      resolve(confirm([
        `Deleting the title will delete this Note ‼️`,
        `This cannot be undone.`,
        `Proceed?`,
      ].join("\n")));
    });
  }

  // Removes all instances of `key` from the history and eleminates repeats.
  purgeHistory(key) {
    let a = this.backKeyStack;
    a = a.filter((x) => x !== key);
    a = a.filter((x, i) => i === 0 || x !== a[i - 1]);
    this.backKeyStack = a;
  }
}
