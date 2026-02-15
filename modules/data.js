// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./note.js";
import { editableSelector, rootSelector } from "./document.js";

const LAST_USED_KEY_ITEM = "notStorageLastKey";

export class Data {
  static confirm;

  constructor(document, storage, selection, editor, confirm) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.editor = editor;
    this.confirm = confirm;

    this.headformElement = undefined;
    this.footformElement = undefined;
    this.searchElement = undefined;
    this.spinnerElement = undefined;
    this.resultsElement = undefined;
    this.createElement = undefined;

    this.backKeys = [];
    this.foreKeys = [];

    this.#setup();

    this.loadAsync(+localStorage.getItem(LAST_USED_KEY_ITEM) || 0)
      .catch(() => this.luckyAsync("Untitled"))
      .catch(() => this.createAsync("Untitled"));
  }

  #setup() {
    this.headformElement = this.document.querySelector("#header-form");
    this.footformElement = this.document.querySelector("#footer-form");
    this.searchElement = this.document.querySelector("#search");
    this.spinnerElement = this.document.querySelector("#spinner");
    this.resultsElement = this.document.querySelector("#results");
    this.createElement = this.document.querySelector("#create");
    this.attributeElement = this.document.querySelector("#attribute");

    this.headformElement.addEventListener("submit", this);
    this.footformElement.addEventListener("submit", this);

    this.searchElement.addEventListener("compositionstart", this);
    this.searchElement.addEventListener("compositionend", this);
    this.searchElement.addEventListener("beforeinput", this);
    this.searchElement.addEventListener("focusout", this);
    this.searchElement.addEventListener("focusin", this);
    this.searchElement.addEventListener("cut", this);
    this.searchElement.addEventListener("copy", this);
    this.searchElement.addEventListener("paste", this);
    this.searchElement.addEventListener("input", this);
    this.searchElement.addEventListener("keydown", this);

    this.createElement.addEventListener("click", this);

    this.attributeElement.addEventListener("compositionstart", this);
    this.attributeElement.addEventListener("compositionend", this);
    this.attributeElement.addEventListener("beforeinput", this);
    this.attributeElement.addEventListener("focusout", this);
    this.attributeElement.addEventListener("focusin", this);
    this.attributeElement.addEventListener("cut", this);
    this.attributeElement.addEventListener("copy", this);
    this.attributeElement.addEventListener("paste", this);
    this.attributeElement.addEventListener("input", this);
    this.attributeElement.addEventListener("keydown", this);

    // These are unfortunately missing from deno-dom.
    this.searchElement.focus ??= () => {};
    this.searchElement.blur ??= () => {};
  }

  handleEvent(event) {
    if (event.target === this.attributeElement) {
      if (event.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        this.footformElement.requestSubmit();
      }
      event.stopPropagation();
      return;
    }
    switch (event.type) {
      case "compositionstart":
        return this.stop(event);
      case "compositionend":
        return this.stop(event);
      case "beforeinput":
        return this.stop(event);
      case "focusout":
        return this.stop(event);
      case "focusin":
        return this.stop(event);
      case "cut":
        return this.stop(event);
      case "copy":
        return this.stop(event);
      case "paste":
        return this.stop(event);
      case "input":
        return this.input(event);
      case "submit":
        if (event.target === this.headformElement) {
          return this.submitSearch(event);
        }
        if (event.target === this.footformElement) {
          return this.submitAttribute(event);
        }
        break;
      case "keydown":
        return this.keydown(event);
      case "click":
        return this.click(event);
    }
  }

  stop(event) {
    event.stopPropagation();
  }

  input(event) {
    this.createElement.firstElementChild.textContent = event.target.value
      .trim();
    this.showCreate();
  }

  submitSearch(event) {
    event.preventDefault();

    if (this.searchElement.value === "") {
      this.#showResults([]);
      this.hideCreate();
    } else {
      this.searchAsync();
    }
  }

  submitAttribute(event) {
    event.preventDefault();
    console.log(this.attributeElement.value);
  }

  keydown(event) {
    if (event.key.match(/F\d+/) === null) {
      event.stopPropagation();
    }

    if (event.key === "Enter") {
      if (event.metaKey) {
        if (this.createElement.firstElementChild.textContent.length > 0) {
          this.createAsync(this.createElement.firstElementChild.textContent);
        }
      }
    }

    if (event.key === "s" && event.metaKey) {
      event.preventDefault();
      this.blur();
    }
  }

  click(_) {
    if (this.createElement.firstElementChild.textContent.length > 0) {
      this.createAsync(this.createElement.firstElementChild.textContent);
    }
  }

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  #startSpinner() {
    this.spinnerElement.classList.add("spinning");
  }

  #stopSpinner() {
    this.spinnerElement.classList.remove("spinning");
  }

  // Activates the search bar.
  focus() {
    this.searchElement.focus();
    this.showCreate();
    this.selection.blur();
  }

  // Deactivates the search bar.
  blur() {
    this.searchElement.blur();
    this.hideCreate();
    this.selection.focus();
  }

  // Creates a search result list item that can load its keyed data.
  #createResult(key) {
    const item = this.document.createElement("li");

    item.append("…");
    item.addEventListener("click", (_) => {
      this.loadAsync(key);
    });
    this.storage.getAsync(key).then((note) => {
      item.textContent = note.blurb;
    });
    return item;
  }

  // Creates a list of search results.
  #showResults(results) {
    while (this.resultsElement.hasChildNodes()) {
      this.resultsElement.removeChild(this.resultsElement.lastChild);
    }
    results.slice(0, 9).forEach((result) => {
      this.resultsElement.append(this.#createResult(result));
    });
  }

  // Promises to search the database for every word in `text`. Combines the
  // results and returns them sorted by descending score. If no results are
  // found, reject the Promise (skipping any then and triggering any catch).
  searchAndRankAsync(text) {
    const words = text.split(/\s+/);
    this.#startSpinner();

    return Promise.all(
      words.map((word) => this.storage.searchAsync(word.toLowerCase())),
    ).then((values) => {
      const scores = new Map();
      values.forEach((results) => {
        results.forEach((result) => {
          scores.set(result.key, result.score + (scores.get(result.key) ?? 0));
        });
      });
      return [...scores].sort((x, y) => y[1] - x[1]).map((x) => x[0]);
    })
      .finally(() => this.#stopSpinner());
  }

  // Searches the database the search bar text and displays the ranked results.
  searchAsync() {
    const text = this.searchElement.value?.trim();
    if (text?.length > 0) {
      return this.searchAndRankAsync(text)
        .then((results) => this.#showResults(results))
        .catch(() => this.#showResults([]));
    }
    return Promise.resolve();
  }

  // Promises to search the database for every word in `text` and load the
  // highest ranking result.
  luckyAsync(text) {
    return this.searchAndRankAsync(text)
      .then((results) => this.loadAsync(results[0]));
  }

  // Triggers the loading of one of the items in the results list.
  select(index) {
    if (this.resultsElement.children[index]) {
      this.resultsElement.children[index].dispatchEvent(new Event("click"));
    }
  }

  // Promises to create a new Note with the given heading.
  createAsync(heading) {
    return this.storage.putAsync(Note.newEmpty(heading))
      .then((key) => this.loadAsync(key));
  }

  // Promises to pop the back stack, load, and return the note given there.
  // If the stack is empty, go to the Untitled Note.
  goBackAsync() {
    if (this.backKeys.length > 0) {
      return this.loadAsync(this.backKeys.pop());
    } else {
      return this.luckyAsync("Untitled")
        .catch(() => this.createAsync("Untitled"));
    }
  }

  // Promises to load the Note with the given key (if it's not already loaded).
  loadAsync(key) {
    if (this.backKeys.at(-1) === key) {
      Promise.resolve();
    } else {
      return this.storage.getAsync(key).then((note) => {
        this.backKeys.push(key);
        Note.load(this.document, note);
        this.selection.reset();
        this.editor.purge();
        this.blur();
        this.updateTitle();
        localStorage.setItem(LAST_USED_KEY_ITEM, key);
      });
    }
  }

  // Promises to store the current Note.
  storeAsync() {
    const key = this.backKeys.at(-1);
    this.updateTitle();
    return this.storage.putAsync(Note.of(this.document.body.outerHTML), key);
  }

  // Promises to delete the Note in respons to a deletion of the root item.
  deleteAsync() {
    return this.confirmDeleteAsync()
      .then((ok) => {
        if (ok) {
          const root = this.document.querySelector(rootSelector);
          while (root.hasChildNodes()) {
            root.removeChild(root.lastChild);
          }

          if (this.backKeys.length > 0) {
            const key = this.backKeys.pop();
            return this.storage.deleteAsync(key)
              .then(() => this.purgeHistory(key))
              .then(() => this.goBackAsync())
              .then(() => this.searchAsync());
          }
        }
        return Promise.resolve();
      });
  }

  // Confirms a deletion.
  confirmDeleteAsync() {
    return new Promise((resolve) => {
      resolve(this.confirm([
        `Deleting the title will delete this Note ‼️`,
        `This cannot be undone.`,
        `Proceed?`,
      ].join("\n")));
    });
  }

  // Removes all instances of `key` from the history and eleminates repeats.
  purgeHistory(key) {
    let a = this.backKeys;
    a = a.filter((x) => x !== key);
    a = a.filter((x, i) => i === 0 || x !== a[i - 1]);
    this.backKeys = a;
  }

  updateTitle() {
    const top = this.document.querySelector(editableSelector);
    if (top) {
      this.document.title = top.textContent;
    }
  }
}
