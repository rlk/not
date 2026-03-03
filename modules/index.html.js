// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// This copy of index.html is intended for use by unit tests.
export const indexHTML = `
<body>
  <header>
    <div class="menu-bar"></div>
    <search>
      <form id="search-form">
        <input id="search" type="search" name="q" placeholder="⌘S to Search notes..." autofocus>
      </form>
      <div id="spinwrap">
        <a href="settings/"><img id="spinner" src="favicon.svg"></a>
      </div>
    </search>
    <output>
      <ol id="create" hidden>
        <li></li>
      </ol>
      <ol id="results"></ol>
    </output>
  </header>
  <main>
    <article>
      <h1>Title</h1>
      <ol>
        <li>
          <p>Here's a <a href="http://www.example.com">Link</a></p>
        </li>
      </ol>
    </article>
  </main>
  <footer>
    <form id="attribute-form">
      <textarea id="attribute" spellcheck="false"></textarea>
    </form>
  </footer>
</body>
`;
