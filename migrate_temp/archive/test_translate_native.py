#!/usr/bin/env python3
"""
测试本地化翻译脚本 - 强调地道表达
"""

import os
import sys
import json
from translate_json_v2 import JSONTranslatorV2

def main():
    # 从环境变量获取API密钥
    api_key = os.getenv('NEXT_PUBLIC_DEEPSEEK_API_KEY')
    if not api_key:
        raise SystemExit('NEXT_PUBLIC_DEEPSEEK_API_KEY is required')

    # 创建翻译器
    translator = JSONTranslatorV2(
        api_key=api_key,
        base_url='https://api.deepseek.com',
        model='deepseek-chat'
    )

    # 输入和输出文件
    input_file = 'translator_data/not-angry-guy/en.json'
    output_file = 'translator_data/not-angry-guy/es_native.json'

    # 测试翻译
    print("开始测试本地化翻译脚本...")
    print("本地化特点：")
    print("- 强调地道表达，避免逐字直译")
    print("- 符合目标语言母语者习惯")
    print("- 文化敏感度，处理俚语和梗")
    print("- 优先选择像母语者写的版本")
    print("-" * 60)

    success = translator.translate_json_file(
        input_file=input_file,
        output_file=output_file,
        target_lang='es'
    )

    if success:
        print("\n✅ 翻译成功！")
        print(f"输出文件: {output_file}")

        # 读取并对比
        with open(input_file, 'r', encoding='utf-8') as f:
            original = json.load(f)
        with open(output_file, 'r', encoding='utf-8') as f:
            translated = json.load(f)

        print("\n对比示例：")
        print(f"\n原标题:")
        print(f"  EN: {original.get('name', 'N/A')}")
        print(f"  ES: {translated.get('name', 'N/A')}")

        print(f"\n原简介:")
        print(f"  EN: {original.get('shortDescription', 'N/A')[:150]}...")
        print(f"\n本地化简介:")
        print(f"  ES: {translated.get('shortDescription', 'N/A')[:150]}...")
    else:
        print("\n❌ 翻译失败！")
        sys.exit(1)

if __name__ == "__main__":
    main()