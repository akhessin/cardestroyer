# Car Destroyer Multi-Language System

## Overview

The Car Destroyer game now supports 10 languages:
- 🇩🇪 German (Deutsch) - Default
- 🇬🇧 English
- 🇫🇷 French (Français)
- 🇪🇸 Spanish (Español)
- 🇮🇹 Italian (Italiano)
- 🇵🇹 Portuguese (Português)
- 🇬🇷 Greek (Ελληνικά)
- 🇷🇴 Romanian (Română)
- 🇨🇳 Chinese (中文)
- 🇯🇵 Japanese (日本語)

## Architecture

### Translation Context
- Located in `src/i18n/TranslationContext.jsx`
- Provides translation functionality via React Context
- Automatically detects browser language on first visit
- Persists language preference in localStorage

### Translation Files
- Located in `src/locales/`
- One JSON file per language (e.g., `de.json`, `en.json`)
- Organized hierarchically by component/feature
- Supports dynamic placeholders (e.g., `{name}`, `{count}`)

### Language Selector
- Located in `src/components/LanguageSelector.jsx`
- Dropdown component with flags and native language names
- Positioned in the top-right corner of the main menu

## Usage

### In Components

```jsx
import { useTranslation } from '../i18n/TranslationContext';

function MyComponent() {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('menu.welcome')}</h1>
      <p>{t('game.score', { score: 100 })}</p>
    </div>
  );
}
```

### Translation Keys

Keys are organized hierarchically:
- `game.*` - In-game text
- `menu.*` - Main menu items
- `account.*` - Account management
- `shop.*` - Shop interface
- `destroyers.*` - Destroyer names and descriptions
- `errors.*` - Error messages
- `system.*` - System messages

## Automation Scripts

### Validate Translations
```bash
npm run i18n:validate
```
Checks that all languages have all required keys.

### Detect Untranslated Strings
```bash
npm run i18n:detect
```
Finds hardcoded strings in the codebase that aren't translated.

### Clean Unused Translations
```bash
npm run i18n:cleanup
```
Removes translation keys that are no longer used in the code.

### Extract Strings
```bash
npm run i18n:extract
```
Extracts all text strings from the codebase for review.

### Check Everything
```bash
npm run i18n:check
```
Runs validation and detection together.

## Adding New Translations

1. Add the text to all language files in `src/locales/`
2. Use the translation key in your component with `t('key.name')`
3. Run `npm run i18n:validate` to ensure all languages have the key
4. Test the translation in different languages

## Best Practices

1. **Always use translation keys** - Never hardcode user-facing text
2. **Use placeholders for dynamic values** - `{name}`, `{count}`, etc.
3. **Keep keys organized** - Use hierarchical structure
4. **Test all languages** - Especially for text length variations
5. **Run validation** - Before deploying, run `npm run i18n:check`

## Performance

- Translation files are lazy-loaded and cached
- Only the selected language is downloaded
- Language switching is instant after initial load
- Vite automatically code-splits language files

## Future Enhancements

- RTL language support (Arabic, Hebrew)
- Pluralization rules for different languages
- Date/time formatting per locale
- Number formatting per locale (already implemented)
- Translation management UI