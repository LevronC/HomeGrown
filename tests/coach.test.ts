import { describe, expect, it } from "vitest";
import { searchPortfolio } from "@/components/explore/coach";

describe("recruiter searches", () => {
  it("keeps acronyms distinct from fragments of other words", () => {
    const matches = searchPortfolio("AI").map((item) => item.title);
    expect(matches).toContain("AdventHealth");
    expect(matches).not.toContain("Airtel Uganda");
    expect(searchPortfolio("SQL").map((item) => item.quick)).toContain(
      "gripper",
    );
  });

  it("answers common recruiter queries on both surfaces", () => {
    for (const [query, quick, stadium] of [
      ["what has Levi built?", "gripper", "projects/gripper"],
      ["GPA", "about", "about"],
      ["Graduation", "about", "about"],
      ["AI/ML", "contact", "contact"],
      ["Summer 2027", "contact", "contact"],
      ["AWS", "skills", "skills"],
      ["prisma", "mukwano", "projects/mukwano"],
      ["resume", "resume", "resume"],
      ["résumé", "resume", "resume"],
    ])
      expect(searchPortfolio(query), query).toContainEqual(
        expect.objectContaining({ quick, stadium }),
      );
    expect(searchPortfolio("unknown tool")).toHaveLength(0);
  });
});
