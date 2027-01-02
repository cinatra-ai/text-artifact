// THE DISPLAY DRAWS FROM THE CONTENT CHANNEL — the acceptance this wave is for:
// "The json, cms-snapshot and text displays draw through the content channel on
// every host."
//
// This display used to hand the browser an address and let it load the document
// in a subframe. A subframe load carries no credential inside a third-party
// application, so the reader saw an empty plate there. The text now arrives on
// the props, and these assertions pin BOTH halves: the projected text reaches
// the DOM, and the mounted display performs no load of any kind.

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { contentFloorMessage } from "../src/content-view";
import type { ArtifactRendererProps } from "../src/artifact-renderer-props";
import TextArtifactDetail from "../src/renderers/detail";
import { islandProps, noContent, props, textContent } from "./props-fixture";

const DOCUMENT = "first line\nsecond line";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Mount with every network entry point this environment has replaced by a
 * recorder, so a display that reached for one is caught in the act. */
function mountWatched(node: Parameters<typeof render>[0]): {
  container: HTMLElement;
  calls: number;
} {
  const fetchSpy = vi.fn();
  const xhrSpy = vi.fn();
  const beaconSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
  vi.stubGlobal(
    "XMLHttpRequest",
    class {
      open() {
        xhrSpy();
      }
      send() {
        xhrSpy();
      }
    },
  );
  vi.stubGlobal("navigator", { ...globalThis.navigator, sendBeacon: beaconSpy });
  const { container } = render(node);
  return {
    container,
    calls: fetchSpy.mock.calls.length + xhrSpy.mock.calls.length + beaconSpy.mock.calls.length,
  };
}

describe("the display draws the projected text", () => {
  it("draws all 200 lines without a height cap or inner scroll", () => {
    const text = Array.from({ length: 200 }, (_, i) => `line ${i + 1}`).join("\n");
    const { container } = render(<TextArtifactDetail {...props(textContent(text))} />);
    const body = container.querySelector("[data-text-artifact-body]");
    expect(body?.textContent).toBe(text);
    expect(body?.className).not.toMatch(/\bmax-h-|\boverflow-(?:[xy]-)?(?:auto|scroll)\b/);
    expect(body?.classList).toContain("whitespace-pre-wrap");
    expect(body?.classList).toContain("font-mono");
  });

  it("puts the host-projected text in the DOM and asks the network for nothing", () => {
    const { container, calls } = mountWatched(<TextArtifactDetail {...props(textContent(DOCUMENT))} />);
    expect(calls).toBe(0);
    expect(container.querySelector("[data-text-artifact-body]")?.textContent).toBe(DOCUMENT);
  });

  it("draws the same text inside a third-party application, where a session address is unreachable", () => {
    const { container, calls } = mountWatched(
      <TextArtifactDetail {...islandProps(textContent(DOCUMENT))} />,
    );
    expect(calls).toBe(0);
    expect(container.textContent).toContain("second line");
  });

  it("loads the document in NO subframe — the road that painted an empty plate is gone", () => {
    const { container } = mountWatched(<TextArtifactDetail {...props(textContent(DOCUMENT))} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[src]")).toBeNull();
  });

  it("stamps the props version it was drawn at, so a surface can read which contract it got", () => {
    const { container } = mountWatched(<TextArtifactDetail {...props(textContent(DOCUMENT))} />);
    expect(container.querySelector("[data-props-api-version]")?.getAttribute("data-props-api-version")).toBe("2");
  });

  // NO ADDRESS AT ALL, ON EITHER SURFACE. The panel used to offer a download, so
  // this pinned that the offered address was the island one. The drawing gives
  // this kind no download inside the panel (§V.2), so what is pinned now is the
  // stronger reading the content channel was built for: the document is drawn
  // from the props on the island, and the display reaches for nothing.
  it("reaches for no byte address on the island — the document came on the props", () => {
    const { container } = mountWatched(<TextArtifactDetail {...islandProps(textContent(DOCUMENT))} />);
    expect(container.textContent ?? "").toContain(DOCUMENT.slice(0, 12));
    expect(container.querySelector("a")).toBeNull();
  });

  it("appends no download anchor inside the content article, on either road", () => {
    // ACCEPTANCE 1. The download belongs to the surface around this display and
    // to the named floor, never beneath a body it would read as one more line of
    // the file. Both fixtures carry an address, so a pass here is the display
    // declining to draw one, not a fixture that had nothing to draw.
    for (const snapshot of [props(textContent(DOCUMENT)), islandProps(textContent(DOCUMENT))]) {
      expect(snapshot.bytes?.download).toBeTruthy();
      const { container } = mountWatched(<TextArtifactDetail {...snapshot} />);
      expect(container.querySelector("[data-text-artifact-body]")).not.toBeNull();
      expect(container.querySelector("a")).toBeNull();
      expect(container.querySelector("button")).toBeNull();
      cleanup();
    }
  });

  it("says how much of a truncated document it is showing", () => {
    const { container } = mountWatched(
      <TextArtifactDetail
        {...props(textContent(DOCUMENT, { truncated: true, byteLength: 900000, projectedByteLength: 262144 }))}
      />,
    );
    const note = container.querySelector("[data-text-artifact-truncated]");
    expect(note?.textContent).toContain("262,144");
    expect(note?.textContent).toContain("900,000");
  });

  it("keeps that truncation notice and still appends no download anchor", () => {
    // ACCEPTANCE 2. The notice stays; the anchor the notice's own sentence points
    // at is the surface's to draw, not this display's.
    const snapshot = props(
      textContent(DOCUMENT, { truncated: true, byteLength: 900000, projectedByteLength: 262144 }),
    );
    expect(snapshot.bytes?.download).toBeTruthy();
    const { container } = mountWatched(<TextArtifactDetail {...snapshot} />);
    expect(container.querySelector("[data-text-artifact-truncated]")).not.toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("button")).toBeNull();
  });
});

