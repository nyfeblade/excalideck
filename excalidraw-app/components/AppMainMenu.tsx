import {
  loginIcon,
  ExcalLogo,
  eyeIcon,
  presentationIcon,
} from "@excalidraw/excalidraw/components/icons";
import { useI18n } from "@excalidraw/excalidraw/i18n";
import { MainMenu } from "@excalidraw/excalidraw/index";
import React from "react";

import { isDevEnv } from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import { LanguageList } from "../app-language/LanguageList";
import { isExcalidrawPlusSignedUser } from "../app_constants";

import { saveDebugState } from "./DebugCanvas";

export const AppMainMenu: React.FC<{
  onCollabDialogOpen: () => any;
  isCollaborating: boolean;
  isCollabEnabled: boolean;
  theme: Theme | "system";
  refresh: () => void;
  onPresentDeck?: () => void;
  onOpenPresenterConsole?: () => void;
  onOpenAutoAnimator?: () => void;
  onOpenExcalidrawImporter?: () => void;
  onOpenMarkdownGenerator?: () => void;
  onOpenDeckExport?: () => void;
  onLoadShowcaseDeck?: () => void;
}> = React.memo((props) => {
  const { t } = useI18n();
  return (
    <MainMenu>
      {props.onPresentDeck && (
        <>
          <MainMenu.Item
            icon={presentationIcon}
            onSelect={props.onPresentDeck}
            className="highlighted"
          >
            Present Spatial Deck
          </MainMenu.Item>
          {props.onOpenAutoAnimator && (
            <MainMenu.Item
              icon={presentationIcon}
              onSelect={props.onOpenAutoAnimator}
            >
              ✨ Automatica Auto-Animator
            </MainMenu.Item>
          )}
          {props.onOpenExcalidrawImporter && (
            <MainMenu.Item
              icon={ExcalLogo}
              onSelect={props.onOpenExcalidrawImporter}
            >
              Import PowerPoint (.pptx) or excalidraw.com…
            </MainMenu.Item>
          )}
          {props.onOpenPresenterConsole && (
            <MainMenu.Item
              icon={presentationIcon}
              onSelect={props.onOpenPresenterConsole}
            >
              Open Presenter Console (2nd Screen)
            </MainMenu.Item>
          )}
          {props.onOpenMarkdownGenerator && (
            <MainMenu.Item
              icon={ExcalLogo}
              onSelect={props.onOpenMarkdownGenerator}
            >
              Generate Deck from Markdown / Mermaid
            </MainMenu.Item>
          )}
          {props.onOpenDeckExport && (
            <MainMenu.Item
              icon={eyeIcon}
              onSelect={props.onOpenDeckExport}
            >
              Export Deck (PPTX / PDF / HTML / ZIP)
            </MainMenu.Item>
          )}
          {props.onLoadShowcaseDeck && (
            <MainMenu.Item
              icon={ExcalLogo}
              onSelect={props.onLoadShowcaseDeck}
            >
              Load 7-Slide Showcase Deck
            </MainMenu.Item>
          )}
          <MainMenu.Separator />
        </>
      )}
      <MainMenu.DefaultItems.LoadScene />
      <MainMenu.DefaultItems.SaveToActiveFile />
      <MainMenu.DefaultItems.Export />
      <MainMenu.DefaultItems.SaveAsImage />
      {props.isCollabEnabled && (
        <MainMenu.DefaultItems.LiveCollaborationTrigger
          isCollaborating={props.isCollaborating}
          onSelect={() => props.onCollabDialogOpen()}
        />
      )}
      <MainMenu.DefaultItems.CommandPalette className="highlighted" />
      <MainMenu.DefaultItems.SearchMenu />
      <MainMenu.DefaultItems.Help />
      <MainMenu.DefaultItems.ClearCanvas />
      <MainMenu.Separator />
      <MainMenu.ItemLink
        icon={ExcalLogo}
        href={`${
          import.meta.env.VITE_APP_PLUS_LP
        }/plus?utm_source=excalidraw&utm_medium=app&utm_content=hamburger`}
        className=""
      >
        Excalidraw+
      </MainMenu.ItemLink>
      <MainMenu.DefaultItems.Socials />
      <MainMenu.ItemLink
        icon={loginIcon}
        href={`${import.meta.env.VITE_APP_PLUS_APP}${
          isExcalidrawPlusSignedUser ? "" : "/sign-up"
        }?utm_source=signin&utm_medium=app&utm_content=hamburger`}
        className="highlighted"
      >
        {isExcalidrawPlusSignedUser ? t("labels.signIn") : t("labels.signUp")}
      </MainMenu.ItemLink>
      {isDevEnv() && (
        <MainMenu.Item
          icon={eyeIcon}
          onSelect={() => {
            if (window.visualDebug) {
              delete window.visualDebug;
              saveDebugState({ enabled: false });
            } else {
              window.visualDebug = { data: [] };
              saveDebugState({ enabled: true });
            }
            props?.refresh();
          }}
        >
          Visual Debug
        </MainMenu.Item>
      )}
      <MainMenu.Separator />
      <MainMenu.DefaultItems.Preferences />
      <MainMenu.DefaultItems.ToggleTheme allowSystemTheme theme={props.theme} />
      <MainMenu.ItemCustom>
        <LanguageList style={{ width: "100%" }} />
      </MainMenu.ItemCustom>
      <MainMenu.DefaultItems.ChangeCanvasBackground />
    </MainMenu>
  );
});
