#!/usr/bin/env python3
"""
Comprehensive Translation Script with Progress Tracking
Supports pause/resume and progress recovery
"""
import csv
import json
import os
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import logging
import requests
from datetime import datetime
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('translation.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Language configuration
LANGUAGES = {
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'zh-tw': 'Traditional Chinese',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ja': 'Japanese',
    'ko': 'Korean'
}

# MyMemory API configuration
MYMEMORY_EMAIL = os.getenv('MYMEMORY_EMAIL', 'your-email@example.com')
MYMEMORY_URL = "https://api.mymemory.translated.net/get"

class TranslationManager:
    """Manages the translation process with progress tracking"""

    def __init__(self, data_dir: str = "translator_data", progress_file: str = "processing.csv"):
        self.data_dir = Path(data_dir)
        self.progress_file = Path(progress_file)
        self.translators = []
        self.current_language = None
        self.translated_count = 0
        self.error_count = 0
        self.start_time = None
        self.total_pending = 0

    def load_translators(self) -> bool:
        """Load all translator directories"""
        if not self.data_dir.exists():
            logger.error(f"Data directory {self.data_dir} not found!")
            return False

        self.translators = [d for d in self.data_dir.iterdir() if d.is_dir()]
        self.translators.sort()
        logger.info(f"Loaded {len(self.translators)} translators")
        return True

    def read_progress(self) -> Dict[str, Dict[str, str]]:
        """Read existing progress from CSV file"""
        progress = {}

        if not self.progress_file.exists():
            logger.info("No existing progress file found. Starting fresh.")
            return progress

        try:
            with open(self.progress_file, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    translator_id = row['main_id']
                    progress[translator_id] = {}
                    for lang in LANGUAGES.keys():
                        status = row.get(lang, '').strip()
                        progress[translator_id][lang] = status if status else None

            logger.info(f"Loaded progress for {len(progress)} translators")

        except Exception as e:
            logger.error(f"Error reading progress file: {e}")

        return progress

    def write_progress(self, progress: Dict[str, Dict[str, str]]):
        """Write progress to CSV file"""
        try:
            # Create backup
            if self.progress_file.exists():
                backup_file = self.progress_file.with_suffix('.csv.bak')
                self.progress_file.rename(backup_file)

            # Write new progress
            with open(self.progress_file, 'w', newline='', encoding='utf-8') as f:
                fieldnames = ['main_id'] + list(LANGUAGES.keys())
                writer = csv.DictWriter(f, fieldnames=fieldnames)
                writer.writeheader()

                # Get all translator IDs
                all_translators = set(self.translators) | set(progress.keys())

                for translator_dir in sorted(all_translators):
                    translator_id = translator_dir.name if isinstance(translator_dir, Path) else translator_dir

                    row = {'main_id': translator_id}
                    translator_progress = progress.get(translator_id, {})

                    for lang in LANGUAGES.keys():
                        row[lang] = translator_progress.get(lang, '')

                    writer.writerow(row)

            logger.info(f"Updated progress file with {len(progress)} translators")

        except Exception as e:
            logger.error(f"Error writing progress file: {e}")

    def get_pending_translations(self, progress: Dict[str, Dict[str, str]], language: str) -> List[Path]:
        """Get list of translators that need translation for a specific language"""
        pending = []

        for translator_dir in self.translators:
            translator_id = translator_dir.name

            # Check if already done
            if progress.get(translator_id, {}).get(language) == 'done':
                continue

            # Check if file exists
            target_file = translator_dir / f"{language}.json"
            if not target_file.exists():
                pending.append(translator_dir)

        logger.info(f"Found {len(pending)} pending translations for {language}")
        return pending

    def load_english_data(self, translator_dir: Path) -> Optional[Dict]:
        """Load English source data for translation"""
        en_file = translator_dir / "en.json"

        if not en_file.exists():
            logger.error(f"No en.json found in {translator_dir}")
            return None

        try:
            with open(en_file, 'r', encoding='utf-8') as f:
                return json.load(f)

        except Exception as e:
            logger.error(f"Error loading {en_file}: {e}")
            return None

    def translate_text(self, text: str, target_lang: str, max_retries: int = 3) -> Optional[str]:
        """Translate text using MyMemory API with retry logic"""
        if not text or not text.strip():
            return text

        for attempt in range(max_retries):
            try:
                params = {
                    'q': text,
                    'langpair': f'en|{target_lang}',
                    'de': MYMEMORY_EMAIL
                }

                response = requests.get(MYMEMORY_URL, params=params, timeout=10)
                response.raise_for_status()

                data = response.json()

                if data.get('responseStatus') == 200:
                    translated = data['responseData']['translatedText']
                    if translated and translated != text:
                        return translated

                logger.warning(f"Translation failed for text: {text[:50]}...")

            except Exception as e:
                logger.warning(f"Translation attempt {attempt + 1} failed: {e}")
                if attempt < max_retries - 1:
                    time.sleep(2 ** attempt)  # Exponential backoff

        return None

    def translate_translator(self, translator_dir: Path, target_lang: str) -> bool:
        """Translate all content for a single translator"""
        en_data = self.load_english_data(translator_dir)
        if not en_data:
            return False

        translated_data = {}
        success = True

        # Translate description
        if 'description' in en_data:
            logger.info(f"Translating description for {translator_dir.name}")
            translated_desc = self.translate_text(en_data['description'], target_lang)
            if translated_desc:
                translated_data['description'] = translated_desc
            else:
                logger.error(f"Failed to translate description for {translator_dir.name}")
                success = False

        # Translate examples
        if 'examples' in en_data:
            translated_data['examples'] = {}
            for example_name, example_text in en_data['examples'].items():
                logger.info(f"Translating example: {example_name}")
                translated_example = self.translate_text(example_text, target_lang)
                if translated_example:
                    translated_data['examples'][example_name] = translated_example
                else:
                    logger.error(f"Failed to translate example {example_name} for {translator_dir.name}")
                    success = False

        # Copy other fields
        for key, value in en_data.items():
            if key not in ['description', 'examples']:
                translated_data[key] = value

        # Save translated data
        if success:
            target_file = translator_dir / f"{target_lang}.json"
            try:
                with open(target_file, 'w', encoding='utf-8') as f:
                    json.dump(translated_data, f, ensure_ascii=False, indent=2)
                logger.info(f"Saved translation to {target_file}")
                self.translated_count += 1
                return True

            except Exception as e:
                logger.error(f"Error saving translation to {target_file}: {e}")
                self.error_count += 1
                return False
        else:
            self.error_count += 1
            return False

    def print_progress_bar(self, current: int, total: int, prefix: str = '', suffix: str = '', length: int = 50):
        """Print a progress bar to console"""
        if total == 0:
            return

        percent = (current / total) * 100
        filled_length = int(length * current // total)
        bar = '█' * filled_length + '-' * (length - filled_length)

        # Clear the line and print progress bar
        sys.stdout.write('\r')
        sys.stdout.write(f'{prefix} |{bar}| {percent:.1f}% {suffix}')
        sys.stdout.flush()

    def print_detailed_progress(self, completed: int, total: int, translator_id: str, language: str):
        """Print detailed progress information"""
        percent = (completed / total) * 100 if total > 0 else 0
        elapsed = time.time() - self.start_time if self.start_time else 0
        remaining = (elapsed / completed * (total - completed)) if completed > 0 else 0

        # Convert to readable time
        elapsed_str = f"{int(elapsed//60):02d}:{int(elapsed%60):02d}"
        remaining_str = f"{int(remaining//60):02d}:{int(remaining%60):02d}" if remaining > 0 else "Unknown"

        print(f"\n{'='*80}")
        print(f"📊 TRANSLATION PROGRESS - {LANGUAGES[language].upper()}")
        print(f"{'='*80}")
        print(f"Current Translator: {translator_id}")
        self.print_progress_bar(
            completed, total,
            prefix=f'Progress',
            suffix=f'({completed}/{total}) - Elapsed: {elapsed_str} - ETA: {remaining_str}'
        )
        print(f"\n✅ Completed: {completed}  ❌ Failed: {self.error_count}  ⏳ Remaining: {total - completed}")
        if (completed + self.error_count) > 0:
            success_rate = (self.translated_count / (completed + self.error_count)) * 100
            print(f"📈 Success Rate: {success_rate:.1f}%")
        print(f"{'='*80}\n")

    def process_language(self, language: str, progress: Dict[str, Dict[str, str]]) -> bool:
        """Process all translations for a specific language"""
        logger.info(f"\n{'='*50}")
        logger.info(f"Starting translation for {LANGUAGES[language]} ({language})")
        logger.info(f"{'='*50}")

        self.current_language = language
        self.translated_count = 0
        self.error_count = 0
        self.start_time = time.time()

        # Get pending translations
        pending = self.get_pending_translations(progress, language)

        if not pending:
            logger.info(f"All translators already have {language} translations!")
            return True

        self.total_pending = len(pending)
        logger.info(f"Need to translate {self.total_pending} translators for {language}")

        # Print initial progress
        print(f"\n🚀 Starting translation for {LANGUAGES[language]} ({language})")
        print(f"📋 Total translators to process: {self.total_pending}")

        # Process each translator
        processed_count = 0
        for i, translator_dir in enumerate(pending, 1):
            translator_id = translator_dir.name
            processed_count = i

            # Print detailed progress every 5 translators or on first/last
            if i % 5 == 1 or i == len(pending):
                self.print_detailed_progress(i - 1, len(pending), translator_id, language)

            logger.info(f"\n[{i}/{len(pending)}] Processing {translator_id}")

            # Check if already processed (in case of resume)
            target_file = translator_dir / f"{language}.json"
            if target_file.exists():
                logger.info(f"Translation already exists for {translator_id}")
                if translator_id not in progress:
                    progress[translator_id] = {}
                progress[translator_id][language] = 'done'

                # Update progress immediately after checking existing translation
                self.write_progress(progress)

                continue

            # Translate
            success = self.translate_translator(translator_dir, language)

            # Update progress
            if translator_id not in progress:
                progress[translator_id] = {}

            if success:
                progress[translator_id][language] = 'done'
                logger.info(f"✓ Successfully translated {translator_id}")
            else:
                logger.error(f"✗ Failed to translate {translator_id}")

            # Update progress immediately after each translation
            self.write_progress(progress)

            # Print current status after each translation
            print(f"\r⏳ Current: [{i}/{len(pending)}] - {translator_id} - {'✅ Success' if success else '❌ Failed'}", end='', flush=True)

            # Small delay to avoid rate limiting
            time.sleep(0.5)

        # Print final summary with nice formatting
        print(f"\n\n{'='*80}")
        print(f"🎉 TRANSLATION COMPLETED - {LANGUAGES[language].upper()}")
        print(f"{'='*80}")

        elapsed_time = time.time() - self.start_time
        elapsed_str = f"{int(elapsed_time//60):02d}:{int(elapsed_time%60):02d}"

        print(f"⏱️  Total Time: {elapsed_str}")
        print(f"📊 Successfully translated: {self.translated_count}")
        print(f"❌ Failed: {self.error_count}")
        print(f"📈 Success Rate: {(self.translated_count/len(pending)*100):.1f}%" if len(pending) > 0 else "")
        print(f"📋 Total Processed: {len(pending)}")

        if self.translated_count > 0:
            avg_time = elapsed_time / self.translated_count
            print(f"⚡ Average Time per Translation: {avg_time:.1f}s")

        print(f"{'='*80}\n")

        logger.info(f"Translation summary for {language}:")
        logger.info(f"  Successfully translated: {self.translated_count}")
        logger.info(f"  Failed: {self.error_count}")
        logger.info(f"  Total processed: {len(pending)}")

        return self.error_count == 0

    def run(self, target_languages: Optional[List[str]] = None):
        """Main execution method"""
        print(f"\n🌟 {'='*60}")
        print(f"🚀 COMPREHENSIVE TRANSLATION MANAGER")
        print(f"{'='*60}")
        print(f"📁 Data Directory: {self.data_dir}")
        print(f"📊 Progress File: {self.progress_file}")
        print(f"{'='*60}\n")

        logger.info("Starting translation manager")
        logger.info(f"Target languages: {target_languages or list(LANGUAGES.keys())}")

        # Load translators
        if not self.load_translators():
            return

        print(f"🌍 Total Translators: {len(self.translators)}")
        print(f"{'='*60}\n")

        # Load existing progress
        progress = self.read_progress()

        # Print initial progress overview
        print(f"📈 CURRENT TRANSLATION OVERVIEW:")
        for lang, lang_name in LANGUAGES.items():
            completed = sum(1 for p in progress.values() if p.get(lang) == 'done')
            percentage = (completed / len(self.translators) * 100) if len(self.translators) > 0 else 0
            status = "✅" if percentage == 100 else f"📊 {percentage:.1f}%"
            print(f"  {lang_name:20} ({lang}): {completed:3d}/{len(self.translators):3d} {status}")

        # Determine languages to process
        languages_to_process = target_languages or list(LANGUAGES.keys())

        print(f"\n🎯 Languages to process: {[LANGUAGES[lang] for lang in languages_to_process]}")
        print(f"⚡ Starting translation process...\n")

        # Process each language
        for idx, language in enumerate(languages_to_process, 1):
            if language not in LANGUAGES:
                logger.warning(f"Unknown language: {language}")
                continue

            print(f"\n📍 [{idx}/{len(languages_to_process)}] Processing {LANGUAGES[language]} ({language})")

            try:
                success = self.process_language(language, progress)
                if success:
                    print(f"✅ Successfully completed {LANGUAGES[language]} translations!")
                    logger.info(f"✓ Completed {language} translations")
                else:
                    print(f"⚠️ Completed {LANGUAGES[language]} translations with some errors")
                    logger.warning(f"⚠ Completed {language} translations with errors")

            except KeyboardInterrupt:
                print(f"\n\n⏸️ Translation interrupted by user")
                print(f"💾 Progress has been saved to {self.progress_file}")
                print(f"🔄 Run the script again to resume from where you left off")
                logger.info(f"\nTranslation interrupted by user")
                logger.info(f"Progress has been saved to {self.progress_file}")
                logger.info(f"Run the script again to resume from where you left off")
                self.write_progress(progress)
                break

            except Exception as e:
                print(f"❌ Error processing {LANGUAGES[language]}: {e}")
                logger.error(f"Error processing {language}: {e}")
                continue

        print(f"\n🎊 Translation process completed!")
        self.print_final_stats()

    def print_final_stats(self):
        """Print final translation statistics"""
        progress = self.read_progress()

        logger.info("\n" + "="*60)
        logger.info("FINAL TRANSLATION STATISTICS")
        logger.info("="*60)

        total_translators = len(self.translators)

        for lang, lang_name in LANGUAGES.items():
            completed = sum(1 for p in progress.values() if p.get(lang) == 'done')
            percentage = (completed / total_translators * 100) if total_translators > 0 else 0
            logger.info(f"{lang_name:20} ({lang}): {completed:3d}/{total_translators:3d} ({percentage:5.1f}%)")

        logger.info("="*60)


def main():
    """Main entry point"""
    import sys

    # Parse command line arguments
    target_languages = None

    if len(sys.argv) > 1:
        target_languages = sys.argv[1:]
        logger.info(f"Target languages from command line: {target_languages}")

    # Create and run translation manager
    manager = TranslationManager()

    try:
        manager.run(target_languages)

    except KeyboardInterrupt:
        logger.info("\nTranslation interrupted by user")
        logger.info("Progress has been saved")

    except Exception as e:
        logger.error(f"Unexpected error: {e}")
        raise

if __name__ == "__main__":
    main()