#!/usr/bin/env python3
"""
测试翻译脚本 - 翻译 google-translated-100-times-translator 的 en.json 到西班牙语
"""

import os
import sys
from translate_json import JSONTranslator

def main():
    # 设置环境变量
    api_key = os.getenv('NEXT_PUBLIC_DEEPSEEK_API_KEY')
    if not api_key:
        raise SystemExit('NEXT_PUBLIC_DEEPSEEK_API_KEY is required')

    # 创建翻译器
    translator = JSONTranslator(
        api_key=api_key,
        base_url='https://api.deepseek.com',
        model='deepseek-chat'
    )

    # 输入和输出文件
    input_file = 'translator_data/google-translated-100-times-translator/en.json'
    output_file = 'translator_data/google-translated-100-times-translator/es.json'

    # 测试翻译
    print("开始测试翻译...")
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