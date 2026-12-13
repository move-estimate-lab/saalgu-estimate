import { inventoryHasRoom, inventoryLimitMessage } from './model/items';
import type { InventoryItem } from '../../entities/inventory/model/types';
import { beginPhoto, finishPhoto, type PhotoSession } from './photo-session';
import { photoLimits, mergePhotoSuggestions } from './services/photo-items';
import { PhotoAnalysisError, classifyPhoto } from './vision';
interface PhotoEvents {
  isCurrent(): boolean;
  onStart(): void;
  onItemsAdded(start: number): void;
  onFinish(): void;
}

export async function analyzeInventoryPhoto(
  session: PhotoSession,
  file: File,
  items: InventoryItem[],
  { isCurrent, onStart, onItemsAdded, onFinish }: PhotoEvents,
) {
  if (session.pictures.length >= photoLimits.count) return;
  const task = beginPhoto(session, file);
  if (!task) return;
  let retry = null;
  const { signal } = task;
  session.photoMessage = '';
  try {
    onStart();
    const result = await classifyPhoto(file, signal);
    if (signal.aborted || !isCurrent()) return;
    const decision = mergePhotoSuggestions(session.pictures, result.jpeg);
    if (decision === 'full') return;
    if (decision === 'duplicate') {
      session.photoMessage =
        '이미 추가한 사진이에요.';
      return;
    }
    if (!inventoryHasRoom(items, result.items.length)) {
      session.photoMessage = inventoryLimitMessage;
      return;
    }
    session.pictures.push(result.jpeg);
    session.attachPictures = false;
    // Append only the new suggestions. The user may still be typing in any existing field.
    items.push(...result.items);
    if (result.items.length) onItemsAdded(items.length - result.items.length);
    session.photoMessage = result.items.length ? '' : '인식한 짐이 없어요. 직접 추가해 주세요.';
  } catch (error) {
    if (signal.aborted || !isCurrent()) return;
    if (error instanceof PhotoAnalysisError) {
      retry = file;
      session.photoMessage =
        '사진을 분석하지 못했어요.';
    } else {
      session.photoMessage =
        file.size > photoLimits.bytes
          ? '16MB 이하 사진을 골라 주세요.'
          : '사진을 읽지 못했어요.';
    }
  } finally {
    if (finishPhoto(session, task, retry) && isCurrent()) onFinish();
  }
}
