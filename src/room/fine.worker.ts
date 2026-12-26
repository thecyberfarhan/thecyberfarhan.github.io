// Works out the close-up detail beside the page, so that nothing in the room stands still for it
import { fineDots } from './fine-dots';
self.onmessage = (e: MessageEvent<number>) => { const d = fineDots(e.data); (self as unknown as { postMessage(m: Uint8Array, t: Transferable[]): void }).postMessage(d, [d.buffer]); };
