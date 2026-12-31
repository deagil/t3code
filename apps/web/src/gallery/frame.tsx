// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { CARET_SWATCH_ACCENTS } from "@t3tools/shared/caretThemePalettes";
import { MoonIcon, SmartphoneIcon, SunIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "~/components/ui/button";
import { useTheme } from "~/hooks/useTheme";
import { cn } from "~/lib/utils";

const tabClass =
  "flex h-full items-center border-b-2 border-transparent text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground";

const inPhone = typeof window !== "undefined" && window.self !== window.top;

export default function Frame() {
  const [phone, setPhone] = useState(false);
  const { pathname } = useLocation();
  const { theme, setTheme, resolvedTheme, setAppearanceMode } = useTheme();
  const selected =
    theme === "" || theme === "system" || theme === "light" || theme === "dark" ? "mono" : theme;

  if (inPhone) {
    return (
      // Root cannot scroll, so the gallery frame owns it.
      <main className="@container h-full overflow-y-auto bg-background p-4 text-foreground">
        <Outlet />
      </main>
    );
  }

  return (
    // Root cannot scroll, so the gallery frame owns it.
    <div className="flex h-full items-start overflow-y-auto bg-background text-foreground">
      <div className="min-h-full min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-12 items-center gap-4 border-b bg-background/85 px-4 text-sm backdrop-blur-lg sm:px-6">
          <Link to="/" className="hidden font-medium sm:block">
            Caret
          </Link>
          <nav aria-label="Gallery" className="flex h-full gap-4">
            <Link to="/dev/gallery" activeOptions={{ exact: true }} className={tabClass}>
              Overview
            </Link>
            <Link to="/dev/gallery/components" className={tabClass}>
              Components
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div
              aria-label="Colour theme"
              className="hidden items-center gap-1 md:flex"
              role="group"
            >
              {CARET_SWATCH_ACCENTS.map((swatch) => (
                <button
                  aria-label={swatch.label}
                  aria-pressed={selected === swatch.id}
                  className={cn(
                    "size-5 rounded-full border",
                    selected === swatch.id ? "border-foreground ring-2 ring-ring" : "border-border",
                  )}
                  key={swatch.id}
                  onClick={() => {
                    if (swatch.id === "mono") {
                      setTheme(resolvedTheme);
                    } else {
                      setTheme(swatch.id);
                    }
                  }}
                  style={{ backgroundColor: swatch.accent }}
                  type="button"
                />
              ))}
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={resolvedTheme === "dark" ? "Switch to light" : "Switch to dark"}
              onClick={() => setAppearanceMode(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
            </Button>
            <Button
              variant="outline"
              className="hidden lg:inline-flex"
              aria-pressed={phone}
              onClick={() => setPhone(!phone)}
            >
              <SmartphoneIcon />
              {phone ? "Hide the phone" : "Phone"}
            </Button>
          </div>
        </header>
        <div className="flex">
          <main className="@container min-w-0 flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
          {phone && (
            <div className="sticky top-12 hidden h-[calc(100dvh-3rem)] shrink-0 items-center p-6 pl-0 lg:flex">
              {/* oxlint-disable-next-line react/iframe-missing-sandbox -- Same-origin phone preview needs scripts and cookies. */}
              <iframe
                key={pathname}
                title="This page on a phone"
                src={pathname}
                className="h-full max-h-[844px] w-[390px] rounded-4xl border-4 border-foreground/80 bg-background"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
