import { describe, expect, it } from "vitest";

import {
  DEFAULT_DEMO_RUBRIC,
  DEMO_CRITERION_KEYS,
  DEMO_KEY_MAX_ANY,
  DEMO_RUBRICS,
  demoCriterionLabel,
  resolveDemoRubric,
} from "./demo-rubrics";
import { calculateDemoTotal, distributeScores, splitDemoTotal } from "./presentation-evaluation";

describe("demo rubrics", () => {
  it("should give every course a 5-point rubric", () => {
    for (const rubric of Object.values(DEMO_RUBRICS)) {
      const sum = DEMO_CRITERION_KEYS.reduce((acc, k) => acc + rubric.maxScores[k], 0);
      expect(sum, rubric.code).toBeCloseTo(5, 10);
    }
  });

  it("should match the LMS configuration read on 2026-12-28", () => {
    expect(DEMO_RUBRICS.CSA.maxScores.problem_solving).toBe(0.75);
    expect(DEMO_RUBRICS.CSA.maxScores.computer_skills).toBe(0.75);
    expect(DEMO_RUBRICS.CSI.maxScores.problem_solving).toBe(1);
    expect(DEMO_RUBRICS.JSI.maxScores.computational_thinking).toBe(1.75);
    expect(DEMO_RUBRICS.SI.maxScores.computational_thinking).toBe(2.5);
    expect(DEMO_RUBRICS.PTB.kind).toBe("hackathon");
    expect(DEMO_RUBRICS.CSB.kind).toBe("hackathon");
  });

  it("should resolve by course code, then class code prefix, then course name", () => {
    expect(resolveDemoRubric({ courseCode: "csa" }).code).toBe("CSA");
    expect(resolveDemoRubric({ classCode: "CSI04" }).code).toBe("CSI");
    expect(resolveDemoRubric({ classCode: "BH-C4K-PTB36-ONL-HB" }).code).toBe("PTB");
    expect(resolveDemoRubric({ classCode: "ONL-CSA29" }).code).toBe("CSA");
    expect(resolveDemoRubric({ classCode: "DEMO", courseName: "Computer Science Basic" }).code).toBe("CSB");
    expect(resolveDemoRubric({ courseName: "Web Developer Intensive" }).code).toBe("JSI");
    expect(resolveDemoRubric({ courseName: "App Producer Advanced" }).code).toBe("PTA");
    expect(resolveDemoRubric({ courseName: "Scratch Creator Intensive" }).code).toBe("SI");
  });

  it("should fall back to the CSI rubric for an unknown course", () => {
    expect(resolveDemoRubric({ courseName: "AI For Learning For Kids" })).toBe(DEFAULT_DEMO_RUBRIC);
    expect(resolveDemoRubric({})).toBe(DEFAULT_DEMO_RUBRIC);
  });

  it("should label criteria with the course maximum like the LMS does", () => {
    expect(demoCriterionLabel(DEMO_RUBRICS.CSA, "problem_solving")).toBe("Giải quyết vấn đề (0.75 điểm)");
  });

  it("should take the largest maximum of any course for course-agnostic reads", () => {
    expect(DEMO_KEY_MAX_ANY.computational_thinking).toBe(2.5);
    expect(DEMO_KEY_MAX_ANY.computer_skills).toBe(1);
  });
});

describe("splitting demo points by course rubric", () => {
  it("should keep the historic CSI split", () => {
    const d = distributeScores(7.0);
    expect(d).toMatchObject({
      knowledge_score: 3.5,
      computational_thinking: 1.4,
      creative_thinking: 0.4,
      communication: 0.7,
      problem_solving: 0.7,
      computer_skills: 0.3,
      demo_total: 3.5,
      total: 7,
    });
  });

  it("should never exceed a course maximum and add up to the demo total", () => {
    for (const rubric of Object.values(DEMO_RUBRICS)) {
      for (const total of [6, 7, 8.5, 10]) {
        const d = distributeScores(total, rubric);
        for (const k of DEMO_CRITERION_KEYS) {
          expect(d[k], `${rubric.code} ${k}`).toBeLessThanOrEqual(rubric.maxScores[k]);
        }
        expect(d.demo_total).toBe(calculateDemoTotal(d));
      }
    }
  });

  it("should give full marks on every criterion at 10 points", () => {
    const d = distributeScores(10, DEMO_RUBRICS.CSA);
    expect(d.problem_solving).toBe(0.75);
    expect(d.computer_skills).toBe(0.75);
    expect(d.demo_total).toBe(5);
  });

  it("should split a Hackathon score back into the five criteria", () => {
    const parts = splitDemoTotal(4, DEMO_RUBRICS.PTB);
    expect(calculateDemoTotal(parts)).toBe(4);
  });
});
