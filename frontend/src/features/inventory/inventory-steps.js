import { optionSearch } from '../../shared/select/services/search';
// This draft belongs to one open chooser. The caller applies its result only on confirmation.
function createInventorySteps(options, adding = false) {
  const { name, types, currentKind, currentValue, sizeOnly, sizeUnspecified, answered, count } = options;
  const multi = types.size > 1;
  let kind = currentKind || (multi ? '' : types.keys().next().value || '');
  const initialSize = types.get(kind)?.sizes.find((size) => size.value === currentValue);
  let size = sizeUnspecified ? '' : sizeOnly || initialSize?.label;
  if (size === undefined && answered) size = '';
  // A capacity may be the only answer, or part of a fully specified item.
  // Never infer compatibility from an index or a generic default label.
  const knownSize = !adding && multi && size && size !== '기본형' ? size : '';
  const matchesKnownSize = (type) =>
    Boolean(knownSize) && type.sizes.some((option) => option.label === knownSize);
  let answeredType = answered || !!sizeOnly;
  let previousTypeAnswer;
  // When the type is already known, resume at the missing size. The
  // chooser's existing back action still lets the customer change type.
  const missingSize = sizeUnspecified && types.get(kind)?.sizes.length;
  let step = multi && !missingSize ? 1 : 2;
  const typeName = (value) => (value === name && multi ? '기본 ' + value : value);
  const allSizes = [
    ...new Set(
      [...types.values()].flatMap((type) =>
        type.sizes.filter((option) => option.label !== '기본형').map((option) => option.label),
      ),
    ),
  ];
  function sizes() {
    return kind
      ? types.get(kind).sizes
      : allSizes.map((label) => ({
          label,
        }));
  }
  function view(query) {
    const first = step === 1;
    const choices = sizes();
    const search = optionSearch(query);
    const options = [];
    const add = (label, action, picked, style) =>
      options.push({
        label,
        action,
        picked,
        style,
      });
    if (!search.active) {
      if (first) {
        if (adding) {
          add('잘 모르겠어요 · 바로 담기', { kind: '', size: '', quickAdd: true }, false, 'choice-group');
          if (allSizes.length) add('규격만 입력', { kind: '' }, answeredType && !kind, 'choice-group');
        } else {
          if (knownSize && currentKind) add('규격 변경', { kind: currentKind }, false, 'choice-group');
          add(
            '잘 모르겠어요',
            { kind: '', size: knownSize, complete: true },
            answeredType && !kind,
            'choice-group',
          );
          if (!knownSize && allSizes.length) add('규격만 입력', { kind: '' }, false, 'choice-group');
        }
      } else if (choices.length)
        add(
          '잘 모르겠어요',
          {
            size: '',
          },
          size === '',
          'size-choice',
        );
    }
    if (first) {
      const byCompatibility = [...types.values()].sort(
        (left, right) => Number(matchesKnownSize(right)) - Number(matchesKnownSize(left)),
      );
      for (const type of byCompatibility) {
        if (search.matches(typeName(type.name)))
          add(
            typeName(type.name),
            matchesKnownSize(type)
              ? { kind: type.name, size: knownSize, complete: true }
              : { kind: type.name },
            answeredType && kind === type.name,
            'choice-group',
          );
      }
      if (knownSize && !currentKind && !search.active) add('규격 변경', { kind: '' }, false, 'choice-group');
      if (!options.length && search.active) {
        for (const type of types.values())
          for (const exact of type.sizes) {
            const label = typeName(type.name) + ' · ' + exact.label;
            if (search.matches(label + exact.value))
              add(
                label,
                {
                  kind: type.name,
                  size: exact.label,
                },
                false,
                'choice-group',
              );
          }
      }
    } else {
      for (const candidate of choices) {
        if (search.matches((kind || name) + candidate.label))
          add(
            candidate.label,
            {
              size: candidate.label,
            },
            candidate.label === size,
            'size-choice',
          );
      }
    }
    const typeComplete = answeredType && !choices.length;
    const ready = typeComplete || (!first && (size !== undefined || !choices.length));
    return {
      choosingSize: !first,
      correctionKinds: knownSize ? types.size : 0,
      knownSize: first ? knownSize : '',
      incompatible: knownSize && kind && !matchesKnownSize(types.get(kind)) ? knownSize : '',
      title: first
        ? name + ' 종류' + (knownSize ? ' · ' + knownSize : '')
        : choices.length
          ? (kind ? typeName(kind) : name) + ' 규격'
          : kind || name,
      step: !knownSize && multi && allSizes.length && !typeComplete ? step + ' / 2' : '',
      canGoBack: multi && !first,
      final: !first || typeComplete,
      ready,
      options,
      // Exact SKU search also serves users who know their specification in advance.
      search: first ? (knownSize ? types.size > 8 : count > 10) : choices.length > 8,
      placeholder: first ? (knownSize ? '종류 검색' : '종류나 규격 검색') : '규격 검색',
      summary: first
        ? ''
        : [
            kind ? typeName(kind) : name + ' (종류 미정)',
            size || (choices.length && size === '' ? '규격 미정' : ''),
          ]
            .filter(Boolean)
            .join(' · '),
    };
  }
  function choose(action) {
    if (Object.hasOwn(action, 'kind')) {
      previousTypeAnswer = { kind, size, answeredType };
      if (kind !== action.kind) size = undefined;
      kind = action.kind;
      answeredType = true;
      step = multi && !sizes().length ? 1 : 2;
    }
    if (Object.hasOwn(action, 'size')) size = action.size;
  }
  function result() {
    if (!view('').ready) return null;
    if (!kind)
      return {
        specification: '',
        sizeOnly: size || '',
      };
    if (!multi && !size && kind === name)
      return {
        specification: '',
        sizeOnly: '',
      };
    const type = types.get(kind);
    return {
      specification: type.sizes.find((entry) => entry.label === size)?.value ?? type.name,
      sizeOnly: '',
      sizeUnspecified: !size && type.sizes.length > 0,
    };
  }
  return {
    name,
    view,
    choose,
    result,
    back() {
      if ((size === undefined || knownSize) && previousTypeAnswer) {
        ({ kind, size, answeredType } = previousTypeAnswer);
      }
      previousTypeAnswer = undefined;
      step = 1;
    },
  };
}
export { createInventorySteps };
