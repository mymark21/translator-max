# Translator Localizer Examples

## Example 1: First-time Localization

**User:** "Translate the junimo translator to French"

**Expected Process:**
1. Load how-to-translate.md guidelines
2. Find junimo translator data in translators-setting.json
3. Create French translations for name, shortDescription, description
4. Add "fr" to translator-locales.json
5. Add French localized content to translators-setting.json
6. Check if fr.json needs UI string updates

**Output Example:**
```json
{
  "localized": {
    "fr": {
      "name": "Traducteur Junimo",
      "shortDescription": "Le Traducteur Junimo transforme l'anglais normal en langage symbolique des adorables Junimos de Stardew Valley...",
      "description": "# Débloquez la Magie: Votre Guide Complet du Traducteur Anglais Normal vers Junimo..."
    }
  }
}
```

## Example 2: Adding Additional Language

**User:** "Add German translation for yuaek translator"

**Expected Process:**
1. Check if yuaek already has existing localizations
2. Add German translations alongside existing ones
3. Update translator-locales.json to include "de"
4. Preserve existing translations while adding German

## Example 3: Multiple Languages

**User:** "Translate shovel-knight to Spanish and German"

**Expected Process:**
1. Create translations for both "es" and "de"
2. Update locales for both languages
3. Ensure consistency across translations
4. Add both to translator-locales.json array

## Common Translation Patterns

### Tech/Gaming Terms:
- Translator → Traducteur / Übersetzer / Traductor
- Game → Jeu / Spiel / Juego
- Player → Joueur / Spieler / Jugador
- Feature → Fonctionnalität / Funktion / Característica

### Marketing Language:
- Unlock → Débloquez / Entsperren / Desbloquea
- Ultimate → Ultime / Endgültig / Definitivo
- Transform → Transformez / Verwandeln / Transforma

### UI/UX Terms:
- Click → Clic / Klick / Clic
- Button → Bouton / Schaltfläche / Botón
- Enter → Entrer / Eingeben / Introducir