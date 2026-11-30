import { useEffect, useRef } from 'react';

/** 粒子的初始位置、当前位移及速度均以 CSS 像素表示。 */
type Particle = { x: number; y: number; dx: number; dy: number; vx: number; vy: number; size: number; opacity: number };

const colors = ['#b56c16', '#cd8617', '#edae3e'];

/** 让粒子沿三条旋转的弧分布，周围保留少量疏散的颗粒。 */
function createParticles(width: number, height: number) {
  const count = Math.min(3600, Math.max(600, Math.round(width * height / 380)));
  const depth = Math.min(width * .48, height * .52);
  return Array.from({ length: count }, (_, index): Particle => {
    const radius = Math.pow(Math.random(), .87);
    const angle = (index % 3) * (Math.PI * 2 / 3) + radius * 6.3 + (Math.random() - .5) * (.72 + radius);
    const horizontal = Math.cos(angle) * radius * width * .49;
    const vertical = Math.sin(angle) * radius * depth;
    const scattered = index % 7 === 0;
    return {
      x: scattered ? Math.random() * width : width * .57 + horizontal - vertical * .36,
      y: scattered ? Math.random() * height : height * .48 + horizontal * .34 + vertical,
      dx: 0, dy: 0, vx: 0, vy: 0,
      size: .65 + Math.random() * 1.65,
      opacity: (.2 + Math.random() * .6) * (scattered ? .45 : 1 - radius * .32),
    };
  });
}

/** 背景拖动时沿鼠标轨迹推开粒子，回到原位后停止绘制。 */
export function AccountParticles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const surface = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !surface || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastFrame = 0;
    let gesture: { id: number; x: number; y: number } | null = null;

    /** 用三种琥珀色和细微的透明度差表示粒子层次。 */
    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (let color = 0; color < colors.length; color++) {
        context.fillStyle = colors[color];
        for (let index = color; index < particles.length; index += colors.length) {
          const particle = particles[index];
          const displacement = Math.abs(particle.dx) + Math.abs(particle.dy);
          context.globalAlpha = Math.min(.9, particle.opacity + displacement * .003);
          context.fillRect(particle.x + particle.dx, particle.y + particle.dy, particle.size, particle.size);
        }
      }
      context.globalAlpha = 1;
    };

    /** 将粒子逐步拉回初始位置，限制跨帧间隔避免标签页切回时跳动。 */
    const animate = (now: number) => {
      const step = lastFrame ? Math.min(1.5, (now - lastFrame) / (1000 / 60)) : 1;
      const damping = Math.pow(.88, step);
      let moving = false;
      for (const particle of particles) {
        particle.vx = (particle.vx - particle.dx * .056 * step) * damping;
        particle.vy = (particle.vy - particle.dy * .056 * step) * damping;
        particle.dx += particle.vx * step;
        particle.dy += particle.vy * step;
        if (Math.abs(particle.dx) + Math.abs(particle.dy) + Math.abs(particle.vx) + Math.abs(particle.vy) > .15) moving = true;
        else particle.dx = particle.dy = particle.vx = particle.vy = 0;
      }
      draw();
      lastFrame = moving ? now : 0;
      frame = moving ? requestAnimationFrame(animate) : 0;
    };

    /** 松开鼠标或切换窗口后，停止施加外力。 */
    const release = () => {
      gesture = null;
      surface.classList.remove('account-dragging');
    };

    /** 取消拖动和剩余动画，在尺寸或动效偏好变化时重建画面。 */
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = lastFrame = 0;
      release();
      ({ width, height } = surface.getBoundingClientRect());
      const scale = Math.min(devicePixelRatio, 1.75);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      particles = createParticles(width, height);
      draw();
    };

    /** 只从背景空白处开始手势，保留表单、视频、文字选择和触屏滚动。 */
    const start = (event: PointerEvent) => {
      if (reducedMotion.matches || event.button !== 0 || event.pointerType === 'touch' || event.target !== surface) return;
      event.preventDefault();
      const bounds = surface.getBoundingClientRect();
      gesture = { id: event.pointerId, x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      surface.classList.add('account-dragging');
    };

    /** 按每个粒子到拖动线段的距离衰减推力，避免快速拖过时轨迹断开。 */
    const drag = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const bounds = surface.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const dx = x - gesture.x;
      const dy = y - gesture.y;
      const length = Math.hypot(dx, dy);
      if (length < 1) return;
      const radius = Math.min(168, width * .27);
      const directionX = dx / length;
      const directionY = dy / length;
      const push = Math.min(12, length * .53);
      for (const particle of particles) {
        const offsetX = particle.x + particle.dx - gesture.x;
        const offsetY = particle.y + particle.dy - gesture.y;
        const along = Math.max(0, Math.min(length, offsetX * directionX + offsetY * directionY));
        const fromX = offsetX - along * directionX;
        const fromY = offsetY - along * directionY;
        const distance = Math.hypot(fromX, fromY);
        if (distance >= radius) continue;
        const weight = Math.pow(1 - distance / radius, 2);
        const spread = 14 / Math.max(12, distance);
        particle.vx = particle.vx * .65 + (directionX * push + fromX * spread) * weight;
        particle.vy = particle.vy * .65 + (directionY * push + fromY * spread) * weight;
      }
      gesture.x = x;
      gesture.y = y;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const resize = new ResizeObserver(reset);
    resize.observe(surface);
    reducedMotion.addEventListener('change', reset);
    surface.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', drag);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);

    return () => {
      cancelAnimationFrame(frame);
      release();
      resize.disconnect();
      reducedMotion.removeEventListener('change', reset);
      surface.removeEventListener('pointerdown', start);
      window.removeEventListener('pointermove', drag);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  return <canvas className="account-particles" ref={ref} aria-hidden="true" />;
}
