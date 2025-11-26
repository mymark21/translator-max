#!/usr/bin/env python3
"""
Test script to demonstrate the progress display functionality
"""
import time
import sys
from pathlib import Path

# Add current directory to path to import our modules
sys.path.insert(0, str(Path(__file__).parent))

from comprehensive_translation_manager import TranslationManager

# Mock translation method for testing
def mock_translate_text(self, text: str, target_lang: str, max_retries: int = 3):
    """Mock translation that simulates API delay"""
    time.sleep(0.1)  # Simulate API call
    return f"[{target_lang.upper()}] {text}"

# Monkey patch the translate method for testing
TranslationManager.translate_text = mock_translate_text

def test_progress_display():
    """Test the progress display functionality"""
    print("🧪 Testing Progress Display Functionality\n")

    # Create a test manager
    manager = TranslationManager()

    # Load actual translators (we'll use real data structure but mock translations)
    if not manager.load_translators():
        print("❌ Could not load translators")
        return

    # Limit to first 5 translators for testing
    manager.translators = manager.translators[:5]
    print(f"📋 Testing with {len(manager.translators)} translators\n")

    # Create a mock progress with some existing data
    mock_progress = {}
    for i, translator_dir in enumerate(manager.translators):
        translator_id = translator_dir.name
        mock_progress[translator_id] = {
            'es': 'done' if i < 2 else None,  # First 2 already done
            'fr': 'done' if i < 1 else None,  # First 1 already done
        }

    print("📊 Initial progress:")
    print("  Spanish (es): 2/5 done")
    print("  French (fr): 1/5 done\n")

    # Test progress bar display
    print("🎯 Testing progress bar display:")
    for i in range(6):
        manager.print_progress_bar(
            i, 5,
            prefix=f'Step {i}',
            suffix=f'({i}/5) - {"Test" if i < 5 else "Complete"}'
        )
        time.sleep(0.5)
    print("\n")

    # Test detailed progress display
    print("📈 Testing detailed progress display:")
    manager.start_time = time.time() - 10  # Simulate 10 seconds elapsed
    manager.translated_count = 3
    manager.error_count = 1
    manager.print_detailed_progress(
        completed=3,
        total=5,
        translator_id="test-translator",
        language="es"
    )

    print("✅ Progress display test completed!\n")
    print("Run the actual translation script to see full progress visualization:")
    print("python comprehensive_translation_manager.py es")

if __name__ == "__main__":
    test_progress_display()