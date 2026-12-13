import { postalSelection } from '../adapter/postal-selection';
import {stopAnswers} from '../../../entities/address/services/answers';
import { followQuestion } from '../../navigation/controller/follow-question';
import { stopForStage } from '../../navigation/model/stages';
import { questionFlow } from '../../navigation/model/question-flow';
import { pageHistory } from '../../navigation/model/history-state';
import { modal } from '../../shell/workspace/host-elements';
import { renderContent } from '../../../shared/ui/root';
import { Button } from '../../../shared/ui/Button';
import { PostalDialogHeading, PostalFallback, postalFrameLayout } from '../ui/PostalDialog';
import { names } from '@move-estimate-lab/quote-domain';
import { acceptStopAddress } from '../../../entities/address/model/address-answer';
import { focusPoint } from '../../../shared/browser/focus';
import { panelLayout } from '../../shell/panel-layout';

export function createPostalLookup({
  getPageEstimate,
  push,
  back,
  snapshot,
  saveSession,
  save,
  draw,
  revealAddressStep,
  chooseAddress,
  doneEdit,
}) {
  function openAddressSearch() {
    const d = getPageEstimate();
    const index = stopForStage(questionFlow.step);
    // Reopen the last search, without treating a displayed old answer as a new query.
    const visit = pageHistory.pages[pageHistory.id];
    const query = d.addressDraft?.[index] ?? visit?.chatStreet?.trim() ?? '';
    push();
    pageHistory.pages[pageHistory.id] = {
      ...snapshot(),
      chatStreet: visit?.chatStreet,
      placePhase: visit?.placePhase,
      lookup: query,
    };
    saveSession();
    showAddressResults(query, true);
  }

  function inlineSearchOrigin() {
    return location.protocol === 'file:' ? 'http://127.0.0.1:48761' : location.origin;
  }

  function showAddressResults(query, focusSearch = false) {
    const layer = document.querySelector<HTMLDialogElement>('#postalLookup');
    if (!layer || layer.open) return;
    const origin = inlineSearchOrigin();
    renderContent(
      layer,
      <>
        <PostalDialogHeading id="postalLookupTitle" label={names[stopForStage(questionFlow.step)]} />
        <p className="lookup-guide sg:m-0 sg:overflow-y-auto sg:px-5 sg:py-4 sg:text-note sg:text-muted" role="status" hidden={true} />
        <div id="addressResults" aria-busy="true" className="sg:has-[.lookup-unavailable]:hidden sg:relative sg:min-h-0 sg:flex-1 sg:overflow-hidden sg:aria-busy:before:absolute sg:aria-busy:before:inset-x-4 sg:aria-busy:before:top-2 sg:aria-busy:before:pointer-events-none sg:aria-busy:before:text-note sg:aria-busy:before:text-muted sg:aria-busy:before:content-['주소_검색_연결_중…']">
          <iframe
            className={postalFrameLayout + ' sg:[&.lookup-unavailable]:hidden'}
            id="inlineSearch"
            title={names[stopForStage(questionFlow.step)] + ' 주소 찾기'}
            src={origin + '/search.html#lookup'}
            onLoad={(event) =>
              event.currentTarget.contentWindow.postMessage(
                {
                  query,
                  focusSearch,
                },
                origin,
              )
            }
          />
        </div>
      </>,
    );
    layer.oncancel = (event) => {
      event.preventDefault();
      back();
    };
    layer.showModal();
    fitPostalViewport();
    const results = layer.querySelector<HTMLElement>('#addressResults');
    setTimeout(() => {
      if (results.isConnected && results.hasAttribute('aria-busy')) {
        const hint = layer.querySelector<HTMLElement>('.lookup-guide');
        hint.textContent = '주소 검색 연결이 늦어지고 있어요.';
        hint.hidden = false;
      }
    }, 6000);
  }

  function dismissAddressResults() {
    const layer = document.querySelector<HTMLDialogElement>('#postalLookup[open]');
    if (!layer) return false;
    layer.close();
    renderContent(layer, null);
    return true;
  }

  function fitPostalViewport() {
    const viewport = window.visualViewport;
    const layer = document.querySelector<HTMLDialogElement>('#postalLookup');
    if (!layer?.open || !viewport) return;
    layer.style.setProperty('--postal-top', viewport.offsetTop + 'px');
    layer.style.setProperty('--postal-height', viewport.height + 'px');
  }

  function leaveAddressResults(complete) {
    if (pageHistory.pages[pageHistory.id]?.lookup === undefined) return complete();
    if (questionFlow.afterClose) return;
    questionFlow.afterClose = complete;
    back();
  }

  function focusManualAddress() {
    leaveAddressResults(() => {
      const street = document.querySelector<HTMLTextAreaElement>('#chatStreet');
      if (street) focusPoint(street);
      else document.querySelector<HTMLButtonElement>('.address-manual')?.click();
    });
  }

  function selectInlineAddress(address, verified, site = {}) {
    leaveAddressResults(() => finishAddress(address, verified, site));
  }

  function finishAddress(address, verified, site, region = undefined, detail = '') {
    const d = getPageEstimate();
    const index = stopForStage(questionFlow.step);
    if (!address.trim() || ![0, 1].includes(index)) return;
    delete pageHistory.pages[pageHistory.id].manualText;
    acceptStopAddress(d, index, { address, verified, site, region });
    if (detail) stopAnswers.unit(d, index, detail);
    if (questionFlow.edit?.streetOnly) return doneEdit();
    if (questionFlow.edit?.routeStop === index) {
      pageHistory.pages[pageHistory.id].manualText = address;
      draw(false);
      save();
      focusPoint(document.querySelector('[data-unit-address]'));
      return;
    }
    Object.assign((pageHistory.pages[pageHistory.id] ||= {}), {
      placePhase: 'search',
      // Keep an unfinished query on cancel, but prefer the selected address on Back.
      chatStreet: undefined,
    });
    push();
    pageHistory.pages[pageHistory.id] = {
      placePhase: 'address',
    };
    questionFlow.expanded = false;
    draw(false);
    save();
    if (d['region' + index]) {
      return followQuestion(document.querySelector('.unit-entry') || document.querySelector('#floor'));
    }
    revealAddressStep();
  }

  function listenForAddressLookup() {
    window.visualViewport?.addEventListener('resize', fitPostalViewport);
    window.visualViewport?.addEventListener('scroll', fitPostalViewport);
    window.addEventListener('message', (event) => {
      if (event.origin !== inlineSearchOrigin() || !event.source) return;
      const frame = document.querySelector<HTMLIFrameElement>('#inlineSearch');
      const dialogFrame = document.querySelector<HTMLIFrameElement>('dialog[data-sheet="search"][open] iframe');
      const selection = postalSelection(event.data);
      if (selection) {
        if (!questionFlow.sheet && event.source === frame?.contentWindow)
          return selectInlineAddress(selection.address, selection.verified, selection.site);
        if (questionFlow.sheet === 'search' && event.source === dialogFrame?.contentWindow)
          return chooseAddress(selection.address, selection.verified, selection.site);
        return;
      }
      if (event.data?.manualEntry === true) {
        if (event.source === frame?.contentWindow) return focusManualAddress();
        if (event.source === dialogFrame?.contentWindow) {
          const manual = modal.querySelector('details');
          if (manual) manual.open = true;
          focusPoint(modal.querySelector('#manual'));
        }
        return;
      }
      if (event.data?.closeLookup === true) {
        if (event.source === frame?.contentWindow || event.source === dialogFrame?.contentWindow) back();
        return;
      }
      if (dialogFrame && event.source === dialogFrame.contentWindow) {
        const notice = modal.querySelector<HTMLElement>('.address-offline');
        if (event.data?.lookupUnavailable) {
          dialogFrame.classList.remove('lookup-pending');
          dialogFrame.classList.add('lookup-unavailable');
          if (notice) {
            notice.hidden = false;
            renderContent(notice, '주소 검색에 연결하지 못했어요.');
          }
          const manual = modal.querySelector('details');
          if (manual) manual.open = true;
        } else if (event.data?.lookupReady) {
          dialogFrame.classList.remove('lookup-unavailable');
          if (!notice) return;
          notice.hidden = false;
          renderContent(notice, null);
          const manual = modal.querySelector('details');
          if (manual?.open || performance.now() - Number(dialogFrame.dataset.started) > 400) {
            dialogFrame.classList.add('lookup-pending');
            // Do not expand a slow sheet under a finger reaching for manual entry.
            renderContent(
              notice,
              <Button variant="link"
                type="button"
                onClick={() => {
                  dialogFrame.classList.remove('lookup-pending');
                  notice.hidden = true;
                  focusPoint(dialogFrame);
                  panelLayout.scrollArea(modal).scrollTop = 0;
                }}
              >
                주소 검색창 열기 ›
              </Button>,
            );
          } else dialogFrame.classList.remove('lookup-pending');
        }
        return;
      }
      if (!frame || event.source !== frame.contentWindow) return;
      const guide = document.querySelector<HTMLElement>('.lookup-guide');
      if (
        event.data?.lookupReady ||
        event.data?.lookupUnavailable ||
        typeof event.data?.lookupQuery === 'string'
      ) {
        frame.classList.remove('lookup-pending');
        document.querySelector('#addressResults').removeAttribute('aria-busy');
        guide.hidden = true;
      }
      if (event.data?.lookupReady) frame.classList.remove('lookup-unavailable');
      if (event.data?.lookupUnavailable) {
        frame.classList.add('lookup-unavailable');
        guide.hidden = false;
        renderContent(guide, <PostalFallback onManual={focusManualAddress} />);
        return;
      }
      if (typeof event.data?.lookupQuery !== 'string') return;
      const query = event.data.lookupQuery.trim();
      // A search inside the provider changes which query back and manual entry should recover.
      if (query !== pageHistory.pages[pageHistory.id]?.lookup) {
        const d = getPageEstimate();
        d.addressDraft ??= {};
        d.addressDraft[stopForStage(questionFlow.step)] = query;
        pageHistory.pages[pageHistory.id].lookup = query;
        saveSession();
      }
    });
  }
  return {
    openAddressSearch,
    showAddressResults,
    dismissAddressResults,
    leaveAddressResults,
    finishAddress,
    listenForAddressLookup,
  };
}
