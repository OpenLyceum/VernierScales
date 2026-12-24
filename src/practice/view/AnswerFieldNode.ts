/**
 * AnswerFieldNode.ts
 *
 * The box a student types their reading into.
 *
 * ── Why this is a real `<input>` ──────────────────────────────────────────────
 *
 * Scenery draws to a canvas, so a text field has to be faked one way or another.
 * The approach here is to make the node's parallel-DOM element an actual
 * `<input type="text">` and mirror its value into a Property, rather than to
 * accumulate keystrokes from a `KeyboardListener` into a string of our own. That
 * buys a great deal for very little code: caret handling, selection, clipboard,
 * mobile on-screen keyboards, IME input, and — the reason it matters most here —
 * a screen reader that announces the field as a text box the user can type in,
 * because it genuinely is one.
 *
 * The visible rectangle, text, caret and selection are decoration painted to match
 * the element's own state. The PDOM input itself sits off-canvas with `pointer-events: none` (scenery's default for the
 * accessibility layer), so a pointer down on the painted field has to call
 * {@link Node.focus} before keystrokes can reach it.
 */

import { DerivedProperty, type StringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { optionize } from "scenerystack/phet-core";
import { Line, Node, type NodeOptions, Rectangle, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import VernierScalesColors from "../../VernierScalesColors.js";

type SelfOptions = {
  /** Width of the visible field. */
  fieldWidth?: number;

  /** Height of the visible field. */
  fieldHeight?: number;

  /** Placeholder shown, greyed, while the field is empty. */
  placeholderProperty?: TReadOnlyProperty<string> | null;

  /** Called when Enter is pressed in the field. */
  onEnter?: () => void;
};

export type AnswerFieldNodeOptions = SelfOptions & NodeOptions;

/** Font of the typed text, and of the measurements that place the caret in it. */
const VALUE_FONT = new PhetFont(17);

/** Space between the edge of the field and the text. */
const TEXT_MARGIN = 8;

/** From the middle of the field down to the text's baseline: half a capital's height. */
const BASELINE_DROP = 6;

/** Height of the caret and of the selection highlight. */
const CARET_HEIGHT = 22;

export class AnswerFieldNode extends Node {
  private readonly valueText: Text;
  private readonly caret: Line;
  private readonly selection: Rectangle;

  /** Never displayed; measures the text to the left of a caret position. */
  private readonly measuringText = new Text("", { font: VALUE_FONT });

  /** The PDOM input, while it has focus. */
  private focusedInput: HTMLInputElement | null = null;

  public constructor(answerTextProperty: StringProperty, providedOptions?: AnswerFieldNodeOptions) {
    const options = optionize<AnswerFieldNodeOptions, SelfOptions, NodeOptions>()(
      {
        fieldWidth: 168,
        fieldHeight: 34,
        placeholderProperty: null,
        onEnter: () => {
          // Nothing by default: a lone text field has nothing to submit.
        },
        tagName: "input",
        inputType: "text",
        focusable: true,
        cursor: "text",
      },
      providedOptions,
    );
    super(options);

    const background = new Rectangle(0, 0, options.fieldWidth, options.fieldHeight, {
      fill: VernierScalesColors.controlSurfaceColorProperty,
      stroke: VernierScalesColors.panelBorderColorProperty,
      cornerRadius: 4,
    });
    this.addChild(background);

    const caretTop = (options.fieldHeight - CARET_HEIGHT) / 2;
    this.selection = new Rectangle(0, caretTop, 0, CARET_HEIGHT, {
      fill: VernierScalesColors.textSelectionColorProperty,
      visible: false,
    });
    this.addChild(this.selection);

    // Placed by its origin, not its bounds, which are empty until something is typed.
    this.valueText = new Text(answerTextProperty, {
      font: VALUE_FONT,
      fill: VernierScalesColors.controlSurfaceTextColorProperty,
      x: TEXT_MARGIN,
      y: options.fieldHeight / 2 + BASELINE_DROP,
      maxWidth: options.fieldWidth - 2 * TEXT_MARGIN,
    });
    this.addChild(this.valueText);

    this.caret = new Line(0, caretTop, 0, caretTop + CARET_HEIGHT, {
      stroke: VernierScalesColors.controlSurfaceTextColorProperty,
      lineWidth: 1.5,
      visible: false,
    });
    this.addChild(this.caret);

    if (options.placeholderProperty !== null) {
      this.addChild(
        new Text(options.placeholderProperty, {
          font: new PhetFont({ size: 15, style: "italic" }),
          fill: VernierScalesColors.controlSurfaceTextColorProperty,
          opacity: 0.5,
          left: TEXT_MARGIN,
          centerY: options.fieldHeight / 2,
          maxWidth: options.fieldWidth - 2 * TEXT_MARGIN,
          visibleProperty: new DerivedProperty([answerTextProperty], (text) => text.length === 0),
        }),
      );
    }

    this.addInputListener({
      // Pointer hits land on the canvas decoration, not the PDOM input. Focus the
      // input so the next keystrokes are typed into it, at the character pressed.
      down: (event) => {
        this.focus();
        const index = this.indexAt(this.globalToLocalPoint(event.pointer.point).x);
        this.focusedInput?.setSelectionRange(index, index);
        this.updateCaret();
      },

      focus: (event) => {
        const target = event.domEvent?.target;
        if (target instanceof HTMLInputElement) {
          this.focusedInput = target;

          // The framework turns text selection off for the whole page, with an inherited
          // style and with a selectstart handler on the document that cancels every
          // selection. Without exempting the input from both, Select All does nothing.
          target.style.setProperty("user-select", "text");
          target.style.setProperty("-webkit-user-select", "text");
          target.onselectstart = (selectEvent) => selectEvent.stopPropagation();
        }
        this.updateCaret();
      },
      blur: () => {
        this.focusedInput = null;
        this.updateCaret();
      },

      // DOM → model. Read the live element value — `this.inputValue` is scenery
      // state and stays stale until we write it back, so trusting it here would
      // leave the Property (and the painted text) empty while the user types.
      input: (event) => {
        const target = event.domEvent?.target;
        answerTextProperty.value = target instanceof HTMLInputElement ? target.value : "";
        this.updateCaret();
      },

      keydown: (event) => {
        const key = event.domEvent;
        if (key instanceof KeyboardEvent && key.key === "Enter" && !key.isComposing) {
          // onEnter may move focus to a button, and the rest of this key press would
          // then click it.
          key.preventDefault();
          if (!key.repeat) {
            options.onEnter();
          }
        }
      },
    });

    // Arrow keys, Home, End and Select All move the caret without an input event.
    // This field lives as long as the sim, so the listener is never removed.
    document.addEventListener("selectionchange", () => this.updateCaret());

    // Model → DOM, so that clearing the field for a new question actually clears
    // what the user sees. Writing the value the user just typed straight back is
    // harmless: it is the value already in the element.
    answerTextProperty.link((text) => {
      this.inputValue = text;
      this.updateCaret();
    });
  }

  /** Paint the caret, or the selection, where the element has it. */
  private updateCaret(): void {
    const start = this.focusedInput?.selectionStart ?? null;
    const end = this.focusedInput?.selectionEnd ?? null;
    const hasSelection = start !== null && end !== null && end > start;

    this.caret.visible = start !== null && !hasSelection;
    this.selection.visible = hasSelection;
    if (hasSelection) {
      const left = this.xOf(start);
      this.selection.rectX = left;
      this.selection.rectWidth = this.xOf(end) - left;
    } else if (start !== null) {
      this.caret.x = this.xOf(start);
    }
  }

  /** Where the gap before character `index` is painted. */
  private xOf(index: number): number {
    // Measured against a trailing mark, because the bounds of a string that ends in a
    // space need not include the space.
    const widthOf = (text: string): number => {
      this.measuringText.string = `${text}|`;
      return this.measuringText.width;
    };
    const width = widthOf(this.valueText.string.slice(0, index)) - widthOf("");
    return TEXT_MARGIN + width * this.valueText.getScaleVector().x;
  }

  /** The caret position nearest to a point in the field. */
  private indexAt(x: number): number {
    let nearest = 0;
    for (let index = 1; index <= this.valueText.string.length; index++) {
      if (Math.abs(this.xOf(index) - x) < Math.abs(this.xOf(nearest) - x)) {
        nearest = index;
      }
    }
    return nearest;
  }
}
