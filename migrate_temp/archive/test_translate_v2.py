#!/usr/bin/env python3
"""
测试新版翻译脚本 - 整体翻译JSON文件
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
    input_file = 'translator_data/google-translated-100-times-translator/en.json'
    output_file = 'translator_data/google-translated-100-times-translator/es_v2.json'

    # 测试翻译
    print("开始测试整体翻译...")
    print("新版本特点：")
    print("- 一次性翻译整个JSON对象")
    print("- 保持上下文一致性")
    print("- 自动验证JSON结构")
    print("- 智能识别需要翻译的字段")
    print("-" * 60)

    success = translator.translate_json_file(
        input_file=input_file,
        output_file=output_file,
        target_lang='es'
    )

    if success:
        print("\n✅ 翻译成功！")
        print(f"输出文件: {output_file}")
    else:
        print("\n❌ 翻译失败！")
        sys.exit(1)

if __name__ == "__main__":
    main()