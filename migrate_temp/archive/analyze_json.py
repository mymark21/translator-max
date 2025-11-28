#!/usr/bin/env python3
"""
解析大型 JSON 文件的结构和内容
用于分析 translators-setting.json 文件
"""

import json
import sys
from pathlib import Path

def analyze_json_structure(file_path, max_lines=10, sample_size=1):
    """
    分析大型 JSON 文件的结构

    Args:
        file_path: JSON 文件路径
        max_lines: 显示的最大行数
        sample_size: 每个数组显示的样本数量
    """
    print(f"分析文件: {file_path}")
    print(f"文件大小: {Path(file_path).stat().st_size / (1024*1024):.1f} MB")
    print("=" * 60)

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            # 读取前几行来查看结构
            print("\n前几行内容:")
            print("-" * 40)
            for i, line in enumerate(f):
                if i >= max_lines:
                    break
                print(f"{i+1:3d}: {line.rstrip()}")

            # 重置文件指针
            f.seek(0)

            # 解析 JSON 结构
            print("\nJSON 结构分析:")
            print("-" * 40)
            data = json.load(f)

            def analyze_structure(obj, indent=0):
                """递归分析对象结构"""
                prefix = "  " * indent

                if isinstance(obj, dict):
                    for key, value in obj.items():
                        if isinstance(value, dict):
                            print(f"{prefix}{key}: {{object}}")
                            analyze_structure(value, indent + 1)
                        elif isinstance(value, list):
                            print(f"{prefix}{key}: [array] (长度: {len(value)})")
                            if len(value) > 0:
                                analyze_structure(value[0], indent + 1)
                        else:
                            print(f"{prefix}{key}: {type(value).__name__} = {str(value)[:100]}...")

                elif isinstance(obj, list) and len(obj) > 0:
                    print(f"{prefix}[数组元素] (总数: {len(obj)})")
                    # 只分析第一个元素
                    analyze_structure(obj[0], indent + 1)

            # 分析结构
            analyze_structure(data)

            # 统计信息
            print("\n统计信息:")
            print("-" * 40)
            if 'translators' in data:
                translators = data['translators']
                print(f"翻译器总数: {len(translators)}")

                # 统计各语言的翻译器数量
                locales_count = {}
                for translator in translators:
                    if 'locales' in translator:
                        for locale in translator['locales']:
                            locales_count[locale] = locales_count.get(locale, 0) + 1

                print(f"\n支持的语言:")
                for locale, count in sorted(locales_count.items()):
                    print(f"  {locale}: {count} 个翻译器")

                # 显示前几个翻译器的 ID
                print(f"\n前 5 个翻译器 ID:")
                for i, translator in enumerate(translators[:5]):
                    print(f"  {i+1}. {translator.get('id', 'N/A')}")

            return True

    except json.JSONDecodeError as e:
        print(f"JSON 解析错误: {e}")
        return False
    except Exception as e:
        print(f"错误: {e}")
        return False

def peek_file_content(file_path, lines=20):
    """查看文件的前几行内容（不解析 JSON）"""
    print(f"\n查看文件前 {lines} 行原始内容:")
    print("-" * 60)

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            for i, line in enumerate(f):
                if i >= lines:
                    break
                # 截断过长的行
                line_display = line[:200] + "..." if len(line) > 200 else line.rstrip()
                print(f"{i+1:3d}: {line_display}")
    except Exception as e:
        print(f"错误: {e}")

if __name__ == "__main__":
    file_path = "../data/translators-setting.json"

    # 先查看原始内容
    peek_file_content(file_path, lines=10)

    print("\n" + "=" * 60)

    # 分析 JSON 结构
    success = analyze_json_structure(file_path, max_lines=10)

    if success:
        print("\n✅ 文件分析成功完成!")
    else:
        print("\n❌ 文件分析失败!")
        sys.exit(1)