// Français. Everything the language menu loads for it, as one chunk; category copy loads per page
// (category-copy/<slug>.json, see loadCategoryCopy).
import type { LocaleBundle } from '@/i18n/locale-bundle';
import ui from './ui.json';
import units from './units.json';
import categories from './categories.json';
import finder from './finder.json';
import { fr as dateLocale } from 'date-fns/locale';

const bundle: LocaleBundle = { locale: 'fr', ui, units, categories, finder, dateLocale };

export default bundle;
