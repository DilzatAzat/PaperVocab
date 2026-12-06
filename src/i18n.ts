import { createContext, useContext } from "react";
import { translate, type Locale, type Translate } from "./messages";

export { dateLocale, detectLocale, formatTime, translate } from "./messages";
export type { Locale, MessageKey, Translate } from "./messages";

export type I18n = { locale: Locale; t: Translate; setLocale: (locale: Locale) => void };

export const I18nContext = createContext<I18n>({
  locale: "zh",
  t: (key, values) => translate("zh", key, values),
  setLocale: () => undefined,
});

export function useI18n(): I18n {
  return useContext(I18nContext);
}
