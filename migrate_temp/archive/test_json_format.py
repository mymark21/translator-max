#!/usr/bin/env python3
"""
测试强制JSON格式的翻译器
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
    input_file = 'translator_data/khuzdul-translator/en.json'
    output_file = 'translator_data/khuzdul-translator/es.json'

    # 测试翻译
    print("开始测试强制JSON格式翻译...")
    print("新特性：")
    print("- 使用 response_format={'type': 'json_object'} 强制JSON输出")
    print("- OpenAI SDK保证返回有效JSON")
    print("- 不需要清理markdown标记")
    print("- 更可靠的解析")
    print("-" * 60)

    success = translator.translate_json_file(
        input_file=input_file,
        output_file=output_file,
        target_lang='es'
    )

    if success:
        print("\n✅ 翻译成功！")
        print(f"输出文件: {output_file}")

        # 验证输出文件是否为有效JSON
        try:
            with open(output_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            print(f"\n✅ 输出文件是有效的JSON")
            print(f"包含字段: {list(data.keys())}")
        except json.JSONDecodeError as e:
            print(f"\n❌ 输出文件JSON解析失败: {e}")
    else:
        print("\n❌ 翻译失败！")
        sys.exit(1)

if __name__ == "__main__":
    main()