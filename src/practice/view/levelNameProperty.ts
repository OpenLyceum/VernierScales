/**
 * levelNameProperty.ts
 *
 * The localized name of each practice level, for the level buttons and for the
 * screen summary that lists them.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";
import { PracticeLevel } from "../model/PracticeModel.js";

export const levelNameProperty = (level: PracticeLevel): TReadOnlyProperty<string> => {
  const names = StringManager.getInstance().getPracticeStrings().levels;
  switch (level) {
    case PracticeLevel.METRIC:
      return names.metricStringProperty;
    case PracticeLevel.IMPERIAL:
      return names.imperialStringProperty;
    case PracticeLevel.ZERO_ERROR:
      return names.zeroErrorStringProperty;
    default:
      throw new Error(`Unhandled PracticeLevel: ${level}`);
  }
};
