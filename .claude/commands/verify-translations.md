---
description: Check all 10 languages for missing translations
---

Please verify the translation completeness for Car Destroyer:

1. Check all language files in src/locales/:
   - en.json (English)
   - de.json (German)  
   - es.json (Spanish)
   - fr.json (French)
   - it.json (Italian)
   - pt.json (Portuguese)
   - el.json (Greek)
   - ro.json (Romanian)
   - zh.json (Chinese)
   - ja.json (Japanese)

2. Run the validation script:
   !npm run i18n:check

3. For any missing translations:
   - List which keys are missing
   - Suggest appropriate translations
   - Show me the exact JSON to add

4. Verify destroyer names and super skills are translated

5. Check for any untranslated UI elements in App.jsx