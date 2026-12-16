/* eslint-env node */
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

// Set TUHDOO_PLAYWRIGHT_PATH to reuse another project's Playwright installation.
const { chromium } = require(process.env.TUHDOO_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.TUHDOO_REVIEW_URL || "http://127.0.0.1:3001");
const output = process.env.TUHDOO_REVIEW_OUTPUT_DIRECTORY || path.join(os.tmpdir(), "tuhdoo-modal-review");

assert(
  ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) && ["http:", "https:"].includes(base.protocol),
  "Review URL must be a local development server.",
);

const galleryPath = "/projects";
const projectPath = "/projects/kanban";
const app = "https://kanbanboardtodolist.web.app/";
const repository = "https://github.com/ibrahimkarim22/kanbanboard";
const sourceFiles = [
  "components/OutdoorSnow.jsx",
  "components/branchPlacement.js",
  "components/useCardDrag.js",
  "components/useTreeTravel.js",
  "data/format.js",
];
const viewports = [
  { width: 1440, height: 900, isMobile: false },
  { width: 1024, height: 768, isMobile: false },
  { width: 768, height: 1024, isMobile: true },
  { width: 390, height: 844, isMobile: true },
  { width: 320, height: 568, isMobile: true },
];
const sections = [
  ["Parallax", "From hearth to sky"],
  ["Workflow", "From gift to ornament to star"],
  ["Build", "How the tree works"],
];
const animations = [
  { id: "td-parallax-media", name: "parallax", chapter: sections[0] },
  { id: "td-showcase-media", name: "showcase", chapter: sections[1] },
  { id: "td-task-media", name: "workflow", chapter: sections[1] },
];
const posterNames = ["mobile.webp", "parallax.webp", "showcase.webp", "tree.webp", "workflow.webp"];

function waitForPath(page, pathname) {
  return page.waitForURL((url) => url.origin === base.origin && url.pathname === pathname);
}

function modal(page) {
  return page.getByRole("dialog", { name: "TUH-DOO" });
}

function waitForFocus(locator) {
  return locator.evaluate((element) => new Promise((resolve, reject) => {
    const deadline = performance.now() + 2500;

    function check() {
      if (document.activeElement === element) resolve();
      else if (performance.now() >= deadline) reject(new Error("Expected focus on " + element.outerHTML));
      else requestAnimationFrame(check);
    }

    check();
  }));
}

async function checkLayout(dialog) {
  const layout = await dialog.evaluate((root) => {
    const scroller = root.querySelector(".kanban-modal-main");
    const width = document.documentElement.clientWidth;
    const footer = root.querySelector(".td-footer");
    const toolbar = root.querySelector(".td-toolbar");
    const interactive = [...root.querySelectorAll("button, a[href], h1, h2, h3, img, video")];

    return {
      width,
      toolbarTop: toolbar.getBoundingClientRect().top,
      footerBottom: footer.getBoundingClientRect().bottom,
      viewportHeight: document.documentElement.clientHeight,
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      scrollWidth: scroller.scrollWidth,
      clientWidth: scroller.clientWidth,
      clipped: interactive.filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.left < -1 || rect.right > width + 1;
      }).map((element) => element.getAttribute("aria-label") || element.textContent || element.getAttribute("src")),
    };
  });

  assert(Math.abs(layout.toolbarTop) < 2, "The toolbar sits at the top of the viewport.");
  assert(Math.abs(layout.footerBottom - layout.viewportHeight) < 2, "The footer sits at the bottom of the viewport.");
  assert(layout.clientHeight > 0 && layout.scrollHeight > layout.clientHeight, "The modal body is independently scrollable.");
  assert(layout.scrollWidth <= layout.clientWidth + 1, "The body fits the available width.");
  assert.deepEqual(layout.clipped, [], "All headings, controls and media fit horizontally.");
  return layout;
}

