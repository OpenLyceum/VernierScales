/**
 * describeAsSlider.ts
 *
 * Presents a draggable jaw or scale to assistive technology as what it is: a
 * slider with a value. A focusable `div` with only a name gives a screen-reader
 * user no sign that an arrow key did anything; as a slider, its value text is
 * spoken after every step, and the screen reader itself drops the stale ones while
 * a key is held down.
 *
 * The value is given as the reading *and* the coincident line, because which line
 * coincides is the thing a sighted user sees change.
 */

import { Multilink, PatternStringProperty } from "scenerystack/axon";
import { roundSymmetric } from "scenerystack/dot";
import type { Node } from "scenerystack/scenery";
import { StringManager } from "../../i18n/StringManager.js";
import type { VernierScaleModel } from "../model/VernierScaleModel.js";
import { canonicalToTicks } from "../model/VernierScaleSpec.js";
import { createCoincidentNumberProperty, createReadingStringProperty } from "./readingProperties.js";

/** Give `node`, the focusable drag target, the role and live value of a slider. */
export const describeAsSlider = (node: Node, model: VernierScaleModel): void => {
  const a11y = StringManager.getInstance().getCommonA11yStrings();

  const values = {
    raw: createReadingStringProperty(model.rawReadingTicksProperty, model.specProperty),
    reading: createReadingStringProperty(model.readingTicksProperty, model.specProperty),
    index: createCoincidentNumberProperty(model.vernierLabelReadProperty, model.specProperty),
  };
  const valueText = new PatternStringProperty(a11y.sliderValueStringProperty, values);
  const valueTextWithZeroError = new PatternStringProperty(a11y.sliderValueWithZeroErrorStringProperty, values);

  // A slider takes its name from a label, not, as a plain element does, from its text.
  node.accessibleNameBehavior = (_node, options, accessibleName) => {
    options.ariaLabel = accessibleName;
    return options;
  };
  node.ariaRole = "slider";
  node.setPDOMAttribute("aria-orientation", "horizontal");
  node.setPDOMAttribute("aria-valuemin", 0);

  // The numeric value is in least counts, which is what one arrow key moves; the
  // value text is what gets spoken.
  Multilink.multilink([model.measurementRangeProperty, model.specProperty], (range, spec) => {
    node.setPDOMAttribute("aria-valuemax", roundSymmetric(canonicalToTicks(spec, range)));
  });
  Multilink.multilink(
    [model.readingTicksProperty, model.zeroErrorTicksProperty, valueText, valueTextWithZeroError],
    (readingTicks, zeroErrorTicks, text, textWithZeroError) => {
      node.setPDOMAttribute("aria-valuenow", readingTicks);
      node.setPDOMAttribute("aria-valuetext", zeroErrorTicks === 0 ? text : textWithZeroError);
    },
  );
};
