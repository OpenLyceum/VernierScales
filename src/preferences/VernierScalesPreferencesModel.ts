/**
 * VernierScalesPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in vernierScalesQueryParameters, and is the
 * single source of truth for the display default it controls.
 *
 * Preferences are not touched by the screens' Reset All buttons. An option that
 * also has a checkbox on a screen (the true value, the coincident-line guide) is
 * therefore not bound to that checkbox: the screen makes its own
 * ScreenDisplayProperty from the preference and resets that.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import VernierScalesNamespace from "../VernierScalesNamespace.js";
import vernierScalesQueryParameters from "./vernierScalesQueryParameters.js";

export class VernierScalesPreferencesModel {
  /** Whether the magnified view starts visible; initial value from `startMagnified`. */
  public readonly startMagnifiedProperty: BooleanProperty;

  /** Whether the true value is revealed; initial value from `showTrueValue`. */
  public readonly showTrueValueProperty: BooleanProperty;

  /** Whether the coincident-line guide is drawn; initial value from `showCoincidenceMarker`. */
  public readonly showCoincidenceMarkerProperty: BooleanProperty;

  /**
   * Whether the Vernier Principle screen shows the geometry radio buttons;
   * initial value from `showVernierGeometry`. When false, the screen stays on
   * the direct vernier only.
   */
  public readonly showVernierGeometryProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.startMagnifiedProperty = new BooleanProperty(
      vernierScalesQueryParameters.startMagnified,
      tandem ? { tandem: tandem.createTandem("startMagnifiedProperty") } : undefined,
    );
    this.showTrueValueProperty = new BooleanProperty(
      vernierScalesQueryParameters.showTrueValue,
      tandem ? { tandem: tandem.createTandem("showTrueValueProperty") } : undefined,
    );
    this.showCoincidenceMarkerProperty = new BooleanProperty(
      vernierScalesQueryParameters.showCoincidenceMarker,
      tandem ? { tandem: tandem.createTandem("showCoincidenceMarkerProperty") } : undefined,
    );
    this.showVernierGeometryProperty = new BooleanProperty(
      vernierScalesQueryParameters.showVernierGeometry,
      tandem ? { tandem: tandem.createTandem("showVernierGeometryProperty") } : undefined,
    );
  }
}

VernierScalesNamespace.register("VernierScalesPreferencesModel", VernierScalesPreferencesModel);
