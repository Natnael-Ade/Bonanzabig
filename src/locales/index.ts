import en from './en.json';
import ru from './ru.json';

export const locales = {
  en,
  ru
};

export type Locale = keyof typeof locales;
export type Translations = typeof en;

export default locales;