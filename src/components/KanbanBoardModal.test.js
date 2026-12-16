import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import KanbanBoardModal from "./KanbanBoardModal";
import { parallaxAnimation, showcaseAnimation, taskAnimation } from "./projects/tuhDooMedia";

const openProject = () => render(<KanbanBoardModal isOpen closeModal={jest.fn()} />);
const originalObserver = window.IntersectionObserver;
const originalMatchMedia = window.matchMedia;
const gif = (animation) => document.querySelector(`img[src="${animation.src}"]`);
const demos = [
  ["td-parallax-media", parallaxAnimation],
  ["td-showcase-media", showcaseAnimation],
  ["td-task-media", taskAnimation],
];

afterEach(() => {
  window.IntersectionObserver = originalObserver;
  window.matchMedia = originalMatchMedia;
});

function mockDemoVisibility() {
  const observers = new Map();
  window.IntersectionObserver = jest.fn((callback) => {
    let frameId;
    return {
      observe: (frame) => {
        frameId = frame.id;
        observers.set(frameId, callback);
      },
      disconnect: () => observers.delete(frameId),
    };
  });
  return {
    observers,
    show: (id, intersectionRatio) => act(() => observers.get(id)([{ intersectionRatio, isIntersecting: intersectionRatio > 0 }])),
  };
}

it("names the fullscreen dialog and exposes the app's current stages within a scrollable case study", () => {
  openProject();
  expect(screen.getByRole("dialog", { name: "TUH-DOO" })).toHaveAttribute("aria-modal", "true");
  expect(screen.getByRole("region", { name: "TUH-DOO case study" })).toHaveAttribute("tabindex", "0");
  const workflow = screen.getByRole("region", { name: "From gift to ornament to star" });
  expect(within(workflow).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
    "To Do", "In Progress", "Completed",
  ]);
});

it("provides project links and points engineering links at the source revision", () => {
  openProject();
  for (const label of ["TUH-DOO project links", "TUH-DOO project actions"]) {
    const links = within(screen.getByRole("group", { name: label }));
    expect(links.getByRole("link", { name: /Open TUH-DOO/ })).toHaveAttribute("href", "https://kanbanboardtodolist.web.app/");
    expect(links.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/ibrahimkarim22/kanbanboard");
  }
  expect(screen.getByRole("link", { name: /Drag handling/ }).getAttribute("href")).toMatch(/\/blob\/[0-9a-f]{40}\/src\/components\/useCardDrag\.js#L221$/);
  screen.getAllByRole("link").forEach((link) => {
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});

it.each([
  ["Parallax", "From hearth to sky"],
  ["Workflow", "From gift to ornament to star"],
  ["Build", "How the tree works"],
])("focuses the %s heading without creating a browser-history entry", async (label, heading) => {
  openProject();
  const before = window.location.href;
  await userEvent.setup().click(screen.getByRole("button", { name: label }));
  expect(screen.getByRole("heading", { name: heading })).toHaveFocus();
  expect(window.location.href).toBe(before);
});

it.each(demos)("plays %s in view without playback controls", (id, animation) => {
  const { show } = mockDemoVisibility();
  openProject();
  const frame = document.getElementById(id);
  expect(within(frame).queryByRole("button")).not.toBeInTheDocument();
  expect(gif(animation)).not.toBeInTheDocument();
  show(id, 0.1);
  expect(gif(animation)).not.toBeInTheDocument();
  show(id, 0.5);
  expect(gif(animation)).toBeInTheDocument();
  show(id, 0);
  expect(gif(animation)).not.toBeInTheDocument();
  expect(within(frame).getByRole("img", { name: animation.poster.alt })).toBeInTheDocument();
});

it("uses still images while reduced motion is enabled, including when the preference changes", () => {
  const { observers, show } = mockDemoVisibility();
  const preference = new EventTarget();
  preference.matches = true;
  window.matchMedia = () => preference;
  openProject();
  expect(observers.size).toBe(0);
  demos.forEach(([, animation]) => expect(gif(animation)).not.toBeInTheDocument());
  act(() => {
    preference.matches = false;
    preference.dispatchEvent(new Event("change"));
  });
  demos.forEach(([id, animation]) => {
    show(id, 1);
    expect(gif(animation)).toBeInTheDocument();
  });
  act(() => {
    preference.matches = true;
    preference.dispatchEvent(new Event("change"));
  });
  expect(observers.size).toBe(0);
  demos.forEach(([, animation]) => {
    expect(gif(animation)).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: animation.poster.alt })).toBeInTheDocument();
  });
});

it("retains both the existing close button and Escape behavior", async () => {
  const closeModal = jest.fn();
  render(<KanbanBoardModal isOpen closeModal={closeModal} />);
  await userEvent.setup().click(screen.getByRole("button", { name: "Close project" }));
  fireEvent.keyUp(screen.getByRole("dialog"), { key: "Escape", keyCode: 27 });
  expect(closeModal).toHaveBeenCalledTimes(2);
});

it("contains focus, restores the opener, and resets playback on reopening", async () => {
  const { show } = mockDemoVisibility();
  const project = (isOpen) => <><button>Open project</button><KanbanBoardModal isOpen={isOpen} closeModal={jest.fn()} /></>;
  const { rerender } = render(project(false));
  const opener = screen.getByRole("button", { name: "Open project", exact: true });
  opener.focus();
  rerender(project(true));
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
  show("td-task-media", 1);
  expect(gif(taskAnimation)).toBeInTheDocument();
  const first = screen.getByRole("button", { name: "Parallax", exact: true });
  const last = within(screen.getByRole("group", { name: "TUH-DOO project actions" })).getByRole("link", { name: /GitHub/ });
  last.focus();
  fireEvent.keyDown(last, { key: "Tab", keyCode: 9, which: 9 });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: "Tab", keyCode: 9, which: 9, shiftKey: true });
  expect(last).toHaveFocus();
  rerender(project(false));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(opener).toHaveFocus();
  rerender(project(true));
  expect(gif(taskAnimation)).not.toBeInTheDocument();
});
