import {
  ACESFilmicToneMapping,
  OrthographicCamera,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  WebGLRenderer,
} from 'three';
import { disposeObject } from './dispose';
import { GfxContext } from './gfx-settings.service';

export interface StageOptions {
  camera?: 'perspective' | 'ortho';
  fov?: number;
  near?: number;
  far?: number;
  alpha?: boolean;
  antialias?: boolean;
  exposure?: number;
}

export abstract class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera | OrthographicCamera;
  protected width = 1;
  protected height = 1;
  protected time = 0;
  protected appliedPixelRatio = 1;
  private measured = false;
  private appliedLight: boolean | null = null;

  onContextLost?: () => void;
  onContextRestored?: () => void;

  private frameId = 0;
  private running = false;
  private wantsRunning = false;
  private lost = false;
  private disposed = false;
  private lastTimestamp = 0;
  private readonly resizeObserver: ResizeObserver;

  protected constructor(
    protected readonly host: HTMLElement,
    protected readonly gfx: GfxContext,
    options: StageOptions = {},
  ) {
    this.renderer = new WebGLRenderer({
      antialias: options.antialias ?? gfx.quality() !== 'low',
      alpha: options.alpha ?? false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = options.exposure ?? 1;
    if (options.alpha) {
      this.renderer.setClearColor(0x000000, 0);
    }

    this.camera =
      options.camera === 'ortho'
        ? new OrthographicCamera(-1, 1, 1, -1, -2000, 2000)
        : new PerspectiveCamera(options.fov ?? 50, 1, options.near ?? 0.1, options.far ?? 500);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    host.appendChild(canvas);

    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(host);
  }

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    this.wantsRunning = true;
    if (this.running || this.disposed || this.lost) {
      return;
    }
    if (!this.measured) {
      this.measure();
    }
    this.running = true;
    this.lastTimestamp = performance.now();
    this.frameId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    this.wantsRunning = false;
    this.halt();
  }

  renderFrame(): void {
    if (this.lost || this.disposed) {
      return;
    }
    this.syncTheme();
    this.update(0, this.time);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.halt();
    this.disposed = true;
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored, false);
    this.onDispose();
    disposeObject(this.scene);
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }

  protected abstract update(dt: number, time: number): void;

  protected onResize(_width: number, _height: number): void {}

  protected onDispose(): void {}

  /** Called before the first frame and again whenever the site theme changes. */
  protected applyTheme(_light: boolean): void {}

  protected measure(): void {
    if (this.disposed) {
      return;
    }
    const width = Math.max(1, Math.round(this.host.clientWidth));
    const height = Math.max(1, Math.round(this.host.clientHeight));
    this.width = width;
    this.height = height;
    this.measured = true;
    this.appliedPixelRatio = this.gfx.pixelRatio();
    this.renderer.setPixelRatio(this.appliedPixelRatio);
    this.renderer.setSize(width, height, false);

    if (this.camera instanceof PerspectiveCamera) {
      this.camera.aspect = width / height;
    } else {
      this.camera.left = -width / 2;
      this.camera.right = width / 2;
      this.camera.top = height / 2;
      this.camera.bottom = -height / 2;
    }
    this.camera.updateProjectionMatrix();
    this.onResize(width, height);
    if (!this.running) {
      this.renderFrame();
    }
  }

  private syncTheme(): void {
    const light = this.gfx.light();
    if (light !== this.appliedLight) {
      this.appliedLight = light;
      this.applyTheme(light);
    }
  }

  private halt(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  private readonly loop = (timestamp: number) => {
    if (!this.running || this.lost) {
      return;
    }
    this.frameId = requestAnimationFrame(this.loop);
    const dt = Math.min(Math.max((timestamp - this.lastTimestamp) / 1000, 0), 0.05);
    this.lastTimestamp = timestamp;
    this.time += dt;
    if (this.gfx.pixelRatio() !== this.appliedPixelRatio) {
      this.measure();
    }
    this.syncTheme();
    this.update(dt, this.time);
    if (this.running) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private readonly handleContextLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
    const resume = this.wantsRunning;
    this.halt();
    this.wantsRunning = resume;
    this.onContextLost?.();
  };

  private readonly handleContextRestored = () => {
    this.lost = false;
    this.measure();
    this.onContextRestored?.();
    if (this.wantsRunning) {
      this.start();
    }
  };
}

export function mountStage<T extends Stage>(create: () => T, onFail: () => void): T | null {
  try {
    return create();
  } catch (error) {
    console.warn('WebGL stage unavailable', error);
    onFail();
    return null;
  }
}
