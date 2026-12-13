import { createIdentifier } from '../../shared/browser/identifier';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { commitNativeOption } from '../../shared/select/commit';
import { quantityFeedback } from '../../features/inventory/controller/quantity-feedback';
import { rowQuantity } from '../../features/inventory/controller/row-quantity';
import { commitInventoryChoice } from '../../features/inventory/controller/commit-choice';
import { renderContent } from '../../shared/ui/root';
import { ChoiceDialogContent, choiceButton, choiceDialogLayout } from './ChoiceDialogContent';
import { itemQuantity } from '../../entities/inventory/model/quantity';
import { kindTip, specificationTip } from '../../entities/inventory/model/inspection';
import { readSpecificationOptions, specificationOptions } from '../../features/inventory/adapter/specification-options';
import { readSelectOptions } from '../../shared/select/adapter/native-options';
import { visibleOptionRows } from '../../shared/select/services/options';
import { optionSearch } from '../../shared/select/services/search';
import { installSelectFields } from '../../shared/ui/select/fields';
import { inventorySelectPresentation } from '../../features/inventory/adapter/specification-options';
import { createInventorySteps } from '../../features/inventory/inventory-steps';
import { scrollingOptions } from '../../shared/select/scrolling-options';
import { matchingInventory } from '../../features/inventory/inventory-search';
// Keep the form value on the original select. Dynamically rendered fields,
// optgroups, validation, and the existing input/change handlers share it.
let selectControl;
export { selectControl };
export function mountChoiceDialog(validCounts: (excludedIndex?: string) => boolean) {
  selectControl = (() => {
    let active;
    let lastChoice;
    const popup = document.createElement('dialog');
    popup.id = 'choiceSheet';
    popup.className = choiceDialogLayout;
    popup.setAttribute('aria-labelledby', 'choiceTitle');
    renderContent(
      popup,
      <ChoiceDialogContent />,
    );
    document.body.append(popup);
    const list = popup.querySelector<HTMLElement>('.choice-options');
    const search = popup.querySelector('input');
    const back = popup.querySelector<HTMLButtonElement>('[data-choice-back]');
    const progress = popup.querySelector<HTMLElement>('.choice-step');
    const footer = popup.querySelector<HTMLElement>('.choice-apply');
    const confirm = footer.querySelector<HTMLButtonElement>('.go');
    const quantity = footer.querySelector<HTMLElement>('.choice-quantity');
    const count = quantity.querySelector('input');
    function validateQuantity() {
      const valid = quantityFeedback.typing(count);
      quantity.querySelector<HTMLButtonElement>('[data-delta="-1"]').disabled = count.valueAsNumber <= itemQuantity.min;
      quantity.querySelector<HTMLButtonElement>('[data-delta="1"]').disabled =
        count.valueAsNumber >= itemQuantity.max;
      confirm.disabled = !active.ready || (!quantity.hidden && !valid);
    }
    count.addEventListener('input', validateQuantity);
    count.addEventListener('blur', () => quantityFeedback.confirm(count));
    quantity.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const delta = event.target.closest<HTMLButtonElement>('[data-delta]')?.dataset.delta;
      if (!delta) return;
      count.value = String(itemQuantity.step(count.value, Number(delta)));
      validateQuantity();
    });
    const fields = installSelectFields({
      open,
      presentation: inventorySelectPresentation,
      onFieldsChanged() {
        if (active && !(active.launch?.button || active.select).isConnected) dismiss();
      },
    });
    function open(select, restoredMarker, launch) {
      if (select?.disabled || active) return;
      const browsing = select?.hasAttribute('data-cargo-family');
      if (browsing && !validCounts()) return;
      const existing = select && rowQuantity(select);
      count.value = existing ? existing.value : '1';
      const options = launch?.options || (select?.dataset.itemTitle && readSpecificationOptions(select));
      const steps = options ? createInventorySteps(options, Boolean(launch)) : null;
      active = {
        select,
        group: null,
        editingItem: Boolean(existing),
        launch,
        steps,
        trail: [],
      };
      popup.classList.toggle('inventory-choice', !!steps || !!browsing);
      (launch?.button || fields.trigger(select)).setAttribute('aria-expanded', 'true');
      if (browsing) search.maxLength = estimateLimits.inventory.detail;
      else search.removeAttribute('maxlength');
      search.value = '';
      render();
      popup.showModal();
      focusChoice();
      // The browser's Back gesture dismisses just this transient chooser.
      if (restoredMarker) active.marker = restoredMarker;
      else if (location.protocol !== 'file:') {
        const marker = createIdentifier();
        try {
          history.pushState(
            {
              ...history.state,
              choiceSheet: marker,
            },
            '',
          );
          active.marker = marker;
          lastChoice = {
            marker,
            select,
            launch,
          };
        } catch {}
      }
    }
    function finish() {
      if (!active) return;
      const choice = active;
      const { select, index, launch } = choice;
      active = null;
      popup.close();
      if (launch) {
        launch.button.setAttribute('aria-expanded', 'false');
        if (launch.button.isConnected) {
          launch.button.focus({
            preventScroll: true,
          });
          if (choice.detail) launch.commit(choice.detail, count.valueAsNumber);
        }
        return;
      }
      fields.trigger(select)?.setAttribute('aria-expanded', 'false');
      if (!select.isConnected) return;
      fields.trigger(select)?.focus({
        preventScroll: true,
      });
      if (index !== undefined) {
        if (select.matches('[data-item-title], [data-cargo-family]')) {
          commitInventoryChoice(select, choice, count.valueAsNumber);
        } else commitNativeOption(select, index);
      }
      if (select.isConnected) fields.sync(select);
    }
    function dismiss(index?: number) {
      if (!active || active.closing) return;
      active.index = index;
      active.closing = true;
      if (active.marker && history.state?.choiceSheet === active.marker) history.back();
      else finish();
    }
    function handleBack(state) {
      if (active) {
        if (!active.closing && active.trail.length) {
          history.pushState(
            {
              ...state,
              choiceSheet: active.marker,
            },
            '',
          );
          previous();
        } else finish();
        return true;
      }
      if (!state?.choiceSheet) return false;
      if (
        lastChoice?.marker === state.choiceSheet &&
        (lastChoice.launch?.button || lastChoice.select).getClientRects().length
      )
        open(lastChoice.select, state.choiceSheet, lastChoice.launch);
      else {
        const { choiceSheet, ...page } = state;
        history.replaceState(page, '');
      }
      return true;
    }
    function render() {
      const { select, group } = active;
      delete popup.dataset.kindOnly;
      const tip = popup.querySelector<HTMLElement>('[data-item-tip]');
      tip.hidden = true;
      if (active.steps) return renderInventory();
      if (active.direct) {
        popup.querySelector('h2').textContent = active.direct;
        progress.hidden = true;
        back.hidden = false;
        back.setAttribute('aria-label', '품목 목록으로');
        search.parentElement.hidden = true;
        scrollingOptions.reset(list, []);
        updateFooter({
          final: true,
          ready: true,
          summary: '',
        });
        return;
      }
      progress.hidden = true;
      footer.hidden = true;
      list.classList.remove('with-sizes');
      const options = readSelectOptions(select);
      popup.querySelector('h2').textContent = group || fields.fieldName(select);
      back.hidden = !group;
      back.setAttribute('aria-label', '목록으로 돌아가기');
      search.placeholder = '이름이나 규격 검색';
      search.parentElement.hidden = options.length <= 10;
      if (select.hasAttribute('data-cargo-family') && optionSearch(search.value).active) {
        const indexes = new Map(
          options
            .filter((option) => !group || option.group === group)
            .map((option) => [option.value, option.index]),
        );
        const matches = matchingInventory(search.value).filter((entry) => indexes.has(entry.name));
        const rows = matches.map((entry) =>
          choiceButton({
            label: entry.specification ? entry.name + ' · ' + entry.label : entry.name,
            index: indexes.get(entry.name),
            specification: entry.specification,
          }),
        );
        if (!rows.length) {
          const other = options.find((option) => option.value === '기타');
          if (other)
            rows.push(
              choiceButton({
                label: '‘' + search.value.trim() + '’ 담기',
                customName: search.value.trim(),
                index: other.index,
              }),
            );
          else rows.push(<p key="empty" role="status">일치하는 품목이 없어요.</p>);
        }
        scrollingOptions.reset(list, rows);
        return;
      }
      const rows = visibleOptionRows(options, search.value, group);
      scrollingOptions.reset(
        list,
        rows.length ? rows.map(choiceButton) : [<p key="empty">일치하는 항목이 없어요.</p>],
      );
    }
    function renderInventory() {
      const view = active.steps.view(search.value);
      active.choices = view.options;
      // The kind and its fallback size step share an anchor, including while filtering.
      if (view.correctionKinds && view.correctionKinds <= 5)
        popup.dataset.kindOnly = view.correctionKinds <= 3 ? 'short' : 'medium';
      const name = active.steps.name;
      const tip = popup.querySelector<HTMLElement>('[data-item-tip]');
      tip.hidden = !(name && (view.knownSize || view.incompatible || view.choosingSize));
      if (!tip.hidden) tip.textContent = view.incompatible
        ? '이 종류에는 ' + view.incompatible + ' 규격이 없어요.'
        : view.knownSize ? kindTip(name) : specificationTip(name);
      popup.querySelector('h2').textContent = view.title;
      progress.hidden = !view.step;
      progress.textContent = view.step;
      back.hidden = !view.canGoBack && active.familyIndex === undefined;
      back.setAttribute('aria-label', '이전 단계');
      search.parentElement.hidden = !view.search;
      search.placeholder = view.placeholder;
      list.classList.toggle('with-sizes', view.choosingSize);
      const choices = view.options.map((choice, step) =>
        choiceButton({
          label: choice.label,
          key: (view.choosingSize ? 'size:' : 'kind:') + choice.label + ':' + step,
          selected: choice.picked,
          kind: choice.style,
          immediate: choice.action.complete || choice.action.quickAdd,
          step,
        }),
      );
      if (!choices.length && search.value) choices.push(<p key="empty">일치하는 항목이 없어요.</p>);
      scrollingOptions.reset(list, choices);
      updateFooter(view);
    }
    function updateFooter(view) {
      footer.hidden = !view.final;
      footer.querySelector('small').textContent = view.summary;
      quantity.hidden = !(active.editingItem || active.launch || active.familyIndex !== undefined);
      footer.querySelector('small').hidden = !view.summary;
      confirm.textContent = active.editingItem || quantity.hidden ? '적용' : '담기';
      active.ready = view.ready;
      validateQuantity();
    }
    function focusChoice() {
      const current = active.steps ? active.choices.findIndex(choice => choice.picked) : -1;
      if (!scrollingOptions.focusSelected(list, current)) confirm.focus({ preventScroll: true });
    }
    function rememberList(button) {
      active.trail.push({
        query: search.value,
        position: scrollingOptions.capture(list, button),
      });
    }
    function previous() {
      const parent = active.trail.pop();
      // An existing item can open on its missing size without a preceding
      // kind screen in this visit. Its header still links to that screen.
      if (!parent && !active.steps?.view('').canGoBack) return;
      if (active.familyIndex !== undefined && !active.steps?.view('').canGoBack) {
        delete active.familyIndex;
        delete active.direct;
        delete active.detail;
        count.value = '1';
        active.steps = null;
      } else if (active.steps) active.steps.back();
      else active.group = null;
      search.value = parent?.query || '';
      render();
      if (parent) scrollingOptions.restore(list, parent.position);
      else focusChoice();
    }
    function commitChoice() {
      if (!active || active.closing || !count.validity.valid) return;
      if (active.direct) return dismiss(active.familyIndex);
      const answer = active.steps?.result();
      if (!answer) return;
      if (active.launch || active.familyIndex !== undefined) {
        active.detail = answer;
        return dismiss(active.familyIndex);
      }
      const index = Array.from(active.select.options as HTMLOptionsCollection).findIndex(
        option => option.value === answer.specification,
      );
      if (index < 0) return;
      active.sizeOnly = answer.sizeOnly;
      active.sizeUnspecified = answer.sizeUnspecified;
      dismiss(index);
    }
    confirm.addEventListener('click', () => {
      if (!confirm.disabled) commitChoice();
    });
    search.addEventListener('input', () => {
      render();
      list.scrollTop = 0;
    });
    back.addEventListener('click', previous);
    popup
      .querySelector<HTMLButtonElement>('[data-choice-close]')
      .addEventListener('click', () => dismiss());
    list.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const button = e.target.closest('button');
      if (!button) return;
      if (active.steps && button.hasAttribute('data-step-option')) {
        const action = active.choices[Number(button.dataset.stepOption)].action;
        active.steps.choose(action);
        if ((action.quickAdd || action.complete) && count.validity.valid) return commitChoice();
        const view = active.steps.view(search.value);
        if (!Object.hasOwn(action, 'kind') || (view.ready && !view.canGoBack)) {
          const position = scrollingOptions.capture(list, button);
          renderInventory();
          scrollingOptions.restore(list, position);
          return;
        }
        rememberList(button);
        search.value = '';
        render();
        focusChoice();
        return;
      }
      if (button.hasAttribute('data-index')) {
        const index = Number(button.dataset.index);
        const family = active.select.options[index].value;
        if (family && active.select.hasAttribute('data-cargo-family')) {
          const specification = button.dataset.specification;
          const options = specification ? null : specificationOptions({ name: family });
          if (!options && !specification) {
            active.customName = button.dataset.customName;
            return dismiss(index);
          }
          rememberList(button);
          active.familyIndex = index;
          if (options) {
            active.steps = createInventorySteps(options, true);
          } else {
            active.direct = button.textContent;
            active.detail = { specification };
          }
          search.value = '';
          render();
          focusChoice();
          return;
        }
        return dismiss(index);
      }
      if (button.dataset.group) {
        rememberList(button);
        active.group = button.dataset.group;
        search.value = '';
        render();
        list.scrollTop = 0;
        list.querySelector('button')?.focus({
          preventScroll: true,
        });
      }
    });
    popup.addEventListener('cancel', (e) => {
      e.preventDefault();
      dismiss();
    });
    popup.addEventListener('click', (e) => {
      if (e.target !== popup) return;
      const r = popup.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dismiss();
    });
    popup.addEventListener('keydown', (e) => {
      if (
        e.defaultPrevented ||
        !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) ||
        e.target === count ||
        (e.target === search && !e.key.startsWith('Arrow'))
      )
        return;
      const buttons = [...list.querySelectorAll('button')];
      if (!buttons.length) return;
      e.preventDefault();
      const i = e.target instanceof HTMLButtonElement ? buttons.indexOf(e.target) : -1;
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? buttons.length - 1
            : Math.max(0, Math.min(buttons.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      buttons[next].focus();
    });
    function pickItem(button, name, commit) {
      const options = specificationOptions({ name });
      if (options) open(null, undefined, { button, commit, options });
      else commit();
    }
    return {
      handleBack,
      openField: (field: HTMLSelectElement) => open(field, undefined, undefined),
      sync: fields.sync,
      pickItem,
    };
  })();
}
