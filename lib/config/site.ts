/**
 * Everything you might want to rename or point elsewhere lives in this file.
 */
export const site = {
  name: "Draw Guild",
  url: "https://drawguild.com",
  motto: "Everybody deserves a right on being creative.",
  description:
    "A free, open-source school of drawing and painting. Learn the fundamentals by doing them: lines, form, perspective, light. No paywall, no ads, no tracking.",
  repo: {
    owner: "CoderGnarw",
    name: "drawguild",
    branch: "main",
  },
} as const;

/** Rename the tutor here. The change shows up everywhere in the interface. */
export const tutor = {
  name: "Inkwell",
  role: "Your drawing tutor",
} as const;

export const repoUrl = `https://github.com/${site.repo.owner}/${site.repo.name}`;
