const mediaRoot = `${process.env.PUBLIC_URL || ""}/media/tuhdoo`;

export const treeCapture = {
  src: `${mediaRoot}/tree.webp`,
  width: 1360,
  height: 820,
  alt: "The completed-task star above the lit branches of a Christmas tree, beneath the moon",
};

export const mobileCapture = {
  src: `${mediaRoot}/mobile.webp`,
  width: 780,
  height: 1688,
  alt: "Two In Progress task ornaments hanging on the tree in TUH-DOO’s mobile layout",
};

export const parallaxAnimation = {
  src: `${mediaRoot}/parallax.gif`,
  width: 592,
  height: 358,
  poster: {
    src: `${mediaRoot}/parallax.webp`,
    width: 1120,
    height: 676,
    alt: "The fireplace and tree roots at the start of the upward scroll",
  },
};

export const showcaseAnimation = {
  src: `${mediaRoot}/showcase.gif`,
  width: 1000,
  height: 290,
  poster: {
    src: `${mediaRoot}/showcase.webp`,
    width: 1200,
    height: 348,
    alt: "Three app views side by side: the Christmas tree base, its ornament-covered branches, and the completed-task star",
  },
};

export const taskAnimation = {
  src: `${mediaRoot}/workflow.gif`,
  width: 600,
  height: 360,
  poster: {
    src: `${mediaRoot}/workflow.webp`,
    width: 1120,
    height: 672,
    alt: "Gift boxes and the add-task button beside the TUH-DOO fireplace",
  },
};
