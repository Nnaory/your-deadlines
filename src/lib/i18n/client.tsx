"use client";

import { createContext, useContext, useLayoutEffect, useMemo, type ReactNode } from "react";
import { DEFAULT_LANGUAGE, createTranslator, type Language, type Translator } from "./index";

const LanguageContext = createContext<Translator | null>(null);

/** Gives client components the translator and keeps `<html lang>` correct. */
export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  const translator = useMemo(() => createTranslator(language), [language]);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <LanguageContext.Provider value={translator}>{children}</LanguageContext.Provider>;
}

const fallbackTranslator = createTranslator(DEFAULT_LANGUAGE);

/** Like `useT`, but outside the provider (the very first loading screen) it answers in English. */
export function useOptionalT(): Translator {
  return useContext(LanguageContext) ?? fallbackTranslator;
}

export function useT(): Translator {
  const translator = useContext(LanguageContext);
  if (!translator) throw new Error("useT must be used inside LanguageProvider");
  return translator;
}
