/**
 * descriptions.test.ts
 *
 * The text a screen-reader user works from has to agree with the scales, and on the
 * Practice screen it has to be enough to work out the reading without stating it.
 */

import { BooleanProperty, NumberProperty, type TReadOnlyProperty } from "scenerystack/axon";
import type { Node } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import { CaliperModel } from "../src/caliper/model/CaliperModel.js";
import { CaliperScreenSummaryContent } from "../src/caliper/view/CaliperScreenSummaryContent.js";
import { VernierScaleModel } from "../src/common/model/VernierScaleModel.js";
import { INCH_128, METRIC_FIFTIETH, METRIC_TWENTIETH } from "../src/common/model/VernierScaleSpec.js";
import { misalignmentTicks, VernierType, wrapDegrees } from "../src/common/model/vernier.js";
import { ScreenDisplayProperty } from "../src/common/view/ScreenDisplayProperty.js";
import { VernierScaleNode, WindowAnchor } from "../src/common/view/VernierScaleNode.js";
import { PracticeModel } from "../src/practice/model/PracticeModel.js";
import { createScaleEvidenceProperty } from "../src/practice/view/createScaleEvidenceProperty.js";
import { PracticeScreenSummaryContent } from "../src/practice/view/PracticeScreenSummaryContent.js";

/** All the text a summary puts in the accessible page. */
const textOf = (node: Node): string =>
  node
    .getSubtreeNodes()
    .flatMap((child) => [child.innerContent, child.accessibleParagraph])
    .map((content) => (typeof content === "string" ? content : (content as TReadOnlyProperty<string> | null)?.value))
    .join("\n")
    // Pattern strings wrap the numbers they fill in with invisible direction marks.
    .replace(/[\u202a-\u202e]/g, "");

describe("the caliper summary", () => {
  it("gives the measurement directly when the caliper is true", () => {
    const text = textOf(new CaliperScreenSummaryContent(new CaliperModel()));
    expect(text).toContain("The main scale reads past 23.00 mm, vernier line 7 coincides");
    expect(text).toContain("the measurement is 23.14 mm.");
    expect(text).not.toContain("zero error is");
  });

  it("separates the scale reading from the corrected measurement when it is not", () => {
    const model = new CaliperModel();
    model.scale.specProperty.value = INCH_128;
    model.scale.zeroErrorTicksProperty.value = 3;
    const text = textOf(new CaliperScreenSummaryContent(model));
    expect(text).toContain("past 15/16 in and vernier line 0 coincides, so the scale reads 15/16 in.");
    expect(text).toContain("The zero error is +3/128 in, so the corrected measurement is 117/128 in.");
  });
});

describe("the practice summary", () => {
  it("lists only the levels on offer", () => {
    const model = new PracticeModel();
    expect(textOf(new PracticeScreenSummaryContent(model, [2]))).toContain("Available: Imperial.");
    expect(textOf(new PracticeScreenSummaryContent(model, [1, 3]))).toContain("Available: Metric, With zero error.");
  });
});

describe("the evidence for a challenge", () => {
  it("names the marks around zero and how far lines are from theirs, but not the reading", () => {
    const text = createScaleEvidenceProperty(new VernierScaleModel(METRIC_FIFTIETH, 23.26)).value;
    expect(text).toContain("at or past the 23.00 mm mark on the main scale, and before the 24.00 mm mark");
    // Line 13 coincides, so each line is short of it, or past it, by its distance in lines.
    expect(text).toContain("line 10 is 0.06 mm to the right");
    expect(text).toContain("line 20 is 0.14 mm to the left");
    expect(text).not.toContain("23.26");
    expect(text).not.toContain("line 0 ");
  });

  it("says when a line is in line", () => {
    expect(createScaleEvidenceProperty(new VernierScaleModel(METRIC_TWENTIETH, 10.4)).value).toContain(
      "line 8 is in line",
    );
  });
});

describe("misalignmentTicks", () => {
  it("is zero at the coincident line and one least count more or less at its neighbours", () => {
    for (const type of [VernierType.DIRECT, VernierType.EXTENDED]) {
      expect(misalignmentTicks(47, 7, type, 20)).toBeCloseTo(0, 9);
      expect(misalignmentTicks(47, 6, type, 20)).toBeCloseTo(1, 9);
      expect(misalignmentTicks(47, 8, type, 20)).toBeCloseTo(-1, 9);
    }
  });
});

describe("the magnified view", () => {
  it("is centred on the coincident line only when it is given no offset", () => {
    const model = new VernierScaleModel(METRIC_FIFTIETH, 23.26);
    const coincidentX = (coincidenceOffsetProperty: NumberProperty | null): number | undefined =>
      new VernierScaleNode(model, {
        viewWidth: 600,
        windowMainDivisions: 6,
        anchor: WindowAnchor.COINCIDENCE,
        coincidenceOffsetProperty,
      })["coincidenceMarkerPath"].shape?.bounds.minX;
    expect(coincidentX(null)).toBeCloseTo(300, 6);
    expect(coincidentX(new NumberProperty(1.5))).toBeCloseTo(150, 6);
    expect(coincidentX(new NumberProperty(-2))).toBeCloseTo(500, 6);
  });
});

describe("wrapDegrees", () => {
  it("continues a dial through zero in both directions", () => {
    expect([355, 360, 365, -5].map(wrapDegrees)).toEqual([355, 0, 5, 355]);
  });
});

describe("ScreenDisplayProperty", () => {
  it("resets to the preference without changing it, and follows it", () => {
    const preference = new BooleanProperty(false);
    const property = new ScreenDisplayProperty(preference);
    property.value = true;
    expect(preference.value).toBe(false);
    property.reset();
    expect(property.value).toBe(false);
    preference.value = true;
    expect(property.value).toBe(true);
  });
});
