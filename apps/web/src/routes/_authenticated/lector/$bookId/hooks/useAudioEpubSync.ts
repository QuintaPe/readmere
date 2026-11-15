import { useEffect, useRef } from "react";
import type { Chapter } from "@/types/reader";
import type { AudiobookState, AudiobookControls } from "./useAudiobook";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Tiempo tras cargar el audio en que los cambios de capítulo del EPUB se
// atribuyen a la apertura del libro (display de la posición guardada) y no
// al usuario.
const SETTLE_MS = 4000;

interface UseAudioEpubSyncProps {
  audiobookState: AudiobookState;
  audiobookControls: AudiobookControls;
  chapters: Chapter[];
  chaptersRef: React.MutableRefObject<Chapter[]>;
  renditionRef: React.MutableRefObject<Any>;
  currentChapterIdx: number;
  a2eRef: React.MutableRefObject<number[]>;
  e2aRef: React.MutableRefObject<number[]>;
}

/**
 * Sincronización bidireccional capítulo de audio ↔ capítulo del EPUB.
 * `audioSyncRef` corta el eco: cuando el cambio de capítulo del EPUB lo
 * provocó el propio audio, no hay que re-seekear el audio de vuelta. Los
 * 600 ms de gracia cubren hasta que epub.js termina de renderizar y dispara
 * su evento relocated.
 */
export function useAudioEpubSync({
  audiobookState,
  audiobookControls,
  chapters,
  chaptersRef,
  renditionRef,
  currentChapterIdx,
  a2eRef,
  e2aRef,
}: UseAudioEpubSyncProps) {
  const audioSyncRef = useRef(false);
  const prevAudioChapterIdxRef = useRef(-1);
  // Momento en que el audio quedó listo. Mientras el lector se asienta tras
  // abrir el libro (el EPUB salta a la posición guardada), los cambios de
  // capítulo NO son del usuario y no deben mover el audio.
  const audioReadyAtRef = useRef(0);

  // Audio chapter changed → navigate EPUB
  useEffect(() => {
    if (!audiobookState.hasFile || audiobookState.chapters.length === 0) return;
    const audioIdx = audiobookState.currentChapterIdx;
    if (audioIdx === prevAudioChapterIdxRef.current) return;
    const isInitial = prevAudioChapterIdxRef.current === -1;
    prevAudioChapterIdxRef.current = audioIdx;
    // Al cargar, el capítulo del audio es solo su posición restaurada, no
    // un avance. Navegar aquí llevaba el texto a donde quedó el audio y
    // guardaba esa posición ENCIMA de la de lectura (se perdía por dónde
    // ibas leyendo). Texto y audio conservan cada uno su sitio al abrir.
    if (isInitial) {
      audioReadyAtRef.current = Date.now();
      return;
    }
    const epubIdx = a2eRef.current[audioIdx] ?? -1;
    if (epubIdx < 0 || epubIdx >= chapters.length) return;
    audioSyncRef.current = true;
    renditionRef.current?.display(chaptersRef.current[epubIdx].href);
    setTimeout(() => { audioSyncRef.current = false; }, 600);
  }, [audiobookState.currentChapterIdx, audiobookState.hasFile, audiobookState.chapters.length, chapters.length, a2eRef, chaptersRef, renditionRef]);

  // EPUB chapter changed → seek audio
  useEffect(() => {
    if (!audiobookState.hasFile || audiobookState.chapters.length === 0) return;
    if (audioSyncRef.current) return;
    // Asentamiento inicial: el EPUB está llegando a la posición guardada.
    // Mover el audio aquí borraría el punto de escucha guardado.
    if (Date.now() - audioReadyAtRef.current < SETTLE_MS) return;
    const audioIdx = e2aRef.current[currentChapterIdx] ?? -1;
    if (audioIdx >= 0) audiobookControls.goToChapter(audioIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChapterIdx]);
}
