import { useLocale } from '@/i18n/locale-provider';
import type { TranslatedLocale } from '@/i18n/config';

// Words only the app shows (its tabs and settings). Everything inside the converter and the
// calculators is the website's own text, translated by the site's catalogue (src/i18n/locales).

const STRINGS = {
  Convert: { pl: 'Przelicz', fr: 'Convertir', es: 'Convertir', pt: 'Converter' },
  Calculators: { pl: 'Kalkulatory', fr: 'Calculatrices', es: 'Calculadoras', pt: 'Calculadoras' },
  Saved: { pl: 'Zapisane', fr: 'Enregistrés', es: 'Guardados', pt: 'Salvos' },
  Settings: { pl: 'Ustawienia', fr: 'Réglages', es: 'Ajustes', pt: 'Ajustes' },
  Back: { pl: 'Wstecz', fr: 'Retour', es: 'Atrás', pt: 'Voltar' },
  Categories: { pl: 'Kategorie', fr: 'Catégories', es: 'Categorías', pt: 'Categorias' },
  'Search categories': { pl: 'Szukaj kategorii', fr: 'Rechercher une catégorie', es: 'Buscar categorías', pt: 'Buscar categorias' },
  'No category matches': { pl: 'Brak pasującej kategorii', fr: 'Aucune catégorie ne correspond', es: 'Ninguna categoría coincide', pt: 'Nenhuma categoria corresponde' },
  Clear: { pl: 'Wyczyść', fr: 'Effacer', es: 'Borrar', pt: 'Limpar' },
  Theme: { pl: 'Motyw', fr: 'Thème', es: 'Tema', pt: 'Tema' },
  System: { pl: 'Systemowy', fr: 'Système', es: 'Sistema', pt: 'Sistema' },
  Light: { pl: 'Jasny', fr: 'Clair', es: 'Claro', pt: 'Claro' },
  Dark: { pl: 'Ciemny', fr: 'Sombre', es: 'Oscuro', pt: 'Escuro' },
  Language: { pl: 'Język', fr: 'Langue', es: 'Idioma', pt: 'Idioma' },
  About: { pl: 'O aplikacji', fr: 'À propos', es: 'Acerca de', pt: 'Sobre' },
  Version: { pl: 'Wersja', fr: 'Version', es: 'Versión', pt: 'Versão' },
  'Open swapunits.com': { pl: 'Otwórz swapunits.com', fr: 'Ouvrir swapunits.com', es: 'Abrir swapunits.com', pt: 'Abrir swapunits.com' },
  'Privacy policy': { pl: 'Polityka prywatności', fr: 'Politique de confidentialité', es: 'Política de privacidad', pt: 'Política de privacidade' },
  'Formula, worked examples and sources on swapunits.com': {
    pl: 'Wzór, przykłady i źródła na swapunits.com',
    fr: 'Formule, exemples et sources sur swapunits.com',
    es: 'Fórmula, ejemplos y fuentes en swapunits.com',
    pt: 'Fórmula, exemplos e fontes em swapunits.com',
  },
  'Units and calculators work offline. Exchange rates and bitcoin prices need a connection.': {
    pl: 'Jednostki i kalkulatory działają offline. Kursy walut i ceny bitcoina wymagają połączenia.',
    fr: 'Les unités et les calculatrices fonctionnent hors ligne. Les taux de change et le cours du bitcoin demandent une connexion.',
    es: 'Las unidades y las calculadoras funcionan sin conexión. Los tipos de cambio y el precio del bitcoin necesitan conexión.',
    pt: 'Unidades e calculadoras funcionam offline. Câmbio e preço do bitcoin precisam de conexão.',
  },
  'Your history and favorites stay on this device.': {
    pl: 'Historia i ulubione zostają na tym urządzeniu.',
    fr: 'Votre historique et vos favoris restent sur cet appareil.',
    es: 'Tu historial y tus favoritos se quedan en este dispositivo.',
    pt: 'Seu histórico e seus favoritos ficam neste aparelho.',
  },
  'Exchange rates from {date}': { pl: 'Kursy walut z {date}', fr: 'Taux de change du {date}', es: 'Tipos de cambio del {date}', pt: 'Câmbio de {date}' },
  'Loading exchange rates…': { pl: 'Wczytuję kursy walut…', fr: 'Chargement des taux de change…', es: 'Cargando los tipos de cambio…', pt: 'Carregando o câmbio…' },
  'Home screen widget': { pl: 'Widżet na ekranie głównym', fr: 'Widget d’écran d’accueil', es: 'Widget de la pantalla de inicio', pt: 'Widget da tela inicial' },
  'Your favorites at a glance, with live exchange rates. Tap a row to open it here.': {
    pl: 'Ulubione przeliczenia na pierwszy rzut oka, z bieżącymi kursami walut. Dotknij wiersza, aby otworzyć go tutaj.',
    fr: 'Vos favoris d’un coup d’œil, avec les taux de change en direct. Touchez une ligne pour l’ouvrir ici.',
    es: 'Tus favoritos de un vistazo, con tipos de cambio en directo. Toca una fila para abrirla aquí.',
    pt: 'Seus favoritos num relance, com câmbio ao vivo. Toque numa linha para abri-la aqui.',
  },
  'Add to home screen': { pl: 'Dodaj do ekranu głównego', fr: 'Ajouter à l’écran d’accueil', es: 'Añadir a la pantalla de inicio', pt: 'Adicionar à tela inicial' },
  'On your home screen': { pl: 'Na ekranie głównym', fr: 'Sur votre écran d’accueil', es: 'En tu pantalla de inicio', pt: 'Na sua tela inicial' },
  'Touch and hold the home screen, tap Widgets, then SwapUnits.': {
    pl: 'Przytrzymaj ekran główny, dotknij Widżety, a potem SwapUnits.',
    fr: 'Maintenez l’écran d’accueil, touchez Widgets, puis SwapUnits.',
    es: 'Mantén pulsada la pantalla de inicio, toca Widgets y luego SwapUnits.',
    pt: 'Toque e segure a tela inicial, toque em Widgets e depois em SwapUnits.',
  },
} satisfies Record<string, Record<TranslatedLocale, string>>;

export type AppString = keyof typeof STRINGS;

export function useAppStrings() {
  const { locale } = useLocale();
  return (key: AppString): string => (locale === 'en' ? key : STRINGS[key][locale]);
}
