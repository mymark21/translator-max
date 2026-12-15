#!/usr/bin/env python3
"""
测试优化后的翻译脚本 - 更简洁的prompt
"""

import os
import sys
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
    output_file = 'translator_data/not-angry-guy/es.json'

    # 测试翻译
    print("开始测试优化后的翻译脚本...")
    print("优化特点：")
    print("- 更简洁的prompt（移除了不必要的字段列表）")
    print("- 明确指出哪些字段不要翻译")
    print("- 让AI自行判断哪些需要翻译")
    print("-" * 60)

    success = translator.translate_json_file(
        input_file=input_file,
        output_file=output_file,
        target_lang='es'
    )

    if success:
        print("\n✅ 翻译成功！")
        print(f"输出文件: {output_file}")

        # 读取并显示部分结果
        with open(output_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
            print(f"\n示例翻译:")
            print(f"  name: {data.get('name', 'N/A')}")
            print(f"  shortDescription: {data.get('shortDescription', 'N/A')[:100]}...")
    else:
        print("\n❌ 翻译失败！")
        sys.exit(1)

if __name__ == "__main__":
    import json