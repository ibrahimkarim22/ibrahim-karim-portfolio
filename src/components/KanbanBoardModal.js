import { useEffect, useRef, useState } from "react";
import { Modal, ModalFooter, ModalHeader } from "reactstrap";
import Copyright from "./Copyright";
import ProjectImage from "./projects/ProjectImage";
import { mobileCapture, parallaxAnimation, showcaseAnimation, taskAnimation, treeCapture } from "./projects/tuhDooMedia";

const appUrl = "https://kanbanboardtodolist.web.app/";
const repoUrl = "https://github.com/ibrahimkarim22/kanbanboard";
const sourceUrl = `${repoUrl}/blob/c0437f8a6a2df349385d3cf07465510fe55b65c6/src`;

const stages = [
  { name: "To Do", place: "At the hearth", detail: "Open a gift to add a task with a title, priority, and optional notes or label." },
  { name: "In Progress", place: "On the branches", detail: "Hang the task as an ornament. Pick it up again to reposition it or click it to edit." },
  { name: "Completed", place: "In the star", detail: "Drop the ornament on the star to turn it into a task name. Move it back down to reopen it." },
];

const engineering = [
  {
    title: "Keep the ornament under your hand",
    detail: "Pointer and keyboard dragging share the same drop logic. A fixed overlay holds the grab point as the scene scrolls, and edge scrolling lets a drag travel beyond the viewport. Drops snap to the nearest free branch spot without displacing nearby tasks. Fractional coordinates preserve placement as the tree narrows on a phone.",
    links: [["Drag handling", "components/useCardDrag.js#L221"], ["Branch placement", "components/branchPlacement.js#L146"]],
  },
  {
    title: "Let the scenery move independently",
    detail: "Passive scroll updates move the clouds and moon at different rates, with shorter travel on mobile. Snow falls on an OffscreenCanvas worker where supported and uses a regular canvas elsewhere. The ambient setting and reduced-motion preference control these effects.",
    links: [["Scroll travel", "components/useTreeTravel.js#L26"], ["Snow rendering", "components/OutdoorSnow.jsx#L77"]],
  },
  {
    title: "Bring saved boards forward",
    detail: "Guest boards stay in local storage. For signed-in users, a Firestore transaction keeps the original task lists compatible with the versioned board format, preserves unrelated account fields, and checks for stale edits.",
    links: [["Board format", "data/format.js#L47"]],
  },
];

function ExternalLink({ href, children, className }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function ProjectLinks() {
  return (
    <>
      <ExternalLink className="td-action td-action--primary" href={appUrl}>Open TUH-DOO</ExternalLink>
      <ExternalLink className="td-action" href={repoUrl}>GitHub</ExternalLink>
    </>
  );
}

function AnimatedDemo({ animation, id, children }) {
  const [animate, setAnimate] = useState(false);
  const frameRef = useRef(null);
  const { src, poster, width, height } = animation;

  useEffect(() => {
    const frame = frameRef.current;
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const visibleThreshold = 0.25;
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      if (preference?.matches) return;
      if (!entry.isIntersecting) setAnimate(false);
      else if (entry.intersectionRatio >= visibleThreshold) setAnimate(true);
    }, { threshold: [0, visibleThreshold] });

    function syncMotionPreference() {
      observer?.disconnect();
      const reduceMotion = preference?.matches;
      setAnimate(!reduceMotion && !observer);
      if (!reduceMotion) observer?.observe(frame);
    }

    syncMotionPreference();
    preference?.addEventListener?.("change", syncMotionPreference);
    return () => {
      observer?.disconnect();
      preference?.removeEventListener?.("change", syncMotionPreference);
    };
  }, []);

  return (
    <figure className="td-film">
      <div className="td-film-frame" id={id} ref={frameRef} style={{ aspectRatio: `${width} / ${height}` }}>
        <ProjectImage {...poster} />
        {animate && (
          <ProjectImage
            className="td-animated-image"
            src={src}
            alt=""
            width={width}
            height={height}
          />
        )}
      </div>
      <figcaption className="visually-hidden">{children}</figcaption>
    </figure>
  );
}

