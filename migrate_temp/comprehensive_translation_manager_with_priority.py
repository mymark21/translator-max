#!/usr/bin/env python3
"""
Comprehensive Translation Script with Priority Support
Supports priority translator list, pause/resume and progress recovery

Priority Feature: Translators in prioriz_id_list.txt are processed first,
then remaining translators are processed according to CSV order.
"""
import csv
import json
import os
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import logging
from datetime import datetime
import sys
import threading
from translate_with_env import JSONTranslatorWithEnv
import requests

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

# Translation will use API settings from migrate_temp/.env

class TranslationManager:
    """Manages the translation process with priority support and progress tracking

    Priority Feature:
    - Loads translator IDs from prioriz_id_list.txt (in migrate_temp/)
    - Processes priority IDs first (in order from the file)
    - Then processes remaining IDs according to CSV order
    - New translators not in CSV are processed last
    """

    def __init__(self, data_dir: str = "translator_data", progress_file: str = "processing.csv"):
        script_dir = Path(__file__).parent
        # Resolve data_dir: prefer script directory to avoid CWD confusion
        dd = Path(data_dir)
        if not dd.is_absolute():
            dd_script = script_dir / dd
            dd_cwd = Path.cwd() / dd
            if dd_script.exists():
                dd = dd_script
            else:
                dd = dd_cwd
        self.data_dir = dd

        # Resolve progress_file similarly (prefer script dir)
        pf = Path(progress_file)
        if not pf.is_absolute():
            pf_script = script_dir / pf
            pf = pf_script
        self.progress_file = pf
        self.translators = []
        self.current_language = None
        self.translated_count = 0
        self.error_count = 0
        self.start_time = None
        self.total_pending = 0
        # CSV ordering (rows and columns)
        self.csv_translator_order: List[str] = []
        self.csv_lang_order: List[str] = list(LANGUAGES.keys())
        # Priority translator IDs (from prioriz_id_list.txt)
        self.priority_ids: List[str] = []
        # Heartbeat / runtime tracking
        self.run_start_time = None
        self._heartbeat_stop = threading.Event()
        self._heartbeat_thread = None
        # Shared translator (initialized at run)
        self.env_translator: Optional[JSONTranslatorWithEnv] = None
        # Optional per-language item limit for smoke testing
        self.limit_per_language: Optional[int] = None
        # API configuration (loaded from .env)
        self.api_base_url: Optional[str] = None
        self.api_key: Optional[str] = None
        self.api_model: Optional[str] = None
        # Estimated progress bar control
        self._est_progress_stop = threading.Event()
        self._est_progress_thread: Optional[threading.Thread] = None
        self._est_progress_started_at: Optional[float] = None
        self._est_progress_label: str = ""

    def _heartbeat_worker(self, interval: int = 10):
        """Background heartbeat: reassure the process is running"""
        while not self._heartbeat_stop.is_set():
            if self.run_start_time is not None:
                elapsed = int(time.time() - self.run_start_time)
                msg = f"⏱️ 已运行 {elapsed} 秒：程序未冻结，正常进行中..."
                # Print a newline to avoid colliding with progress bar output
                print(f"\n{msg}", flush=True)
                logger.info(msg)
            # Sleep with interruptibility
            self._heartbeat_stop.wait(interval)

    def start_heartbeat(self, interval: int = 10):
        if self._heartbeat_thread and self._heartbeat_thread.is_alive():
            return
        if self.run_start_time is None:
            self.run_start_time = time.time()
        self._heartbeat_stop.clear()
        self._heartbeat_thread = threading.Thread(target=self._heartbeat_worker, args=(interval,), daemon=True)
        self._heartbeat_thread.start()
        logger.info("Heartbeat thread started")

    def stop_heartbeat(self):
        self._heartbeat_stop.set()
        if self._heartbeat_thread and self._heartbeat_thread.is_alive():
            self._heartbeat_thread.join(timeout=2)
        logger.info("Heartbeat thread stopped")
        
    def _estimated_progress_worker(self, estimate_seconds: int = 200, bar_length: int = 30):
        """Background worker to display a time-based estimated progress bar.
        Progress percent = elapsed / estimate_seconds * 100, allowed to overflow 100%.
        """
        # Ensure a fresh line before we begin
        print("", flush=True)
        while not self._est_progress_stop.is_set():
            if self._est_progress_started_at is None:
                break
            elapsed = time.time() - self._est_progress_started_at
            percent = (elapsed / max(1, estimate_seconds)) * 100.0
            # Cap the bar fill to the bar length, but percent can overflow
            filled = int(min(bar_length, (percent / 100.0) * bar_length))
            bar = '█' * filled + '-' * (bar_length - filled)
            # Render a single updating line
            sys.stdout.write('\r' + f"⏳ {self._est_progress_label} |{bar}| 估算进度 {percent:6.1f}%  已用时 {int(elapsed):3d}s")
            sys.stdout.flush()
            # Wait up to 1 second or until asked to stop
            self._est_progress_stop.wait(1.0)
        # Finish line to avoid overwriting
        sys.stdout.write('\n')
        sys.stdout.flush()

    def start_estimated_progress(self, label: str, estimate_seconds: int = 200):
        """Start the estimated progress bar thread.
        label: short text like "翻译中 translator/lang".
        """
        # If already running, stop and restart
        self.stop_estimated_progress()
        self._est_progress_label = label
        self._est_progress_started_at = time.time()
        self._est_progress_stop.clear()
        self._est_progress_thread = threading.Thread(
            target=self._estimated_progress_worker, args=(estimate_seconds,), daemon=True
        )
        self._est_progress_thread.start()

    def stop_estimated_progress(self):
        """Stop the estimated progress bar thread if running."""
        self._est_progress_stop.set()
        if self._est_progress_thread and self._est_progress_thread.is_alive():
            self._est_progress_thread.join(timeout=2)
        self._est_progress_thread = None
        self._est_progress_started_at = None
        self._est_progress_label = ""

    def load_priority_list(self) -> bool:
        """Load priority translator IDs from prioriz_id_list.txt"""
        script_dir = Path(__file__).parent
        priority_file = script_dir / "prioriz_id_list.txt"

        if not priority_file.exists():
            logger.info("No priority list found, using default order")
            return False

        try:
            self.priority_ids = []
            with open(priority_file, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#'):
                        # Extract ID from lines like "1→translator-id"
                        if '→' in line:
                            translator_id = line.split('→', 1)[1].strip()
                        else:
                            translator_id = line
                        self.priority_ids.append(translator_id)

            logger.info(f"Loaded {len(self.priority_ids)} priority translator IDs")
            return True

        except Exception as e:
            logger.error(f"Error loading priority list: {e}")
            return False

    def get_ordered_translator_ids(self) -> List[str]:
        """Get ordered list of translator IDs with priority first, then CSV order, then filesystem"""
        ordered_ids: List[str] = []
        seen: set = set()

        # 1. Add priority IDs first
        if self.priority_ids:
            for translator_id in self.priority_ids:
                translator_dir = self.data_dir / translator_id
                if translator_dir.exists() and translator_dir.is_dir():
                    if translator_id not in seen:
                        ordered_ids.append(translator_id)
                        seen.add(translator_id)
                else:
                    logger.warning(f"Priority ID '{translator_id}' not found in filesystem, skipping")

        # 2. Add remaining IDs from CSV order
        if self.csv_translator_order:
            for translator_id in self.csv_translator_order:
                if translator_id not in seen:
                    translator_dir = self.data_dir / translator_id
                    if translator_dir.exists() and translator_dir.is_dir():
                        ordered_ids.append(translator_id)
                        seen.add(translator_id)

        # 3. Add any new IDs from filesystem that aren't in CSV or priority list
        for translator_dir in self.translators:
            translator_id = translator_dir.name
            if translator_id not in seen:
                ordered_ids.append(translator_id)
                seen.add(translator_id)

        logger.info(f"Total ordered translator IDs: {len(ordered_ids)} (priority: {len(self.priority_ids) if self.priority_ids else 0})")
        return ordered_ids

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
        """Read existing progress from CSV file and capture CSV order"""
        progress = {}

        if not self.progress_file.exists():
            logger.info("No existing progress file found. Starting fresh.")
            # Ensure CSV order falls back to default
            self.csv_translator_order = []
            self.csv_lang_order = list(LANGUAGES.keys())
            return progress

        try:
            with open(self.progress_file, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                # Capture language order from CSV header (filter to supported)
                if reader.fieldnames:
                    self.csv_lang_order = [c for c in reader.fieldnames if c != 'main_id' and c in LANGUAGES]
                    if not self.csv_lang_order:
                        self.csv_lang_order = list(LANGUAGES.keys())

                self.csv_translator_order = []
                for row in reader:
                    translator_id = row.get('main_id')
                    if not translator_id:
                        continue
                    self.csv_translator_order.append(translator_id)
                    progress[translator_id] = {}
                    for lang in LANGUAGES.keys():
                        status = (row.get(lang, '') or '').strip()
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
                # Preserve CSV language column order if available
                lang_cols = self.csv_lang_order if self.csv_lang_order else list(LANGUAGES.keys())
                fieldnames = ['main_id'] + lang_cols
                writer = csv.DictWriter(f, fieldnames=fieldnames)
                writer.writeheader()

                # Determine row order: existing CSV order first, then any new translators
                seen = set(self.csv_translator_order)
                # Gather all possible translators from filesystem and progress keys
                fs_ids = [p.name for p in self.translators]
                remaining = sorted([tid for tid in set(list(progress.keys()) + fs_ids) if tid not in seen])

                ordered_ids = list(self.csv_translator_order) + remaining

                for translator_id in ordered_ids:
                    row = {'main_id': translator_id}
                    translator_progress = progress.get(translator_id, {})

                    for lang in lang_cols:
                        row[lang] = translator_progress.get(lang, '')

                    writer.writerow(row)

            logger.info(f"Updated progress file with {len(progress)} translators")

        except Exception as e:
            logger.error(f"Error writing progress file: {e}")

    def get_pending_translations(self, progress: Dict[str, Dict[str, str]], language: str) -> List[Path]:
        """Get list of translators needing translation for a language, ordered by priority first then CSV"""
        pending: List[Path] = []

        # Get ordered list of translator IDs (priority first, then CSV, then filesystem)
        ordered_ids = self.get_ordered_translator_ids()

        pending_count = 0
        for translator_id in ordered_ids:
            # Only trust progress: if marked done, skip; otherwise consider pending
            if progress.get(translator_id, {}).get(language) == 'done':
                continue

            translator_dir = self.data_dir / translator_id
            if not translator_dir.exists() or not translator_dir.is_dir():
                logger.warning(f"Translator directory missing: {translator_dir}")
                continue

            pending.append(translator_dir)
            pending_count += 1

        logger.info(f"Found {pending_count} pending translations for {language} (out of {len(ordered_ids)} total)")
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

    def _load_api_config(self) -> bool:
        """Load API settings from .env next to this script (migrate_temp/.env)."""
        env_path = Path(__file__).with_name('.env')
        env_vars: Dict[str, str] = {}
        if env_path.exists():
            for line in env_path.read_text(encoding='utf-8').splitlines():
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    k, v = line.split('=', 1)
                    env_vars[k.strip()] = v.strip()
        elif Path('.env').exists():
            for line in Path('.env').read_text(encoding='utf-8').splitlines():
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    k, v = line.split('=', 1)
                    env_vars[k.strip()] = v.strip()

        self.api_base_url = env_vars.get('API_BASE_URL')
        self.api_key = env_vars.get('API_KEY')
        self.api_model = env_vars.get('API_MODEL')

        ok = all([self.api_base_url, self.api_key, self.api_model])
        if not ok:
            logger.error('Missing API config in .env (API_BASE_URL/API_KEY/API_MODEL)')
            return False
        logger.info('Loaded API configuration from .env')
        return True

    def _call_ai(self, text: str, target_lang: str, temperature: float = 0.2, timeout: int = 45) -> Optional[str]:
        if not (self.api_base_url and self.api_key and self.api_model):
            return None
        url = self.api_base_url.rstrip('/') + '/v1/chat/completions'
        headers = {
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json',
        }
        system_prompt = (
            'You are a professional translator. Translate the user\'s text into the specified target language. '
            'Preserve tone, meaning, Markdown formatting, code blocks, and placeholders. '
            'Return only the translated text without extra commentary.'
        )
        user_prompt = f"Target language: {LANGUAGES.get(target_lang, target_lang)} ({target_lang}).\n\n{text}"
        payload = {
            'model': self.api_model,
            'messages': [
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_prompt}
            ],
            'temperature': temperature
        }
        try:
            resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
            resp.raise_for_status()
            data = resp.json()
            choices = data.get('choices') or []
            if choices:
                first = choices[0]
                if 'message' in first and isinstance(first['message'], dict):
                    content = (first['message'].get('content') or '').strip()
                else:
                    content = (first.get('text') or '').strip()
                return content or None
            logger.warning('AI response contains no choices')
            return None
        except Exception as e:
            logger.warning(f'AI call failed: {e}')
            return None

    def translate_text(self, text: str, target_lang: str, max_retries: int = 2) -> Optional[str]:
        """Translate via configured AI provider (DeepSeek/OpenAI-compatible)."""
        if not text or not text.strip():
            return text
        # No chunking: always send full text, with simple retry
        for attempt in range(max_retries):
            translated = self._call_ai(text, target_lang)
            if translated:
                return translated
            if attempt < max_retries - 1:
                time.sleep(1 + attempt)
        return None

    def translate_translator(self, translator_dir: Path, target_lang: str) -> bool:
        """Translate entire JSON using JSONTranslatorWithEnv and write target file"""
        input_file = translator_dir / "en.json"
        output_file = translator_dir / f"{target_lang}.json"

        if not input_file.exists():
            logger.error(f"No en.json found in {translator_dir}")
            self.error_count += 1
            return False

        try:
            # Use a single translator instance per run for prompt reuse and less noise
            if self.env_translator is None:
                env_path = Path(__file__).with_name('.env')
                env_file = str(env_path) if env_path.exists() else '.env'
                self.env_translator = JSONTranslatorWithEnv(env_file=env_file)
            ok = self.env_translator.translate_json_file(str(input_file), str(output_file), target_lang)
            if ok:
                logger.info(f"Saved translation to {output_file}")
                self.translated_count += 1
                return True
            else:
                logger.error(f"Translation failed for {translator_dir.name} -> {target_lang}")
                self.error_count += 1
                return False
        except Exception as e:
            logger.error(f"Error translating {translator_dir.name} -> {target_lang}: {e}")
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
        # Apply optional limit for smoke testing
        if isinstance(self.limit_per_language, int) and self.limit_per_language > 0:
            original_len = len(pending)
            pending = pending[: self.limit_per_language]
            logger.info(f"Applying limit: processing first {len(pending)}/{original_len} items for {language}")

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

            # Start marker per translator
            start_msg = f"🟢 开始翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}）"
            print(f"\n{start_msg}")
            logger.info(start_msg)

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
                # End marker for already-existing case
                end_msg = f"🔵 结束翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}） - 状态: 已存在，跳过"
                print(end_msg)
                logger.info(end_msg)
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

            # End marker per translator with result
            result_text = '成功' if success else '失败'
            end_msg = f"\n🔵 结束翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}） - 结果: {result_text}"
            print(end_msg)
            logger.info(end_msg)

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

        # Load priority list
        self.load_priority_list()
        if self.priority_ids:
            print(f"📋 Loaded {len(self.priority_ids)} priority translator IDs from prioriz_id_list.txt")
        print(f"{'='*60}\n")

        # Load existing progress
        progress = self.read_progress()

        # Print initial progress overview
        print(f"📈 CURRENT TRANSLATION OVERVIEW:")
        overview_langs = [c for c in self.csv_lang_order if c in LANGUAGES]
        if not overview_langs:
            overview_langs = list(LANGUAGES.keys())
        for lang in overview_langs:
            lang_name = LANGUAGES[lang]
            completed = sum(1 for p in progress.values() if p.get(lang) == 'done')
            percentage = (completed / len(self.translators) * 100) if len(self.translators) > 0 else 0
            status = "✅" if percentage == 100 else f"📊 {percentage:.1f}%"
            print(f"  {lang_name:20} ({lang}): {completed:3d}/{len(self.translators):3d} {status}")

        # Determine languages to process (use CSV column order if no CLI args)
        if target_languages:
            languages_to_process = target_languages
        else:
            # Respect CSV left-to-right order, filtered to supported languages
            languages_to_process = [c for c in self.csv_lang_order if c in LANGUAGES]
            if not languages_to_process:
                languages_to_process = list(LANGUAGES.keys())

        print(f"\n🎯 Languages to process: {[LANGUAGES[lang] for lang in languages_to_process]}")
        print(f"⚡ Starting translation process...\n")
        # Ensure API configuration is loaded
        if not self._load_api_config():
            print("❌ 未找到 API 配置。请在 migrate_temp/.env 配置 API_BASE_URL、API_KEY、API_MODEL 后重试。")
            return
        # Start global timer and heartbeat
        self.run_start_time = time.time()
        logger.info(f"Run started at {datetime.fromtimestamp(self.run_start_time).isoformat()}")
        self.start_heartbeat(interval=10)

        # Process by translator (row-major): for each translator id, iterate languages
        try:
            # Build ordered list of translator IDs (priority first, then CSV, then filesystem)
            ordered_ids = self.get_ordered_translator_ids()

            # Optional limit for smoke testing applies to number of translators
            max_items = self.limit_per_language if (isinstance(self.limit_per_language, int) and self.limit_per_language > 0) else None
            total_translators = len(ordered_ids) if max_items is None else min(len(ordered_ids), max_items)
            if max_items is not None:
                ordered_ids = ordered_ids[:max_items]
                logger.info(f"Applying translator limit: processing first {len(ordered_ids)} translators")

            # Print priority summary
            if self.priority_ids:
                priority_in_current = sum(1 for tid in ordered_ids[:total_translators] if tid in self.priority_ids)
                print(f"\n🧭 Processing order: By translator (row-major), {total_translators} translators")
                print(f"   🎯 Priority IDs: {priority_in_current}/{len(self.priority_ids)} in current batch")
            else:
                print(f"\n🧭 Processing order: By translator (row-major), {total_translators} translators")

            for t_idx, translator_id in enumerate(ordered_ids[:total_translators], 1):
                translator_dir = self.data_dir / translator_id
                if not translator_dir.exists() or not translator_dir.is_dir():
                    logger.warning(f"Translator directory missing: {translator_dir}")
                    continue

                print(f"\n🗂️  [{t_idx}/{total_translators}] Translator: {translator_id}")

                for l_idx, language in enumerate(languages_to_process, 1):
                    # Start marker
                    start_msg = f"🟢 开始翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}）"
                    print(start_msg)
                    logger.info(start_msg)

                    # Only trust CSV for completion state
                    if progress.get(translator_id, {}).get(language) == 'done':
                        if translator_id not in progress:
                            progress[translator_id] = {}
                        # Already done per CSV; ensure file is not regenerated and move on
                        self.write_progress(progress)
                        end_msg = f"🔵 结束翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}） - 状态: CSV已标记完成，跳过"
                        print(end_msg)
                        logger.info(end_msg)
                        continue

                    # Start estimated progress bar (200s baseline per translation)
                    self.start_estimated_progress(
                        label=f"翻译中 {translator_id} -> {language}", estimate_seconds=200
                    )
                    ok = False
                    try:
                        ok = self.translate_translator(translator_dir, language)
                    finally:
                        # Stop the estimated progress bar regardless of success/failure
                        self.stop_estimated_progress()
                    if translator_id not in progress:
                        progress[translator_id] = {}
                    if ok:
                        progress[translator_id][language] = 'done'
                        logger.info(f"✓ Successfully translated {translator_id} -> {language}")
                    else:
                        logger.warning(f"⚠ Failed to translate {translator_id} -> {language}")

                    # Persist progress after each language
                    self.write_progress(progress)

                    # End marker per language
                    result_text = '成功' if ok else '失败'
                    end_msg = f"🔵 结束翻译: {translator_id}（语言: {language} - {LANGUAGES[language]}） - 结果: {result_text}"
                    print(end_msg)
                    logger.info(end_msg)

                # Periodic summary progress for translators
                if (t_idx % 5) == 0 or t_idx == total_translators:
                    done_counts = {lang: sum(1 for p in progress.values() if p.get(lang) == 'done') for lang in languages_to_process}
                    print(f"📈 Progress after {t_idx}/{total_translators} translators: " + 
                          ", ".join([f"{LANGUAGES[lang]} {done_counts[lang]}" for lang in languages_to_process]))

        except KeyboardInterrupt:
            print(f"\n\n⏸️ Translation interrupted by user")
            print(f"💾 Progress has been saved to {self.progress_file}")
            print(f"🔄 Run the script again to resume from where you left off")
            logger.info(f"\nTranslation interrupted by user")
            logger.info(f"Progress has been saved to {self.progress_file}")
            logger.info(f"Run the script again to resume from where you left off")
            self.write_progress(progress)
            # Stop heartbeat on interruption
            self.stop_heartbeat()
            return
        except Exception as e:
            print(f"❌ Error during by-translator processing: {e}")
            logger.error(f"Error during by-translator processing: {e}")

        # Stop heartbeat and print final runtime
        self.stop_heartbeat()
        print(f"\n🎊 Translation process completed!")
        if self.run_start_time is not None:
            total_seconds = int(time.time() - self.run_start_time)
        else:
            total_seconds = 0
        logger.info(f"Run finished (duration: {total_seconds}s)")
        print(f"⏱️ 本次翻译完成一共用时 {total_seconds} 秒，感谢耐心等待。")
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
    import argparse

    parser = argparse.ArgumentParser(description='Comprehensive Translation Manager')
    parser.add_argument('--limit', type=int, default=None, help='Process only first N items per language')
    parser.add_argument('languages', nargs='*', help='Target language codes (default: from CSV order)')
    args = parser.parse_args()

    target_languages = args.languages if args.languages else None
    if target_languages:
        logger.info(f"Target languages from command line: {target_languages}")

    # Create and run translation manager
    manager = TranslationManager()
    manager.limit_per_language = args.limit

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
