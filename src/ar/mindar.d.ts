// Types for the parts of vendored MindAR 1.2.5 we use (SPEC 3).
declare module '*/vendor/mind-ar/mindar-image-three.prod.js' {
  import type { Group, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
  export interface MindARAnchor {
    group: Group;
    targetIndex: number;
    visible: boolean;
    onTargetFound: (() => void) | null;
    onTargetLost: (() => void) | null;
    onTargetUpdate: (() => void) | null;
  }
  export interface MindARThreeOptions {
    container: HTMLElement;
    imageTargetSrc: string;
    maxTrack?: number;
    uiLoading?: 'yes' | 'no';
    uiScanning?: 'yes' | 'no';
    uiError?: 'yes' | 'no';
    filterMinCF?: number | null;
    filterBeta?: number | null;
    warmupTolerance?: number | null;
    missTolerance?: number | null;
  }
  export class MindARThree {
    constructor(options: MindARThreeOptions);
    renderer: WebGLRenderer;
    scene: Scene;
    camera: PerspectiveCamera;
    video?: HTMLVideoElement;
    addAnchor(targetIndex: number): MindARAnchor;
    start(): Promise<void>;
    stop(): void;
    resize(): void;
  }
}
declare module '*/vendor/mind-ar/mindar-image.prod.js' {
  export class Compiler {
    compileImageTargets(images: HTMLImageElement[], progress: (p: number) => void): Promise<unknown>;
    exportData(): Promise<ArrayBuffer>;
  }
}
