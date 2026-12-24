/**
 * ScreenDisplayProperty.ts
 *
 * A display option with a checkbox on the screen *and* a default in Preferences,
 * such as "Show true value".
 *
 * Each screen gets its own, so that ticking the box on one screen does not tick it
 * on another and the screen's Reset All can restore it. It starts at the
 * preference, follows the preference when that is changed in the dialog, and
 * resets to whatever the preference says now.
 */

import { BooleanProperty, type TReadOnlyProperty } from "scenerystack/axon";

export class ScreenDisplayProperty extends BooleanProperty {
  private readonly preferenceProperty: TReadOnlyProperty<boolean>;

  public constructor(preferenceProperty: TReadOnlyProperty<boolean>) {
    super(preferenceProperty.value);
    this.preferenceProperty = preferenceProperty;

    // Both live as long as the sim, so there is nothing to unlink.
    preferenceProperty.lazyLink((value) => {
      this.value = value;
    });
  }

  /** Back to the current preference, not to the value the sim started with. */
  public override reset(): void {
    this.value = this.preferenceProperty.value;
  }
}
