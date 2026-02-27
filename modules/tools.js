// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

function isFunctionKeyDown(event) {
  return event.type === "keydown" && event.key.match(/F\d+/);
}

class Tool {
  constructor(document, storage, selection, data, id) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.data = data;
    this.range = undefined;
    this.pop = undefined;

    this.inputElement = document.getElementById(id);
    this.inputElement.focus ??= () => {};
    this.inputElement.blur ??= () => {};
  }

  enter(range, pop) {
    this.range = range;
    this.pop = pop;
    this.selection.deactivate();
    this.inputElement.focus();
  }

  leave() {
    this.inputElement.blur();
    this.pop?.();
  }
}

class Search extends Tool {
  constructor(document, storage, selection, data) {
    super(document, storage, selection, data, "search");

    this.formElement = document.getElementById("search-form");
    this.createElement = document.getElementById("create");
    this.resultsElement = document.getElementById("results");
  }

  handlesEvent(event) {
    if (isFunctionKeyDown(event)) {
      return false;
    } else {
      return event.target?.closest?.("search");
    }
  }

  handleEvent(event) {
    switch (event.type) {
      case "click":
        this.click(event);
        break;
      case "input":
        this.input(event);
        break;
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      default:
        break;
    }
  }

  click(event) {
    if (
      this.createElement.firstElementChild === event.target &&
      this.createElement.firstElementChild.textContent.length > 0
    ) {
      this.data.createAsync(this.createElement.firstElementChild.textContent);
    }
    if (event.target?.id) {
      this.data.loadAsync(parseInt(event.target.id));
    }
  }

  input(event) {
    const value = event.target.value.trim();
    this.createElement.firstElementChild.textContent = value;
    this.showCreate();
  }

  keydown(event) {
    if (event.metaKey && event.key === "Enter") {
      if (this.createElement.firstElementChild.textContent.length > 0) {
        this.data.createAsync(this.createElement.firstElementChild.textContent);
      }
    }

    if (event.metaKey && event.key === "s") {
      event.preventDefault();
      this.leave();
      this.selection.activate();
    }
  }

  select(index) {
    const target = this.resultsElement.children[index];
    if (target) {
      return this.data.loadAsync(parseInt(target.id));
    }
  }

  submit(event) {
    event?.preventDefault();
    if (this.inputElement.value === "") {
      this.#showResults([]);
      this.hideCreate();
    } else {
      return this.data.searchAsync(
        this.inputElement.value?.trim(),
        (results) => this.#showResults(results),
      );
    }
  }

  // Creates a search result list item that can load its keyed data.
  #createResult(key) {
    const item = this.document.createElement("li");

    item.id = key;
    item.append("…");
    item.addEventListener("click", this);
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

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  enter(range, pop) {
    this.showCreate();
    super.enter(range, pop);
  }

  leave() {
    this.hideCreate();
    super.leave();
  }
}

class Attribute extends Tool {
  constructor(document, storage, selection, editor, data) {
    super(document, storage, selection, data, "attribute");

    this.selection = selection;
    this.editor = editor;

    this.formElement = document.getElementById("attribute-form");
    this.footerElement = document.querySelector("footer");
    this.element = undefined;
  }

  handlesEvent(event) {
    return event.target?.closest?.("footer");
  }

  handleEvent(event) {
    switch (event.type) {
      case "input":
        this.input(event);
        break;
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      case "focusin":
        this.focusin(event);
        break;
      case "focusout":
        this.focusout(event);
        break;
      default:
        break;
    }
  }

  input(_) {
    this.inputElement.classList.add("dirty");
  }

  keydown(event) {
    if (event.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }

    if (event.metaKey && event.key === "e") {
      event.preventDefault();
      this.leave();
      this.selection.activate();
    }
  }

  submit(event) {
    event?.preventDefault();

    const value = this.inputElement.value;

    if (this.element && this.element.tagName === "A") {
      this.editor.attribute(this.range, this.element, "href", value);
    }
    this.inputElement.classList.remove("dirty");
    this.leave();
  }

  focusin() {
    console.log(`tools.attribute focusin`);
  }

  focusout() {
    this.inputElement.classList.remove("dirty");
  }

  showEditor(range) {
    this.inputElement.value = range.at.toElement().getAttribute("href");
    this.footerElement.hidden = false;
  }

  hideEditor() {
    this.footerElement.hidden = true;
  }

  enter(range, pop) {
    const element = range.at.toElement();

    this.inputElement.value = element.getAttribute("href");
    this.element = element;
    super.enter(range, pop);
  }
}

export class Tools {
  constructor(document, storage, selection, editor, data) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.editor = editor;
    this.data = data;

    this.search = new Search(document, storage, selection, data);
    this.attribute = new Attribute(document, storage, selection, editor, data);

    this.data.refresh = () => {
      this.search.leave();
      this.attribute.leave();
      selection.refresh();
      editor.refresh();
    };
  }
}