describe("the display floors, named and never blank", () => {
  function floorOf(snapshot: unknown): HTMLElement | null {
    const { container } = mountWatched(<TextArtifactDetail {...(snapshot as ArtifactRendererProps)} />);
    return container.querySelector("[data-text-floor]");
  }

  it("floors with the named reason when the host builds an older props version", () => {
    const floor = floorOf({ ...props(textContent(DOCUMENT)), propsApiVersion: 1 });
    expect(floor?.getAttribute("data-text-floor")).toBe("props-version");
    expect(floor?.textContent).toContain(contentFloorMessage("props-version"));
  });

  it("floors with the named reason when the surface handed it no projection", () => {
    const { content: _dropped, ...rest } = props(textContent(DOCUMENT));
    expect(floorOf(rest)?.getAttribute("data-text-floor")).toBe("content-unavailable");
  });

  it("floors with the channel's own named absence", () => {
    expect(floorOf(props(noContent("absent")))?.getAttribute("data-text-floor")).toBe("content-absent");
    expect(floorOf(props(noContent("over-cap")))?.getAttribute("data-text-floor")).toBe("content-over-cap");
  });

  it("never blanks, and never throws, on a snapshot that is barely one", () => {
    const { container } = mountWatched(<TextArtifactDetail {...({ propsApiVersion: 2 } as unknown as ArtifactRendererProps)} />);
    expect((container.textContent ?? "").trim().length).toBeGreaterThan(0);
    expect(container.querySelector("[data-text-floor]")).not.toBeNull();
  });

  // THE FLOOR NAMES THE GAP AND OFFERS NOTHING BESIDE IT. The drawing gives this
  // kind no download control inside the panel (§V.2), and a floor is still the
  // panel: it says what is missing, which is the whole of what it has to say.
  it("names the gap on the floor and adds no control beside it", () => {
    const { container } = mountWatched(
      <TextArtifactDetail {...props(noContent("over-cap"))} />,
    );
    expect((container.textContent ?? "").trim().length).toBeGreaterThan(0);
    expect(container.querySelector("a")).toBeNull();
  });
});

describe("the panel keeps the chrome the surface around it expects", () => {
  // THE SUBFRAME WENT, THE PANEL DID NOT. The retired suite pinned the outer
  // element and its two surface classes, and the road it also pinned — a frame,
  // its sandbox, its title — is correctly gone. The element contract is not:
  // the artifact page lays this display out as a panel, so a renderer that
  // quietly stopped being one would draw the right words in the wrong frame.
  for (const [what, snapshot] of [
    ["content", props(textContent(DOCUMENT))],
    ["floor", props(noContent("absent"))],
  ] as const) {
    it(`draws an article panel on the ${what} road`, () => {
      const { container } = mountWatched(<TextArtifactDetail {...snapshot} />);
      const root = container.firstElementChild;
      expect(root?.tagName.toLowerCase()).toBe("article");
      const className = root?.getAttribute("class") ?? "";
      expect(className).toContain("soft-panel");
      expect(className).toContain("rounded-card");
    });
  }
});
