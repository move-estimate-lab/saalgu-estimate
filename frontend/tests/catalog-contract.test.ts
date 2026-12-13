import { expect, test } from 'vitest';
import { catalogGroups, itemCatalog, itemWork } from '@move-estimate-lab/quote-domain';
import { catalogCategories } from '../src/entities/inventory/model/catalog-display';
import { missingSpecification } from '../src/entities/inventory/model/missing-specification';
import { specificationOptions } from '../src/features/inventory/adapter/specification-options';
import { createInventorySteps } from '../src/features/inventory/inventory-steps';
import { matchingInventory } from '../src/features/inventory/inventory-search';
import { addChosenItem } from '../src/features/inventory/model/items';
import type { InventoryItem } from '../src/entities/inventory/model/types';

test('품목, 검색과 편집기가 같은 분류와 선택 가능 범위를 사용한다', () => {
  const names = catalogCategories.flatMap(group => group.names);
  expect(new Set(names).size).toBe(names.length);
  expect(names.sort()).toEqual(Object.values(catalogGroups).flatMap(Object.keys).sort());
  for (const { label, names } of catalogCategories) {
    for (const name of names) {
      const matches = matchingInventory(name).filter(match => match.name === name);
      expect(matches, name).toEqual([expect.objectContaining({ name, category: label })]);
    }
  }
});

// Enumerate real actions, not private option indices. Notice if one new SKU
// becomes unreachable because two human-readable sizes collapse to one label.
function selectable(name: string) {
  const model = specificationOptions({ name });
  if (!model) return [name];
  const selected = new Set<string>();
  const first = createInventorySteps(model, true).view('');
  const kinds = first.choosingSize ? [null] : first.options.filter((option) => option.action.kind);
  for (const kind of kinds) {
    const steps = createInventorySteps(model, true);
    if (kind) steps.choose(kind.action);
    const next = steps.view('');
    if (next.ready) selected.add(steps.result()!.specification);
    if (!next.choosingSize) continue;
    for (const option of next.options) {
      if (!option.action.size) continue;
      steps.choose(option.action);
      selected.add(steps.result()!.specification);
    }
  }
  return [...selected].sort();
}

test('모든 종류와 규격을 선택하고 다시 열어도 수량과 출발·도착 작업 범위가 일치한다', () => {
  for (const [name, variants] of itemCatalog.families) {
    expect(selectable(name), name).toEqual(variants.map(v => v.name).sort());
    for (const variant of variants) {
      const rows: InventoryItem[] = [];
      const selection = { specification: variant.name };
      expect(addChosenItem(rows, name, selection, 2)).toBe(0);
      expect(rows[0].count).toBe(2);
      const options = specificationOptions(rows[0]);
      if (options) {
        const editor = createInventorySteps(options, false);
        const view = editor.view('');
        if (!view.ready) {
          // On the kind screen the previously chosen answer is highlighted.
          // Reselecting it should retain every compatible capacity.
          const current = view.options.find(option => option.picked);
          expect(current, variant.name).toBeDefined();
          editor.choose(current!.action);
        }
        expect(editor.result()?.specification, variant.name).toEqual(variant.name);
      }
      expect(missingSpecification(rows[0]), variant.name).toBeUndefined();
      expect(itemWork.capabilities(rows[0]), variant.name).toEqual({
        disassembly: Boolean(variant.canDisassemble),
        install: Boolean(variant.canInstall),
      });
    }
  }
});
