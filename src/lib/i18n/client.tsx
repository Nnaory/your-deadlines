"use client";

import { createContext, useContext, useLayoutEffect, useMemo, type ReactNode } from "react";
import { createTranslator, type Language, type Translator } from "./index";

const LanguageContext = createContext<Translator | null>(null);

/** Gives client components the translator and keeps `<html lang>` correct. */
export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  const translator = useMemo(() => createTranslator(language), [language]);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <LanguageContext.Provider value={translator}>{children}</LanguageContext.Provider>;
}

export function useT(): Translator {
  const translator = useContext(LanguageContext);
  if (!translator) throw new Error("useT must be used inside LanguageProvider");
  return translator;
}
