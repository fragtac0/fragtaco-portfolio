import { RemixBrowser } from "@remix-run/react";
import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { warmCharacterFontInBrowser } from "./lib/character-font";

// The work page's logo needs its bold face: ask for it now, on every page, so it is there when the visitor opens work soon after landing.
warmCharacterFontInBrowser();

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <RemixBrowser />
    </StrictMode>,
  );
});