async function checkLinks(dialog) {
  const links = await dialog.getByRole("link").evaluateAll((anchors) => anchors.map((anchor) => ({
    href: anchor.href,
    target: anchor.target,
    rel: anchor.relList.contains("noopener") && anchor.relList.contains("noreferrer"),
  })));

  assert.equal(links.filter(({ href }) => href === app).length, 2);
  assert.equal(links.filter(({ href }) => href === repository).length, 2);
  const sourceLinks = links.filter(({ href }) => href.startsWith(repository + "/blob/"));
  assert.equal(sourceLinks.length, sourceFiles.length);
  for (const file of sourceFiles) {
    assert(sourceLinks.some(({ href }) => {
      const [, revision, sourcePath] = href.slice(repository.length).match(/^\/blob\/([a-f0-9]{40})\/src\/(.+)#L\d+$/) || [];
      return revision && sourcePath === file;
    }), "The implementation link resolves to " + file + " at a pinned commit.");
  }
  assert(links.every(({ target, rel }) => target === "_blank" && rel), "External links open securely in a new tab.");
  return links.map(({ href }) => href);
}

async function checkMediaPresentation(dialog) {
  const arrowedControls = await dialog.locator("a[href], button").evaluateAll((controls) => controls.filter((control) => {
    const contents = [control.textContent, getComputedStyle(control, "::before").content, getComputedStyle(control, "::after").content];
    return contents.some((content) => /[\u2196-\u2199\u2b00-\u2b03]/iu.test(content));
  }).map((control) => control.textContent.trim()));
  assert.deepEqual(arrowedControls, [], "Modal links and buttons have no diagonal arrow markers.");

  const captions = await dialog.locator(".td-case-study figcaption").evaluateAll((elements) => elements.map((element) => {
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      text: element.textContent.trim(),
      figureCaption: element.parentElement.tagName === "FIGURE",
      available: !element.closest('[hidden], [inert], [aria-hidden="true"]') && style.display !== "none" && style.visibility === "visible",
      clipped: style.position === "absolute" && style.overflow === "hidden" &&
        style.clip.replace(/[\s,]/g, "") === "rect(0px0px0px0px)" && bounds.width <= 1 && bounds.height <= 1,
    };
  }));
  assert.equal(captions.length, posterNames.length, "Each of the five media figures keeps its caption.");
  assert(captions.every(({ text, figureCaption, available }) => text && figureCaption && available), "Captions remain available as figure descriptions.");
  assert(captions.every(({ clipped }) => clipped), "Every caption is visually clipped without taking up layout space.");
  return { captions: captions.length, diagonalArrows: arrowedControls.length };
}

async function checkPosters(page, dialog) {
  const images = await dialog.getByRole("img").all();
  const report = [];
  for (const image of images) {
    await image.scrollIntoViewIfNeeded();
    const src = await image.getAttribute("src");
    await page.waitForFunction((url) => {
      const match = [...document.images].find((candidate) => candidate.getAttribute("src") === url && candidate.closest(".td-case-study"));
      return match?.complete && match.naturalWidth > 0 && match.dataset.imageState === "ready";
    }, src);
    const metadata = await image.evaluate((element) => ({
      name: new URL(element.currentSrc).pathname.split("/").pop(),
      alt: element.alt,
      naturalWidth: element.naturalWidth,
      naturalHeight: element.naturalHeight,
      width: Number(element.getAttribute("width")),
      height: Number(element.getAttribute("height")),
      renderedRatio: element.getBoundingClientRect().width / element.getBoundingClientRect().height,
    }));
    assert(metadata.alt.trim(), "Every poster and capture has alternative text.");
    assert.equal(metadata.width, metadata.naturalWidth, metadata.name);
    assert.equal(metadata.height, metadata.naturalHeight, metadata.name);
    assert(Math.abs(metadata.renderedRatio / (metadata.width / metadata.height) - 1) < 0.03, metadata.name + " fits without distortion.");
    report.push(metadata);
  }

  assert.deepEqual(report.map(({ name }) => name).sort(), posterNames);
  return report;
}

function isOffscreen(media) {
  return media.evaluate((element) => {
    const frame = element.getBoundingClientRect();
    const scroller = element.closest(".kanban-modal-main").getBoundingClientRect();
    return frame.top >= scroller.bottom || frame.bottom <= scroller.top;
  });
}

