// Português. Everything its pages load with them (provider.tsx); category copy is read per page on the
// server (category-copy/<slug>.json, see getCategoryCopy in src/i18n/server.ts).
import type { LocaleBundle } from '@/i18n/locale-bundle';
import ui from './ui.json';
import units from './units.json';
import categories from './categories.json';
import finder from './finder.json';
import { ptBR as dateLocale } from 'date-fns/locale';

const bundle: LocaleBundle = { locale: 'pt', ui, units, categories, finder, dateLocale };

export default bundle;
