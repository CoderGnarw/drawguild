import type { ReactNode } from "react";
import { basics } from "./basics";
import { subjects } from "./subjects";
import { tools } from "./tools";

/** Every diagram lessons and quizzes can use, by name. */
export const diagrams = { ...basics, ...subjects, ...tools };
export type DiagramName = keyof typeof diagrams;
export const diagramNames = Object.keys(diagrams) as DiagramName[];

export function Diagram({ name }: { name: string }) {
  const Component = diagrams[name as DiagramName];
  if (!Component) throw new Error(`Unknown diagram "${name}". Known: ${diagramNames.join(", ")}`);
  return <Component />;
}

/** A diagram with a caption, as used in lesson MDX: <Fig name="box-faces">Caption.</Fig> */
export function Fig({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <figure className="not-prose my-7">
      <div className="sheet dia-scroll p-3 sm:p-5">
        <Diagram name={name} />
      </div>
      {children && <figcaption className="mt-2 text-[0.95rem] text-soft [&>p]:max-w-none">{children}</figcaption>}
    </figure>
  );
}
