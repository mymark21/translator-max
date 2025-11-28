#!/usr/bin/env python3
"""
JSON文件翻译器
使用DeepSeek API翻译JSON文件中的文本值
保持key不变，只翻译value

使用方法:
    python3 translate_json.py input.json --lang es
    python3 translate_json.py input.json --target-language es --api-key YOUR_KEY
"""

import json
import os
import sys
import time
import argparse
from pathlib import Path
from typing import Dict, Any, Optional, List
import openai
from openai import OpenAI

class JSONTranslator:
    """JSON文件翻译器"""

    # 需要跳过的key（这些key不需要翻译）
    SKIP_KEYS = {
        'id', 'createdAt', 'updatedAt', 'category',
        'metadata', 'migratedFrom', 'migratedAt', 'originalIndex'
    }

    # Markdown格式的内容需要特殊处理
    MARKDOWN_FIELDS = {'description'}

    def __init__(self, api_key: str, base_url: str = "https://api.deepseek.com", model: str = "deepseek-chat"):
        """
        初始化翻译器

        Args:
            api_key: DeepSeek API密钥
            base_url: API基础URL
            model: 使用的模型名称
        """
        self.client = OpenAI(
            api_key=api_key,
            base_url=base_url
        )
        self.model = model
        self.translation_cache = {}  # 缓存已翻译的内容

    def should_translate_key(self, key: str) -> bool:
        """判断某个key是否需要翻译"""
        return key not in self.SKIP_KEYS

    def create_translation_prompt(self, text: str, target_lang: str, field_name: str = None) -> str:
        """
        创建翻译提示词

        Args:
            text: 要翻译的文本
            target_lang: 目标语言代码（如 es, fr, de）
            field_name: 字段名（用于特殊处理）

        Returns:
            完整的提示词
        """
        language_map = {
            'es': 'Spanish',
            'fr': 'French',
            'de': 'German',
            'zh-tw': 'Traditional Chinese',
            'it': 'Italian',
            'pt': 'Portuguese',
            'ja': 'Japanese',
            'ko': 'Korean'
        }

        target_language = language_map.get(target_lang, target_lang)

        # 如果是Markdown内容，保持格式
        if field_name in self.MARKDOWN_FIELDS:
            return f"""Translate the following Markdown content to {target_language}.

IMPORTANT RULES:
1. Keep ALL Markdown formatting unchanged (headers, bold, italic, lists, tables, links, etc.)
2. Only translate the text content within the Markdown structure
3. Preserve all special characters like #, *, -, |, [], (), etc.
4. Do NOT translate any code blocks or technical terms unless they are regular text
5. Maintain the same structure and line breaks

Content to translate:
{text}

Translation:"""
        else:
            # 普通文本翻译
            return f"""Translate the following text to {target_language}.

IMPORTANT:
- Keep the meaning and tone consistent
- For technical terms or brand names, use appropriate equivalents
- Maintain professional tone where applicable

Text to translate:
{text}

Translation:"""

    def translate_text(self, text: str, target_lang: str, field_name: str = None) -> str:
        """
        翻译单个文本

        Args:
            text: 要翻译的文本
            target_lang: 目标语言
            field_name: 字段名

        Returns:
            翻译后的文本
        """
        # 检查缓存
        cache_key = f"{text[:100]}_{target_lang}"
        if cache_key in self.translation_cache:
            return self.translation_cache[cache_key]

        # 跳过空值或纯数字
        if not text or text.isdigit() or len(text.strip()) < 2:
            return text

        try:
            prompt = self.create_translation_prompt(text, target_lang, field_name)

            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "role": "system", "content": "You are a professional translator. Translate accurately while preserving the original meaning, tone, and formatting."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,  # 稍低的温度确保翻译一致性
                max_tokens=4000
            )

            translated = response.choices[0].message.content.strip()

            # 缓存结果
            self.translation_cache[cache_key] = translated

            # 添加延迟避免API限制
            time.sleep(0.1)

            return translated

        except Exception as e:
            print(f"翻译错误: {e}")
            print(f"原文: {text[:100]}...")
            return text  # 返回原文

    def translate_value(self, value: Any, target_lang: str, key: str = None) -> Any:
        """
        递归翻译JSON值

        Args:
            value: JSON值
            target_lang: 目标语言
            key: 当前的key

        Returns:
            翻译后的值
        """
        if isinstance(value, str):
            if self.should_translate_key(key):
                return self.translate_text(value, target_lang, key)
            return value

        elif isinstance(value, dict):
            translated_dict = {}
            for k, v in value.items():
                translated_dict[k] = self.translate_value(v, target_lang, k)
            return translated_dict

        elif isinstance(value, list):
            return [self.translate_value(item, target_lang) for item in value]

        else:
            return value

    def translate_json_file(self, input_file: str, output_file: str, target_lang: str) -> bool:
        """
        翻译JSON文件

        Args:
            input_file: 输入文件路径
            output_file: 输出文件路径
            target_lang: 目标语言代码

        Returns:
            是否成功
        """
        print(f"开始翻译文件: {input_file}")
        print(f"目标语言: {target_lang}")
        print(f"输出文件: {output_file}")
        print("-" * 60)

        try:
            # 读取输入文件
            with open(input_file, 'r', encoding='utf-8') as f:
                data = json.load(f)

            print(f"读取成功，开始翻译...")

            # 翻译数据
            translated_data = self.translate_value(data, target_lang)

            # 写入输出文件
            Path(output_file).parent.mkdir(parents=True, exist_ok=True)
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(translated_data, f, ensure_ascii=False, indent=2)

            print("-" * 60)
            print(f"✅ 翻译完成！")
            print(f"输出文件: {output_file}")
            print(f"缓存条目: {len(self.translation_cache)}")

            return True

        except Exception as e:
            print(f"\n❌ 翻译失败: {e}")
            return False

def main():
    """主函数"""
    parser = argparse.ArgumentParser(description='JSON文件翻译器')
    parser.add_argument('input_file', help='输入的JSON文件路径')
    parser.add_argument('--lang', '--target-language', dest='target_lang',
                        required=True, help='目标语言代码 (es, fr, de, zh-tw, etc.)')
    parser.add_argument('--api-key', help='DeepSeek API密钥')
    parser.add_argument('--base-url', default='https://api.deepseek.com',
                        help='API基础URL')
    parser.add_argument('--model', default='deepseek-chat',
                        help='使用的模型')
    parser.add_argument('--output', help='输出文件路径（默认在输入文件同目录）')

    args = parser.parse_args()

    # 获取API密钥 - 从环境变量或参数中获取
    api_key = (args.api_key or
               os.getenv('NEXT_PUBLIC_DEEPSEEK_API_KEY') or
               os.getenv('DEEPSEEK_API_KEY'))

    if not api_key:
        print("❌ 错误: 请提供API密钥")
        print("方法1: 使用 --api-key 参数")
        print("方法2: 设置环境变量 NEXT_PUBLIC_DEEPSEEK_API_KEY")
        print("方法3: 设置环境变量 DEEPSEEK_API_KEY")
        sys.exit(1)

    # 确定输出文件路径
    if args.output:
        output_file = args.output
    else:
        input_path = Path(args.input_file)
        output_file = str(input_path.parent / f"{input_path.stem}_{args.target_lang}.json")

    # 创建翻译器并执行翻译
    translator = JSONTranslator(
        api_key=api_key,
        base_url=args.base_url,
        model=args.model
    )

    success = translator.translate_json_file(
        input_file=args.input_file,
        output_file=output_file,
        target_lang=args.target_lang
    )

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()