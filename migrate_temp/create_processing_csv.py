#!/usr/bin/env python3
"""
Create a processing.csv file to track translation progress
"""
import csv
import os
from pathlib import Path

# Define languages to track
LANGUAGES = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'zh-tw': 'Traditional Chinese',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ja': 'Japanese',
    'ko': 'Korean'
}

def check_translation_progress(translator_dir):
    """Check which languages are translated for a given translator"""
    progress = {}

    for lang_code in LANGUAGES.keys():
        json_file = translator_dir / f"{lang_code}.json"
        if json_file.exists():
            progress[lang_code] = 'done'
        else:
            progress[lang_code] = None

    return progress

def main():
    # Path to translator data
    translator_data_path = Path("translator_data")

    if not translator_data_path.exists():
        print(f"Error: {translator_data_path} directory not found!")
        return

    # Get all translator directories
    translator_dirs = [d for d in translator_data_path.iterdir() if d.is_dir()]
    translator_dirs.sort()

    print(f"Found {len(translator_dirs)} translator directories")

    # Prepare CSV data
    rows = []

    # Header row
    header = ['main_id'] + list(LANGUAGES.keys())
    rows.append(header)

    # Data rows
    for translator_dir in translator_dirs:
        translator_id = translator_dir.name
        progress = check_translation_progress(translator_dir)

        row = [translator_id]
        for lang_code in LANGUAGES.keys():
            row.append(progress.get(lang_code, None))

        rows.append(row)

    # Write to CSV
    csv_path = "processing.csv"
    with open(csv_path, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        writer.writerows(rows)

    print(f"\nCreated {csv_path} with {len(rows)-1} translators")

    # Print summary statistics
    print("\nTranslation progress summary:")
    stats = {lang: 0 for lang in LANGUAGES.keys()}

    for row in rows[1:]:  # Skip header
        for i, lang in enumerate(LANGUAGES.keys()):
            if row[i+1] == 'done':
                stats[lang] += 1

    for lang, count in stats.items():
        percentage = (count / len(translator_dirs)) * 100 if translator_dirs else 0
        print(f"  {LANGUAGES[lang]} ({lang}): {count}/{len(translator_dirs)} ({percentage:.1f}%)")

if __name__ == "__main__":
    main()