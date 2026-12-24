/**
 * StringManager.ts
 *
 * Centralizes all localized string access for the simulation.
 *
 * Strings are loaded from JSON files per locale and wrapped in reactive
 * Property objects by SceneryStack. When the user switches language in the
 * Preferences dialog, all StringProperties update automatically.
 *
 * ── How to add a locale ───────────────────────────────────────────────────────
 * 1. Create src/i18n/strings_XX.json with the same keys as strings_en.json
 * 2. Import it below and add `XX: stringsXX` to the locale map
 * 3. Add "XX" to `availableLocales` in src/init.ts
 *
 * ── How to add a string ───────────────────────────────────────────────────────
 * 1. Add the key + English value to strings_en.json
 * 2. Add the same key + translated value to ALL other locale files
 *    (TypeScript will show an error here if any locale is missing a key)
 * 3. Expose the new StringProperty via a new getter method below
 */

import type { ReadOnlyProperty } from "scenerystack/axon";
import { LocalizedString } from "scenerystack/chipper";
import stringsEn from "./strings_en.json";
import stringsEs from "./strings_es.json";
import stringsFr from "./strings_fr.json";

// ── Compile-time key-parity check ─────────────────────────────────────────────
// English is the canonical shape; every other locale must match it exactly.
// TypeScript errors here if any locale file is missing (or adds) a key relative to
// English. Add one `satisfies` line per new locale so the check stays exhaustive.
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsFr satisfies typeof stringsEn);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEn satisfies typeof stringsFr);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEs satisfies typeof stringsEn);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEn satisfies typeof stringsEs);

// ── Build the reactive string property tree ───────────────────────────────────
const stringProperties = LocalizedString.getNestedStringProperties({
  en: stringsEn,
  fr: stringsFr,
  es: stringsEs,
});

/**
 * StringManager is a singleton that provides typed access to all localized
 * strings. Use `StringManager.getInstance()` everywhere — never construct it
 * directly.
 */
export class StringManager {
  private static instance: StringManager | null = null;

  private constructor() {
    // Private — obtain via getInstance()
  }

  public static getInstance(): StringManager {
    if (StringManager.instance === null) {
      StringManager.instance = new StringManager();
    }
    return StringManager.instance;
  }

  /**
   * The simulation title shown in the navigation bar and browser tab.
   * Updates automatically when the locale changes.
   */
  public getTitleStringProperty(): ReadOnlyProperty<string> {
    return stringProperties.titleStringProperty;
  }

  /**
   * Screen name StringProperties used when constructing Screen instances.
   * Each property updates automatically when the locale changes.
   */
  public getScreenNames(): {
    readonly principleStringProperty: ReadOnlyProperty<string>;
    readonly caliperStringProperty: ReadOnlyProperty<string>;
    readonly instrumentsStringProperty: ReadOnlyProperty<string>;
    readonly practiceStringProperty: ReadOnlyProperty<string>;
  } {
    return {
      principleStringProperty: stringProperties.screens.principleStringProperty,
      caliperStringProperty: stringProperties.screens.caliperStringProperty,
      instrumentsStringProperty: stringProperties.screens.instrumentsStringProperty,
      practiceStringProperty: stringProperties.screens.practiceStringProperty,
    };
  }

  /** Strings shared by every screen: readouts, scale names, vernier-type names. */
  public getCommonStrings() {
    return stringProperties.common;
  }

  /** Labels for the shared vernier section of the keyboard-help dialog. */
  public getKeyboardHelpStrings() {
    return stringProperties.keyboardHelp;
  }

  /** Visible strings for the Vernier Principle screen. */
  public getPrincipleStrings() {
    return stringProperties.principle;
  }

  /** Visible strings for the Caliper screen. */
  public getCaliperStrings() {
    return stringProperties.caliper;
  }

  /** Visible strings for the Instruments screen. */
  public getInstrumentsStrings() {
    return stringProperties.instruments;
  }

  /** Visible strings for the Practice screen. */
  public getPracticeStrings() {
    return stringProperties.practice;
  }

  /** Accessibility strings shared by every screen with a movable vernier. */
  public getCommonA11yStrings() {
    return stringProperties.a11y.common;
  }

  /** Accessibility strings for the Vernier Principle screen. */
  public getVernierPrincipleA11yStrings() {
    return stringProperties.a11y.principle;
  }

  /** Accessibility strings for the Caliper screen. */
  public getCaliperA11yStrings() {
    return stringProperties.a11y.caliper;
  }

  /** Accessibility strings for the Instruments screen. */
  public getInstrumentsA11yStrings() {
    return stringProperties.a11y.instruments;
  }

  /** Accessibility strings for the Practice screen. */
  public getPracticeA11yStrings() {
    return stringProperties.a11y.practice;
  }

  /** Accessibility strings for every screen, one group per screen key. */
  public getA11yStrings() {
    return stringProperties.a11y;
  }

  /**
   * Simulation-specific preference labels shown in Preferences → Simulation.
   */
  public getPreferences() {
    return stringProperties.preferences;
  }
}
