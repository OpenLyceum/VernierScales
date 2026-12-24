/**
 * readingFormat.ts
 *
 * Turns a reading in ticks into the text a user sees, in whichever of the three
 * notations the instrument uses.
 *
 * Decimal readings are formatted with `Intl.NumberFormat` rather than
 * `Number.toFixed`, because the decimal separator is not a point everywhere:
 * the French and Spanish builds of this sim must show `23,14 mm`, and a reading
 * is the one number in the sim a user is explicitly being taught to transcribe.
 * Fractional and angular readings need no such care — `1 37/128` and `47° 25′`
 * are written the same way in every locale this sim ships.
 */

import { roundSymmetric } from "scenerystack/dot";
import { formatFractionalInch, parseFractionalInch } from "./inchFraction.js";
import { fromTicks, leastCount, ReadingFormat, ScaleQuantity, type VernierScaleSpec } from "./VernierScaleSpec.js";

/** Arcminutes in a degree. */
const ARCMINUTES_PER_DEGREE = 60;

/**
 * The unit symbol for a scale. Not localized: `mm`, `in` and `°` are the SI and
 * conventional symbols and are left untranslated by design, matching how the
 * rest of the OpenLyceum fleet renders units.
 */
export const unitSymbol = (spec: VernierScaleSpec): string => {
  switch (spec.quantity) {
    case ScaleQuantity.LENGTH_MM:
      return "mm";
    case ScaleQuantity.LENGTH_IN:
      return "in";
    case ScaleQuantity.ANGLE_DEG:
      return "°";
  }
};

/**
 * Format a decimal number for display, honouring the locale's decimal separator.
 *
 * `Intl.NumberFormat` is constructed per call rather than cached: readings change
 * on every drag frame but there are only a handful of live readouts, and caching
 * would have to be keyed on both locale and digit count.
 *
 * The default `signDisplay` drops the sign of anything that rounds to zero, so
 * floating-point noise never shows as `-0.00`. Pass `"exceptZero"` for a quantity
 * whose direction matters, to mark positive values too.
 */
export const formatDecimal = (
  value: number,
  decimalPlaces: number,
  locale: string,
  signDisplay: "negative" | "exceptZero" = "negative",
): string =>
  new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
    signDisplay,
    useGrouping: false,
  }).format(value);

/**
 * Format an angle as whole degrees and arcminutes, e.g. `47° 25′`.
 *
 * A bevel protractor's least count is 5′, so the arcminute part is always a
 * multiple of five and never needs a fractional component.
 * @internal Exported for unit tests; not part of the application API.
 */
export const formatAngular = (ticks: number, spec: VernierScaleSpec): string => {
  const totalArcminutes = roundSymmetric(ticks * leastCount(spec) * ARCMINUTES_PER_DEGREE);
  const degrees = Math.floor(Math.abs(totalArcminutes) / ARCMINUTES_PER_DEGREE);
  const arcminutes = Math.abs(totalArcminutes) % ARCMINUTES_PER_DEGREE;
  const sign = totalArcminutes < 0 ? "-" : "";
  return `${sign}${degrees}° ${arcminutes}′`;
};

/**
 * The reading as a bare number, without a unit symbol — the caller appends one
 * so that pattern strings stay in the i18n layer.
 */
const formatReadingValue = (ticks: number, spec: VernierScaleSpec, locale: string): string => {
  switch (spec.format) {
    case ReadingFormat.DECIMAL:
      return formatDecimal(fromTicks(spec, ticks), spec.decimalPlaces, locale);
    case ReadingFormat.FRACTIONAL:
      return formatFractionalInch(ticks, spec.ticksPerUnit);
    case ReadingFormat.ANGULAR:
      return formatAngular(ticks, spec);
  }
};

/** The reading with its unit symbol, e.g. `23,14 mm`, `1 37/128 in`, `47° 25′`. */
export const formatReading = (ticks: number, spec: VernierScaleSpec, locale: string): string => {
  const value = formatReadingValue(ticks, spec, locale);

  // The degree and arcminute symbols are already part of the angular text.
  return spec.format === ReadingFormat.ANGULAR ? value : `${value} ${unitSymbol(spec)}`;
};

/**
 * A reading that always shows its direction, e.g. `+0.06 mm` or `-3/128 in` — for
 * a zero error, where the sign says which way to correct.
 */
export const formatSignedReading = (ticks: number, spec: VernierScaleSpec, locale: string): string =>
  ticks > 0 ? `+${formatReading(ticks, spec, locale)}` : formatReading(ticks, spec, locale);

/**
 * The true, unquantised size (in the scale's own units), written finely enough to
 * tell it apart from the reading: `23.137 mm`, `0.9110 in`, `47° 22.8′`.
 */