function KanbanPresentation({ closeModal }) {
  const bodyRef = useRef(null);

  function jumpTo(id) {
    const heading = bodyRef.current?.querySelector(`#${id}`);
    heading?.closest("header")?.scrollIntoView?.({ block: "start" });
    heading?.focus({ preventScroll: true });
  }

  return (
    <>
      <ModalHeader tag="div" className="kanban-modal-header td-toolbar" toggle={closeModal} closeAriaLabel="Close project">
        <span className="td-brand"><span aria-hidden="true">✦</span> TUH-DOO</span>
        <nav className="td-chapters" aria-label="Case study sections">
          <button type="button" aria-controls="td-parallax" onClick={() => jumpTo("td-parallax-title")}>Parallax</button>
          <button type="button" aria-controls="td-workflow" onClick={() => jumpTo("td-workflow-title")}>Workflow</button>
          <button type="button" aria-controls="td-engineering" onClick={() => jumpTo("td-engineering-title")}>Build</button>
        </nav>
      </ModalHeader>

      <div className="modal-body kanban-modal-main" ref={bodyRef} role="region" aria-label="TUH-DOO case study" tabIndex={0}>
        <article className="td-case-study" aria-labelledby="td-project-title">
          <section className="td-hero" aria-labelledby="td-project-title">
            <div className="td-shell td-hero-layout">
              <div className="td-hero-copy">
                <p className="td-kicker">A winter task manager</p>
                <h1 id="td-project-title">TUH-DOO</h1>
                <p className="td-hero-line">From Kanban to<br className="td-hero-break" /> a Christmas tree.</p>
                <p className="td-intro">I kept the three stages of my original Kanban board and gave each one a place in a winter scene. Start by the fire, hang work in progress on the branches, and send finished tasks up to the star.</p>
                <div className="td-hero-actions" role="group" aria-label="TUH-DOO project links"><ProjectLinks /></div>
              </div>
              <figure className="td-hero-image">
                <ProjectImage {...treeCapture} critical />
                <figcaption className="visually-hidden">The task tree under a Detroit night sky</figcaption>
              </figure>
            </div>
            <dl className="td-shell td-meta">
              <div><dt>Role</dt><dd>Design &amp; development</dd></div>
              <div><dt>Stack</dt><dd>React, JavaScript, Sass, Firebase</dd></div>
            </dl>
          </section>

          <section className="td-shell td-parallax" id="td-parallax" aria-labelledby="td-parallax-title">
            <header className="td-section-heading">
              <div><p className="td-kicker">The environment</p><h2 id="td-parallax-title" tabIndex={-1}>From hearth to sky</h2></div>
              <p>Scroll past the flickering fire and glowing tree lights. Snow falls across the skyline as the clouds and moon shift at different speeds. The completed-task star comes into view at the top.</p>
            </header>
            <AnimatedDemo animation={parallaxAnimation} id="td-parallax-media">An upward scroll from To Do at the roots to Completed under the moon.</AnimatedDemo>
          </section>

          <section className="td-workflow" id="td-workflow" aria-labelledby="td-workflow-title">
            <div className="td-shell">
              <header className="td-section-heading">
                <div><p className="td-kicker">The task workflow</p><h2 id="td-workflow-title" tabIndex={-1}>From gift to ornament to star</h2></div>
                <p>Search the tree by title, notes, or label, and filter by priority. The star expands to fit completed task names and sends down a brief candy-cane shower when a completion saves.</p>
              </header>
              <AnimatedDemo animation={showcaseAnimation} id="td-showcase-media">The showcase keeps all three stages in view as tasks move through the tree.</AnimatedDemo>
              <ol className="td-stages">
                {stages.map(({ name, place, detail }) => (
                  <li key={name}>
                    <h3>{name}</h3><p className="td-stage-place">{place}</p><p>{detail}</p>
                  </li>
                ))}
              </ol>
              <div className="td-workflow-captures">
                <AnimatedDemo animation={taskAnimation} id="td-task-media">Create “Wrap the gifts,” drag it onto a branch, then move it into the star to finish.</AnimatedDemo>
                <figure className="td-mobile-capture">
                  <ProjectImage {...mobileCapture} />
                  <figcaption className="visually-hidden">The tree adapts to a phone screen while keeping the same vertical workflow.</figcaption>
                </figure>
              </div>
            </div>
          </section>

          <section className="td-shell td-engineering" id="td-engineering" aria-labelledby="td-engineering-title">
            <header><p className="td-kicker">Engineering</p><h2 id="td-engineering-title" tabIndex={-1}>How the tree works</h2></header>
            <div className="td-engineering-list">
              {engineering.map(({ title, detail, links }) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <div>
                    <p>{detail}</p>
                    <ul className="td-source-links">
                      {links.map(([label, href]) => <li key={label}><ExternalLink href={`${sourceUrl}/${href}`}>{label}</ExternalLink></li>)}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
            <p className="td-credits"><Copyright /></p>
          </section>
        </article>
      </div>

      <ModalFooter className="kanban-modal-footer td-footer" role="group" aria-label="TUH-DOO project actions">
        <span className="td-footer-credit">Designed &amp; developed by Ibrahim Karim</span>
        <ProjectLinks />
      </ModalFooter>
    </>
  );
}

export default function KanbanBoardModal({ isOpen, closeModal }) {
  return (
    <Modal isOpen={isOpen} toggle={closeModal} fullscreen fade={false} trapFocus labelledBy="td-project-title" className="kanban-modal-main-div">
      {isOpen && <KanbanPresentation closeModal={closeModal} />}
    </Modal>
  );
}
