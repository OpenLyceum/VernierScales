/**
 * createScaleEvidenceProperty.ts
 *
 * What the scales of a challenge look like, in words, for a student who cannot see
 * them — without saying what they read.
 *
 * A sighted student takes two things from the drawing: which main marks the
 * vernier's zero lies between, and how the vernier lines close up on the main marks
 * and spread apart again. The description gives the same two. It names the marks
 * either side of zero, and says how far a few evenly spaced vernier lines are from
 * their nearest main marks. Each line stands one least count further left than the
 * one before it, so the student can work out which line coincides, and from that
 * the reading. The one line whose distance *is* the answer, line zero, is left out.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric } from "scenerystack/dot";
import { localeProperty } from "scenerystack/joist";
import { StringUtils } from "scenerystack/phetcommon";
import { formatReading } from "../../common/model/readingFormat.js";
import type { VernierScaleModel } from "../../common/model/VernierScaleModel.js";
import { misalignmentTicks, vernierLabel } from "../../common/model/vernier.js";
import { intlLocale } from "../../common/view/readingProperties.js";
import { StringManager } from "../../i18n/StringManager.js";

/** Roughly how many equal parts the described lines cut the vernier into. */
const VERNIER_PARTS = 5;

export const createScaleEvidenceProperty = (scale: VernierScaleModel): TReadOnlyProperty<string> => {
  const a11y = StringManager.getInstance().getPracticeA11yStrings().evidence;

  return new DerivedProperty(
    [
      scale.rawReadingTicksProperty,
      scale.specProperty,
      localeProperty,
      a11y.summaryStringProperty,
      a11y.lineLeftStringProperty,
      a11y.lineRightStringProperty,
      a11y.lineAlignedStringProperty,
    ],
    (rawTicks, spec, locale, summary, left, right, aligned) => {
      const { divisions, type } = spec;
      const format = (ticks: number): string => formatReading(ticks, spec, intlLocale(locale));

      const lines: string[] = [];
      const step = Math.max(1, roundSymmetric(divisions / VERNIER_PARTS));
      for (let index = step; index < divisions; index += step) {
        const misalignment = misalignmentTicks(rawTicks, index, type, divisions);
        const pattern = misalignment === 0 ? aligned : misalignment > 0 ? right : left;
        lines.push(
          StringUtils.fillIn(pattern, {
            index: vernierLabel(index, type, divisions),
            distance: format(Math.abs(misalignment)),
          }),
        );
      }

      const mainMark = Math.floor(rawTicks / divisions) * divisions;
      return StringUtils.fillIn(summary, {
        lower: format(mainMark),
        upper: format(mainMark + divisions),
        lines: lines.join("; "),
      });
    },
  );
};
