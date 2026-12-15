import {
  BasicActionsKeyboardHelpSection,
  KeyboardHelpIconFactory,
  KeyboardHelpSection,
  KeyboardHelpSectionRow,
  TextKeyNode,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";

export class PracticeKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    const help = StringManager.getInstance().getPracticeA11yStrings().keyboardHelp;
    const section = new KeyboardHelpSection(help.headingStringProperty, [
      KeyboardHelpSectionRow.labelWithIcon(help.startLevelStringProperty, KeyboardHelpIconFactory.spaceOrEnter(), {
        labelInnerContent: help.startLevelDescriptionStringProperty,
      }),
      KeyboardHelpSectionRow.labelWithIcon(help.answerFieldStringProperty, TextKeyNode.tab(), {
        labelInnerContent: help.answerFieldDescriptionStringProperty,
      }),
      KeyboardHelpSectionRow.labelWithIcon(help.checkAnswerStringProperty, KeyboardHelpIconFactory.spaceOrEnter(), {
        labelInnerContent: help.checkAnswerDescriptionStringProperty,
      }),
    ]);
    super([section], [new BasicActionsKeyboardHelpSection()]);
  }
}
