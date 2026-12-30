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

    expect(chunkMainHtmlByH2(html)).toEqual(["First paragraph with bold text.\n\nSecond paragraph with a link."]);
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

  it("handles deeply nested content within h2 sections", () => {
    const html = `
      <h2>Complex Section</h2>
      <div>
        <section>
          <article>
            <p>Deeply nested content.</p>
          </article>
        </section>
      </div>
      <h2>Next Section</h2>
      <p>Next Content.</p>
    `;

    expect(chunkMainHtmlByH2(html)).toEqual([
      "Complex Section\n\nDeeply nested content.",
      "Next Section\n\nNext Content."
    ])
  })

  it("handles a real world blog example", () => {
    const html = `
      <h2 id="introduction">Introduction</h2>
      <p>If you have made API requests then you have probably used <code>AbortController</code> to cancel <code>fetch</code> requests that are no longer needed. This is especially popular in frameworks like React.</p>
      <p>What you probably didn’t know, though, is that this is only a small percentage of what <code>AbortController</code> can do, and in this article I will be covering all the amazing features of <code>AbortController</code> that nearly no one knows.</p>
      <div><p><em>If you prefer to learn visually, check out the video version of this article.</em><br>
      </p>
          <div style="max-width:600px;margin:1rem auto">
            <div style="padding-bottom:56.4286%;position:relative;height:0;overflow:hidden">
              <iframe src="https://www.youtube-nocookie.com/embed/BeZfiCPhZbI?rel=0" style="border:0;width:100%;height:100%;top:0;left:0;position:absolute" loading="lazy" allowfullscreen=""></iframe>
            </div>
          </div></div>
      <h2 id="the-basics-of-abortcontroller">The Basics of <code>AbortController</code></h2>
      <p><em>Before we dive into the advanced features I do need to cover the basics so feel free to skip this section if you are already familiar with <code>AbortController</code>.</em></p>
      <p>The <code>AbortController</code> API works by creating a <code>signal</code> that you can pass to certain JavaScript functions. This <code>signal</code> tells the function if it should continue or abort. In order to abort a function you just need to call <code>controller.abort()</code>, and any function that is listening to that signal will stop what it is doing.</p>
      <h2 id="abortcontroller-with-event-listeners"><code>AbortController</code> With Event Listeners</h2>
      <p>You can also use <code>AbortController</code> to remove event listeners.</p>
      <pre class="shiki dark-plus" style="background-color:#1E1E1E" tabindex="0"><code><span class="line"><span style="color:#569CD6">const</span><span style="color:#D4D4D4"> </span><span style="color:#4FC1FF">controller</span><span style="color:#D4D4D4"> = </span><span style="color:#569CD6">new</span><span style="color:#D4D4D4"> </span><span style="color:#DCDCAA">AbortController</span><span style="color:#D4D4D4">()</span></span>
    `;

    const result = chunkMainHtmlByH2(html);
    expect(result[0]).toContain("If you have made API requests then you have probably used AbortController to cancel fetch requests that are no longer needed. This is especially popular in frameworks like React.");
    expect(result[1]).toContain("The Basics of AbortController\n\nBefore we dive into the advanced features I do need to cover the basics so feel free to skip this section if you are already familiar with AbortController.");
    expect(result[2]).toContain("AbortController With Event Listeners\n\nYou can also use AbortController to remove event listeners.\n\nconst controller = new AbortController()");
  });
});
