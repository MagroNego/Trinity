import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import humanoidUrl from '../../assets/models/humanoide.glb?url';

/** O humanoide de que todos os personagens são feitos. No arquivo único ele vem embutido; decodificar aqui dispensa fetch em file://. */
export function loadModel(url: string = humanoidUrl): Promise<GLTF> {
  const loader = new GLTFLoader();
  if (!url.startsWith('data:')) return loader.loadAsync(url);
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return loader.parseAsync(bytes.buffer, '');
}