async function checkAnimation(dialog, animation, requestedGifs, gifResponses, reducedMotion) {
  const { id, name, chapter: [button, heading] } = animation;
  const media = dialog.locator("#" + id);
  const frame = media.locator("img.td-animated-image");
  const figure = dialog.locator(`figure:has(#${id})`);
  assert.equal(await figure.getByRole("button").count(), 0, name + " has no playback button.");
  assert.equal(await figure.locator("video").count(), 0, name + " uses image media.");
  await dialog.getByRole("button", { name: button, exact: true }).click();
  const title = dialog.getByRole("heading", { name: heading, exact: true });
  await waitForFocus(title);
  await media.scrollIntoViewIfNeeded();

  if (reducedMotion === "reduce") {
    await media.locator(`img[src$="/${name}.webp"]`).evaluate((image) => image.decode());
    assert.equal(await frame.count(), 0, name + " keeps its poster under reduced motion.");
    assert.equal(requestedGifs.has(name), false, name + " is not requested under reduced motion.");
    return { name, animated: false };
  }

  await frame.evaluate((image) => image.decode());
  await media.locator('img.td-animated-image[data-image-state="ready"]').waitFor({ state: "visible" });
  const response = gifResponses.get(name);
  assert(response?.ok(), name + " loads automatically in view.");
  assert.match(response.headers()["content-type"], /^image\/gif\b/);
  const dimensions = await frame.evaluate((image) => {
    const mediaFrame = image.closest(".td-film-frame");
    const imageRect = image.getBoundingClientRect();
    const frameRect = mediaFrame.getBoundingClientRect();
    const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth, overflow } = getComputedStyle(mediaFrame);
    return {
      width: image.naturalWidth, height: image.naturalHeight,
      declaredWidth: Number(image.getAttribute("width")), declaredHeight: Number(image.getAttribute("height")),
      objectFit: getComputedStyle(image).objectFit,
      frameOverflow: overflow,
      exposedEdges: [
        imageRect.top - frameRect.top - parseFloat(borderTopWidth),
        frameRect.right - imageRect.right - parseFloat(borderRightWidth),
        frameRect.bottom - imageRect.bottom - parseFloat(borderBottomWidth),
        imageRect.left - frameRect.left - parseFloat(borderLeftWidth),
      ],
    };
  });
  assert.equal(dimensions.width, dimensions.declaredWidth, name + " matches its declared width.");
  assert.equal(dimensions.height, dimensions.declaredHeight, name + " matches its declared height.");
  assert.equal(dimensions.objectFit, "cover", name + " fills the frame without letterboxing.");
  assert.equal(dimensions.frameOverflow, "hidden", name + " is clipped to the frame.");
  assert(dimensions.exposedEdges.every((gap) => gap <= 0.5), name + " covers all four frame edges.");
  await waitForFocus(title);
  return { name, animated: true, ...dimensions };
}

async function checkSections(page, dialog) {
  const historyLength = await page.evaluate(() => history.length);
  for (const [button, heading] of sections) {
    await dialog.getByRole("button", { name: button, exact: true }).click();
    const title = dialog.getByRole("heading", { name: heading, exact: true });
    await waitForFocus(title);
    const id = await title.getAttribute("id");
    await page.waitForFunction((headingId) => {
      const target = document.getElementById(headingId);
      const body = target.closest(".kanban-modal-main").getBoundingClientRect();
      const bounds = target.getBoundingClientRect();
      return bounds.top >= body.top - 1 && bounds.bottom <= body.bottom + 1;
    }, id);
  }
  await waitForPath(page, projectPath);
  assert.equal(await page.evaluate(() => history.length), historyLength, "Chapter buttons leave browser history unchanged.");
}

async function checkKeyboardScroll(page, dialog) {
  const scrollRegion = dialog.getByRole("region", { name: "TUH-DOO case study" });
  await scrollRegion.focus();
  await scrollRegion.evaluate((element) => { element.scrollTop = 0; });
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => document.querySelector(".kanban-modal-main").scrollTop > 0);
}

async function checkHistory(page, dialog) {
  const first = dialog.getByRole("button", { name: "Parallax", exact: true });
  const last = dialog.getByRole("group", { name: "TUH-DOO project actions" }).getByRole("link", { name: /GitHub/ });
  await last.focus();
  await page.keyboard.press("Tab");
  await waitForFocus(first);
  await page.keyboard.press("Shift+Tab");
  await waitForFocus(last);

  await page.keyboard.press("Escape");
  await waitForPath(page, galleryPath);
  await dialog.waitFor({ state: "detached" });

  const opener = page.getByRole("button", { name: "TUH-DOO Christmas tree task manager" });
  await opener.focus();
  await page.keyboard.press("Enter");
  await waitForPath(page, projectPath);
  await dialog.waitFor();
  assert(await dialog.evaluate((element) => element.contains(document.activeElement)), "Focus enters the dialog.");

  await page.keyboard.press("Escape");
  await waitForPath(page, galleryPath);
  await dialog.waitFor({ state: "detached" });
  await waitForFocus(opener);

  await page.goForward();
  await waitForPath(page, projectPath);
  await dialog.waitFor();
  await page.goBack();
  await waitForPath(page, galleryPath);
  await dialog.waitFor({ state: "detached" });
  await waitForFocus(opener);
}

