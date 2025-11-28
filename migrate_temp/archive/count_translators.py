#!/usr/bin/env python3
"""
统计翻译器数量并检查重复ID
"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

def analyze_translators(file_path):
    """
    分析翻译器数据：
    1. 统计总数组中的数量
    2. 统计唯一ID数量
    3. 查找重复ID
    4. 检查缺失ID的字段
    """
    print(f"分析文件: {file_path}")
    print(f"文件大小: {Path(file_path).stat().st_size / (1024*1024):.1f} MB")
    print("=" * 60)

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

            # 获取翻译器数组
            translators = data.get('translators', [])

            # 1. 统计总数
            total_count = len(translators)
            print(f"\n1. 数组中的翻译器总数: {total_count}")

            # 2. 收集所有ID
            all_ids = []
            missing_id_translators = []
            id_counter = Counter()
            id_positions = defaultdict(list)

            for idx, translator in enumerate(translators):
                # 检查是否有ID字段
                if 'id' in translator and translator['id']:
                    translator_id = translator['id']
                    all_ids.append(translator_id)
                    id_counter[translator_id] += 1
                    id_positions[translator_id].append(idx)
                else:
                    missing_id_translators.append(idx)

            # 3. 统计唯一ID
            unique_ids = set(all_ids)
            unique_count = len(unique_ids)
            print(f"\n2. 唯一ID数量: {unique_count}")

            # 4. 查找重复ID
            duplicates = {id_: count for id_, count in id_counter.items() if count > 1}
            duplicate_count = len(duplicates)

            print(f"\n3. 重复ID统计:")
            print(f"   - 重复的ID数量: {duplicate_count}")

            if duplicate_count > 0:
                print(f"\n   重复的ID详情:")
                for id_, count in sorted(duplicates.items()):
                    positions = id_positions[id_]
                    print(f"   - '{id_}': 出现 {count} 次 (位置: {positions})")

                    # 显示重复翻译器的详情
                    for pos in positions:
                        translator = translators[pos]
                        print(f"     位置 {pos}: name='{translator.get('name', 'N/A')}', "
                              f"shortDescription='{translator.get('shortDescription', 'N/A')[:50]}...'")
            else:
                print("   ✅ 没有重复的ID")

            # 5. 检查缺失ID
            if missing_id_translators:
                print(f"\n4. 缺失ID的翻译器:")
                for idx in missing_id_translators:
                    translator = translators[idx]
                    print(f"   - 位置 {idx}: name='{translator.get('name', 'N/A')}'")
            else:
                print("\n4. ✅ 所有翻译器都有ID")

            # 6. 对比统计
            print(f"\n5. 对比统计:")
            print(f"   - 数组数量: {total_count}")
            print(f"   - 唯一ID数量: {unique_count}")
            print(f"   - 差异: {total_count - unique_count}")

            if total_count == unique_count:
                print("   ✅ 数组数量等于唯一ID数量，没有重复")
            else:
                print(f"   ⚠️  数组数量不等于唯一ID数量，有 {total_count - unique_count} 个重复项")

            # 7. 显示所有ID的前20个
            print(f"\n6. 前20个翻译器ID:")
            for idx, id_ in enumerate(all_ids[:20]):
                print(f"   {idx+1:2d}. {id_}")

            # 8. ID前缀统计
            prefix_counter = Counter()
            for id_ in all_ids:
                # 按连字符分割，取第一个词作为前缀
                prefix = id_.split('-')[0] if '-' in id_ else id_
                prefix_counter[prefix] += 1

            print(f"\n7. ID前缀统计 (显示前10个):")
            for prefix, count in prefix_counter.most_common(10):
                print(f"   - '{prefix}': {count} 个")

            return {
                'total_count': total_count,
                'unique_count': unique_count,
                'duplicate_count': duplicate_count,
                'missing_id_count': len(missing_id_translators),
                'duplicates': duplicates,
                'all_ids': all_ids
            }

    except Exception as e:
        print(f"❌ 错误: {e}")
        return None

def save_ids_to_file(translator_ids, filename="translator_ids.txt"):
    """保存所有ID到文件"""
    try:
        with open(filename, 'w', encoding='utf-8') as f:
            f.write("# All Translator IDs\n")
            f.write("# Total: {}\n\n".format(len(translator_ids)))

            for i, id_ in enumerate(translator_ids, 1):
                f.write(f"{i:4d}. {id_}\n")

        print(f"\n✅ 所有ID已保存到: {filename}")
        print(f"   总数: {len(translator_ids)} 个ID")
    except Exception as e:
        print(f"\n❌ 保存ID文件失败: {e}")

if __name__ == "__main__":
    file_path = "../data/translators-setting.json"

    # 分析翻译器
    result = analyze_translators(file_path)

    if result:
        # 保存ID到文件
        save_ids_to_file(result['all_ids'])

        # 保存重复ID到单独文件
        if result['duplicates']:
            duplicate_filename = "duplicate_ids.txt"
            with open(duplicate_filename, 'w', encoding='utf-8') as f:
                f.write("# Duplicate Translator IDs\n")
                f.write("# Total duplicates: {}\n\n".format(result['duplicate_count']))

                for id_, count in sorted(result['duplicates'].items()):
                    f.write(f"{id_}: {count} times\n")

            print(f"\n✅ 重复ID已保存到: {duplicate_filename}")

        print("\n" + "=" * 60)
        print("✅ 分析完成!")
    else:
        print("\n❌ 分析失败!")
        sys.exit(1)