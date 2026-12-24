/**
 * CaliperModel.test.ts
 *
 * The caliper's part has four dimensions, and only moving the jaws may change one:
 * not looking at another, not changing the scale, and not snapping.
 */

import { describe, expect, it } from "vitest";
import { CaliperModel, MeasurementMode } from "../src/caliper/model/CaliperModel.js";
import { INCH_128, INCH_THOU, METRIC_FIFTIETH, METRIC_TENTH } from "../src/common/model/VernierScaleSpec.js";

describe("the part's dimensions", () => {
  it("are each kept when another is measured", () => {
    const model = new CaliperModel();
    model.measurementModeProperty.value = MeasurementMode.DEPTH;
    expect(model.scale.measurementProperty.value).toBe(31.45);
    model.scale.setMeasurement(40);
    model.measurementModeProperty.value = MeasurementMode.OUTSIDE;
    expect(model.scale.measurementProperty.value).toBe(23.14);
    model.measurementModeProperty.value = MeasurementMode.DEPTH;
    expect(model.scale.measurementProperty.value).toBe(40);
  });

  it("are not altered by looking at them with snapping on", () => {
    const model = new CaliperModel();
    model.scale.specProperty.value = METRIC_TENTH;
    model.snapToReadableProperty.value = true;
    model.measurementModeProperty.value = MeasurementMode.DEPTH;
    expect(model.scale.readingErrorProperty.value).toBeCloseTo(0, 9);
    expect(model.activeDimension).toBe(31.45);

    model.measurementModeProperty.value = MeasurementMode.OUTSIDE;
    model.snapToReadableProperty.value = false;
    model.measurementModeProperty.value = MeasurementMode.DEPTH;
    expect(model.scale.measurementProperty.value).toBe(31.45);
  });
});

describe("travel", () => {
  it("is the same on every scale, so a full-scale part still fits after a change", () => {
    const model = new CaliperModel();
    for (const from of [INCH_THOU, INCH_128, METRIC_FIFTIETH]) {
      model.scale.specProperty.value = from;
      model.scale.setMeasurement(model.scale.measurementRangeProperty.value);
      for (const to of model.availableSpecs) {
        model.scale.specProperty.value = to;
        const fullScale = model.scale.measurementProperty.value;
        expect(fullScale).toBeCloseTo(model.scale.measurementRangeProperty.value, 9);
        model.scale.stepByLeastCount(1);
        expect(model.scale.measurementProperty.value).toBeCloseTo(fullScale, 9);
      }
    }
  });
});

describe("reset", () => {
  it("restores the jaws, the scale, snapping and every dimension", () => {
    const model = new CaliperModel();
    model.scale.setMeasurement(50);
    model.measurementModeProperty.value = MeasurementMode.STEP;
    model.scale.setMeasurement(60);
    model.scale.specProperty.value = INCH_128;
    model.snapToReadableProperty.value = true;

    model.reset();

    expect(model.measurementModeProperty.value).toBe(MeasurementMode.OUTSIDE);
    expect(model.scale.specProperty.value).toBe(METRIC_FIFTIETH);
    expect(model.snapToReadableProperty.value).toBe(false);
    expect(model.scale.measurementProperty.value).toBe(23.14);
    model.measurementModeProperty.value = MeasurementMode.STEP;
    expect(model.scale.measurementProperty.value).toBe(8.72);
  });
});
