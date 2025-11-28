#!/usr/bin/env python3
"""
测试使用.env配置的翻译器
"""

import os
import sys
from translate_with_env import JSONTranslatorWithEnv

def main():
    print("测试使用.env配置的翻译器")
    print("=" * 60)

    # 创建翻译器（会自动读取.env文件）
    translator = JSONTranslatorWithEnv()

    # 输入和输出文件
    input_file = 'translator_data/shovel-knight/en.json'
    output_file = 'translator_data/shovel-knight/es.json'

    # 测试翻译
    success = translator.translate_json_file(
        input_file=input_file,
        output_file=output_file,
        target_lang='es'
    )

    if success:
        print("\n✅ 使用.env配置的翻译测试成功！")
    else:
        print("\n❌ 翻译失败！")
        sys.exit(1)

if __name__ == "__main__":
    main()