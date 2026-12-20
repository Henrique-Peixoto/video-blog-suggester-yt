import { describe, expect, it } from "vitest";
import { chunkMainHtmlByH2 } from "./parse";

describe("chunkMainHtmlByH2", () => {
  it("returns an empty array for empty or whitespace-only HTML", () => {
    expect(chunkMainHtmlByH2("")).toEqual([]);
    expect(chunkMainHtmlByH2("   \n\t  ")).toEqual([]);
  });

  it("saves all text in a single chunk when there are no h2 elements", () => {
    const html = `
      <p>First paragraph with <strong>bold</strong> text.</p>
      <p>Second paragraph with a <a href="/link">link</a>.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "First paragraph with bold text.\n\nSecond paragraph with a link.",
    ]);
  });

  it("saves text before the first h2 in its own chunk and chunks subsequent sections by h2", () => {
    const html = `
      <p>Intro paragraph before first heading.</p>
      <h2>First Section</h2>
      <p>First section body.</p>
      <h3>Subheading</h3>
      <p>Subheading body.</p>
      <h2>Second Section</h2>
      <p>Second section body.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Intro paragraph before first heading.",
      "First Section\n\nFirst section body.\n\nSubheading\n\nSubheading body.",
      "Second Section\n\nSecond section body.",
    ]);
  });

  it("starts directly with the first h2 chunk when there is no leading content", () => {
    const html = `
      <h2>Start Here</h2>
      <p>Content under first heading.</p>
      <h2>Next</h2>
      <p>More content.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Start Here\n\nContent under first heading.",
      "Next\n\nMore content.",
    ]);
  });

  it("strips HTML markup, decodes entities, and preserves inline spacing", () => {
    const html = `
      <h2>Set &amp; Map</h2>
      <p>Use <code>arr.filter(x =&gt; x &lt; 10)</code> with <a href="https://example.com">docs</a> &quot;today&quot;.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      'Set & Map\n\nUse arr.filter(x => x < 10) with docs "today".',
    ]);
  });

  it("preserves preformatted code newlines and ignores script, style, and noscript", () => {
    const html = `
      <h2>Code Example</h2>
      <script>console.log("ignore me")</script>
      <style>.hidden { display: none; }</style>
      <noscript>Enable JS</noscript>
      <pre class="shiki"><code><span class="line">const a = 1;</span>
<span class="line">const b = 2;</span></code></pre>
      <p>After code.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Code Example\n\nconst a = 1;\nconst b = 2;\n\nAfter code.",
    ]);
  });

  it("separates list items, line breaks, and table cells without concatenating text", () => {
    const html = `
      <h2>Formatting</h2>
      <p>Line one<br>Line two</p>
      <ul>
        <li>Item A</li>
        <li>Item B</li>
      </ul>
      <table>
        <thead><tr><th>Col 1</th><th>Col 2</th></tr></thead>
        <tbody><tr><td>Val 1</td><td>Val 2</td></tr></tbody>
      </table>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Formatting\n\nLine one\nLine two\n\nItem A\n\nItem B\n\nCol 1  Col 2\n\nVal 1  Val 2",
    ]);
  });

  it("chunks properly when h2 elements are nested inside wrapper elements", () => {
    const html = `
      <div>
        <p>Lead in wrapper.</p>
        <section>
          <h2>Wrapped Heading</h2>
          <p>Inside section.</p>
        </section>
      </div>
      <div>
        <h2>Second Wrapped Heading</h2>
        <p>Second section.</p>
      </div>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Lead in wrapper.",
      "Wrapped Heading\n\nInside section.",
      "Second Wrapped Heading\n\nSecond section.",
    ]);
  });

  it("handles consecutive h2 headings and empty h2 tags cleanly", () => {
    const html = `
      <h2>Heading One</h2>
      <h2>Heading Two</h2>
      <p>Body two.</p>
      <h2>   </h2>
      <p>Orphan body.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Heading One",
      "Heading Two\n\nBody two.",
      "Orphan body.",
    ]);
  });
});