async function review(browser, viewport, reducedMotion, result) {
  const { width, height, isMobile } = viewport;
  const context = await browser.newContext({
    viewport: { width, height }, isMobile, hasTouch: isMobile, reducedMotion, serviceWorkers: "block",
  });
  try {
    await context.route("**/*", (route) => {
      return new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort();
    });
    await context.routeWebSocket("**/*", (socket) => {
      return new URL(socket.url()).host === base.host ? socket.connectToServer() : socket.close();
    });

    const page = await context.newPage();
    page.setDefaultTimeout(8500);
    const requestedVideos = new Set();
    const requestedGifs = new Set();
    const gifResponses = new Map();
    const failedMedia = [];
    const pageErrors = [];
    page.on("request", (request) => {
      const pathname = new URL(request.url()).pathname;
      if (/\/media\/tuhdoo\/[^/]+\.(webm|mp4)$/.test(pathname)) requestedVideos.add(pathname);
      const gif = pathname.match(/\/media\/tuhdoo\/([^/]+)\.gif$/);
      if (gif) requestedGifs.add(gif[1]);
    });
    page.on("response", (response) => {
      const pathname = new URL(response.url()).pathname;
      if (response.status() >= 400 && pathname.includes("/media/tuhdoo/")) failedMedia.push(response.url());
      const gif = pathname.match(/\/media\/tuhdoo\/([^/]+)\.gif$/);
      if (gif) gifResponses.set(gif[1], response);
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const response = await page.goto(new URL(projectPath, base).href, { waitUntil: "domcontentloaded" });
    assert(response?.ok(), "The local route returns a successful response.");
    const dialog = modal(page);
    await dialog.waitFor();
    assert.equal(await dialog.getAttribute("aria-modal"), "true");
    result.layout = await checkLayout(dialog);
    result.links = await checkLinks(dialog);
    result.mediaPresentation = await checkMediaPresentation(dialog);

    if (reducedMotion === "reduce") {
      assert(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
      assert.equal(await dialog.evaluate((element) => element.getAnimations({ subtree: true }).length), 0);
    }

    await dialog.locator(".td-hero-image img").evaluate((image) => image.decode());
    await page.waitForFunction(() => {
      const image = document.querySelector(".td-hero-image img");
      return image?.dataset.imageState === "ready" && getComputedStyle(image).opacity === "1";
    });
    await page.screenshot({ path: path.join(output, width + "-" + reducedMotion + "-hero.png"), animations: "disabled" });

    for (const { id, name } of animations) {
      if (await isOffscreen(dialog.locator("#" + id))) {
        assert.equal(requestedGifs.has(name), false, name + " is not requested while initially out of view.");
      }
    }
    result.animations = [];
    for (const animation of animations) {
      result.animations.push(await checkAnimation(dialog, animation, requestedGifs, gifResponses, reducedMotion));
      await page.screenshot({ path: path.join(output, width + "-" + reducedMotion + "-" + animation.name + ".png") });
    }
    result.posters = await checkPosters(page, dialog);

    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    result.axe = await dialog.evaluate(async (element) => (await window.axe.run(element, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })));

    await checkSections(page, dialog);
    for (const { id } of animations) {
      const media = dialog.locator("#" + id);
      if (await isOffscreen(media)) await media.locator("img.td-animated-image").waitFor({ state: "detached" });
    }
    assert.deepEqual([...requestedGifs].sort(), reducedMotion === "reduce" ? [] : animations.map(({ name }) => name).sort());
    assert.equal(await dialog.locator("video").count(), 0, "The modal contains no video players.");
    assert.deepEqual([...requestedVideos], [], "The modal makes no video requests.");
    result.mediaLayout = await checkLayout(dialog);
    assert.deepEqual(failedMedia, []);
    assert.deepEqual(pageErrors, []);
    await checkKeyboardScroll(page, dialog);

    if (width === 1440 && reducedMotion === "no-preference") {
      await checkHistory(page, dialog);
      result.history = true;
    } else {
      const close = dialog.getByRole("button", { name: "Close project", exact: true });
      if (isMobile) await close.tap();
      else await close.click();
      await waitForPath(page, galleryPath);
      await dialog.waitFor({ state: "detached" });
    }
    assert.deepEqual(result.axe, [], "Axe reported accessibility violations.");
  } finally {
    await context.close();
  }
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.TUHDOO_BROWSER_CHANNEL || "msedge", headless: true });
  const report = [];
  try {
    const reviews = [
      ...viewports.map((viewport) => [viewport, "no-preference"]),
      ...[viewports[0], viewports[4]].map((viewport) => [viewport, "reduce"]),
    ];
    for (const [viewport, reducedMotion] of reviews) {
      const result = { viewport, reducedMotion };
      const label = viewport.width + "x" + viewport.height + " " + reducedMotion;
      try {
        await review(browser, viewport, reducedMotion, result);
        console.log(label + " passed");
      } catch (error) {
        result.error = error.stack;
        console.error(label + " failed\n" + error.message);
      }
      report.push(result);
    }
  } finally {
    await browser.close();
    await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2));
    console.log("Review output saved in " + output);
  }
  assert(report.every(({ error }) => !error), "One or more modal reviews failed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
