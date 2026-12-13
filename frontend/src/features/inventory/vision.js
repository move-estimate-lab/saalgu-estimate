import { suggestedItems, photoLimits } from './services/photo-items';
import { photoCanvas } from './media/image';
import { loadObjectDetector } from './media/detector';

export class PhotoAnalysisError extends Error {}

export async function classifyPhoto(file, signal) {
  if (file.size > photoLimits.bytes) throw Error('16MB 이하 사진을 골라 주세요.');
  const canvas = await photoCanvas(file);
  signal.throwIfAborted();
  let detections;
  try {
    const model = await loadObjectDetector();
    signal.throwIfAborted();
    detections = await model.detect(canvas, 30, 0.38);
  } catch (cause) {
    signal.throwIfAborted();
    throw new PhotoAnalysisError('Photo analysis failed', { cause });
  }
  signal.throwIfAborted();
  return { jpeg: canvas.toDataURL('image/jpeg', 0.74), items: suggestedItems(detections) };
}