export const formatTrueValue = (specValue: number, spec: VernierScaleSpec, locale: string): string => {
  if (spec.format !== ReadingFormat.ANGULAR) {
    return `${formatDecimal(specValue, spec.trueValuePlaces, locale)} ${unitSymbol(spec)}`;
  }

  // Round the whole angle before splitting it, so 47° 59.97′ carries to 48° 0.0′.
  const scale = 10 ** spec.trueValuePlaces;
  const totalArcminutes = roundSymmetric(specValue * ARCMINUTES_PER_DEGREE * scale) / scale;
  const degrees = Math.floor(totalArcminutes / ARCMINUTES_PER_DEGREE);
  const arcminutes = totalArcminutes - degrees * ARCMINUTES_PER_DEGREE;
  return `${degrees}° ${formatDecimal(arcminutes, spec.trueValuePlaces, locale)}′`;
};

/**
 * The resolution error, signed: `+0.003 mm`, `+0.0030 in`, `+2.2′`.
 *
 * Always signed: a reading 0.006 mm *under* the truth is a different lesson from
 * one 0.006 mm over, and an unsigned figure hides which way the rounding went.
 */
export const formatReadingError = (errorTicks: number, spec: VernierScaleSpec, locale: string): string => {
  const error = fromTicks(spec, errorTicks);
  return spec.format === ReadingFormat.ANGULAR
    ? `${formatDecimal(error * ARCMINUTES_PER_DEGREE, spec.trueValuePlaces, locale, "exceptZero")}′`
    : `${formatDecimal(error, spec.trueValuePlaces, locale, "exceptZero")} ${unitSymbol(spec)}`;
};

/**
 * The number engraved beside a vernier line, given its place in the counting.
 *
 * Most verniers print the count itself. A 5′ protractor prints arcminutes — 0, 5,
 * 10 … 60 — so that the coincident line is read off without multiplying.
 */
export const engravedVernierNumber = (label: number, spec: VernierScaleSpec): number =>
  spec.format === ReadingFormat.ANGULAR ? roundSymmetric(label * leastCount(spec) * ARCMINUTES_PER_DEGREE) : label;

/** The scale's least count, formatted the same way its readings are. */
export const formatLeastCount = (spec: VernierScaleSpec, locale: string): string => formatReading(1, spec, locale);

/**
 * Parse a typed answer back into ticks, for the Practice screen.
 *
 * Decimal input accepts both separators regardless of locale: a student on a
 * French build may well type a point out of habit, and rejecting that would
 * be marking them wrong for the wrong reason. Grouping separators are not
 * accepted, since no reading in this sim reaches four digits.
 *
 * The scale's own unit may be typed after the number, since that is how the sim
 * writes every reading.
 *
 * Returns `null` when the text is not a reading at all, so the caller can tell
 * "not yet answered" from "answered incorrectly".
 */
export const parseReading = (text: string, spec: VernierScaleSpec): number | null => {
  const trimmed = withoutUnit(text.trim(), spec);
  if (trimmed.length === 0) {
    return null;
  }

  if (spec.format === ReadingFormat.FRACTIONAL) {
    return parseFractionalInch(trimmed, spec.ticksPerUnit);
  }

  if (spec.format === ReadingFormat.ANGULAR) {
    return parseAngular(trimmed, spec);
  }

  const normalized = trimmed.replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value / leastCount(spec) : null;
};

/**
 * Drop the scale's own unit symbol from the end of a typed answer. Any other unit
 * is left in place, and so still fails to parse. Angles are left alone too: their
 * symbols fall inside the reading, and {@link parseAngular} handles them.
 */
const withoutUnit = (text: string, spec: VernierScaleSpec): string => {
  const unit = unitSymbol(spec);
  const hasUnit = spec.format !== ReadingFormat.ANGULAR && text.toLowerCase().endsWith(unit);
  return hasUnit ? text.slice(0, -unit.length).trimEnd() : text;
};

/**
 * Parse `47° 25′`, `47 25`, `47d 25m` or a bare `47` into ticks.
 *
 * The prime and degree characters are awkward to type, so plain letters and
 * bare whitespace-separated numbers are accepted too.
 */
const parseAngular = (text: string, spec: VernierScaleSpec): number | null => {
  const match = /^([+-]?\d+)\s*(?:°|d)?(?:\s+(\d+)\s*(?:′|'|m)?)?$/.exec(text);
  if (match === null) {
    return null;
  }

  const degrees = Number(match[1]);
  const arcminutes = match[2] === undefined ? 0 : Number(match[2]);
  if (arcminutes >= ARCMINUTES_PER_DEGREE) {
    return null;
  }

  const magnitude = Math.abs(degrees) + arcminutes / ARCMINUTES_PER_DEGREE;
  const signedDegrees = text.trimStart().startsWith("-") ? -magnitude : magnitude;
  return signedDegrees / leastCount(spec);
};
