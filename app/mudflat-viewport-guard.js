// 해루질럿 화면 보호: (1) 폰이 가로로 돌아가도 게임을 세로 모양 그대로 유지하고, (2) 화면이 확대된 채 돌아오지 못하는 상황을 막는다.
//
// 세로 고정: 브라우저 탭에서는 화면 방향을 잠글 수 없다(전체 화면·설치형 앱에서만 가능). 그래서 폰이 가로가 되면
// 게임 영역을 세로 크기(가로 = 화면 높이, 세로 = 화면 너비)로 만든 뒤 90도 돌려 그린다. 기기를 세로로 쥔 사람에게는
// 화면이 돌아가지 않은 것처럼 보인다. 돌려 그리는 동안 화면 좌표와 게임 좌표가 달라지므로 조이스틱 이동량은
// mudflatPortraitLockDelta로 게임 좌표로 바꾼다.
//
// 확대 방지: 확대 자체를 막고(뷰포트 설정, 두 손가락 움직임 차단, CSS touch-action), 그래도 확대된 상태가 감지되면
// 뷰포트 설정을 다시 써서 브라우저가 배율을 1로 되돌리게 한다. 게임 캔버스는 터치 제스처를 받지 않으므로(touch-action: none)
// 한번 확대되면 사용자가 손가락으로 되돌릴 수 없다.

// 가로로 돌았을 때 짧은 쪽이 이 값 이하면 폰으로 본다. 그보다 크면(태블릿·데스크톱) 가로 화면을 그대로 쓴다.
export const MUDFLAT_PORTRAIT_LOCK_MAX_SHORT_SIDE = 560;
export const MUDFLAT_ZOOM_RESET_SCALE = 1.02;

/**
 * 세로 고정 방향. "left"는 기기 위쪽이 화면 왼쪽(반시계로 돌린 상태), "right"는 오른쪽(시계로 돌린 상태), null은 고정하지 않음.
 * @param {{ width: number, height: number, angle?: number, coarse: boolean }} screen
 * @returns {"left" | "right" | null}
 */
export function mudflatPortraitLockState({ width, height, angle, coarse }) {
  if (!coarse || !(width > height) || !(height <= MUDFLAT_PORTRAIT_LOCK_MAX_SHORT_SIDE)) return null;
  // 각도를 알 수 없으면(오래된 브라우저) 더 흔한 쪽인 반시계 회전으로 본다.
  if (!Number.isFinite(angle)) return "left";
  const normalized = ((Math.round(Number(angle)) % 360) + 360) % 360;
  if (normalized === 90) return "left";
  if (normalized === 270) return "right";
  // 0·180도인데 가로인 기기는 원래 가로가 기본인 기기다. 돌리지 않는다.
  return null;
}

/**
 * 화면 좌표의 이동량을 게임(돌려 그린 영역) 좌표의 이동량으로 바꾼다.
 * @param {number} deltaX
 * @param {number} deltaY
 * @param {string | null | undefined} lock
 */
export function mudflatPortraitLockDelta(deltaX, deltaY, lock) {
  if (lock === "left") return { x: -deltaY, y: deltaX };
  if (lock === "right") return { x: deltaY, y: -deltaX };
  return { x: deltaX, y: deltaY };
}

/** @param {number | undefined} scale */
export function mudflatZoomNeedsReset(scale) {
  return Number.isFinite(scale) && Number(scale) > MUDFLAT_ZOOM_RESET_SCALE;
}

// 같은 뜻의 두 설정을 번갈아 써야 브라우저가 값을 다시 읽어 배율을 1로 되돌린다(같은 문자열을 다시 쓰면 무시될 수 있다).
export const MUDFLAT_VIEWPORT_CONTENTS = [
  "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
  "width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
];

/**
 * @param {Document} document
 * @param {Window} window
 */
export function installMudflatViewportGuard(document, window) {
  const root = document.documentElement;
  /** @type {any} */
  const view = window;
  const orientation = view.screen?.orientation;
  const visualViewport = view.visualViewport;
  const coarseQuery = typeof view.matchMedia === "function" ? view.matchMedia("(pointer: coarse)") : null;

  let meta = document.querySelector('meta[name="viewport"]');
  const createdMeta = !meta;
  if (!meta) { meta = document.createElement("meta"); meta.setAttribute("name", "viewport"); document.head.appendChild(meta); }
  const originalContent = createdMeta ? null : meta.getAttribute("content");
  let contentIndex = 0;
  meta.setAttribute("content", MUDFLAT_VIEWPORT_CONTENTS[contentIndex]);
  root.dataset.msViewportGuard = "on";

  const readAngle = () => {
    if (orientation && Number.isFinite(orientation.angle)) return orientation.angle;
    if (Number.isFinite(view.orientation)) return view.orientation;
    return Number.NaN;
  };
  const applyLock = () => {
    const width = view.innerWidth; const height = view.innerHeight;
    const lock = mudflatPortraitLockState({ width, height, angle: readAngle(), coarse: Boolean(coarseQuery?.matches) });
    if (lock) {
      root.style.setProperty("--ms-lock-w", `${height}px`);
      root.style.setProperty("--ms-lock-h", `${width}px`);
      if (root.dataset.msPortraitLock !== lock) root.dataset.msPortraitLock = lock;
    } else if (root.dataset.msPortraitLock) {
      delete root.dataset.msPortraitLock;
      root.style.removeProperty("--ms-lock-w"); root.style.removeProperty("--ms-lock-h");
    }
  };
  const resetZoom = () => {
    if (!mudflatZoomNeedsReset(visualViewport?.scale)) return;
    contentIndex = 1 - contentIndex;
    meta.setAttribute("content", MUDFLAT_VIEWPORT_CONTENTS[contentIndex]);
  };
  const onViewportChange = () => { applyLock(); resetZoom(); };
  // 두 손가락이 함께 움직이는 것(확대·축소)만 막는다. 누르기는 그대로 두어 조이스틱을 쥔 채 다른 손가락으로 버튼을 누를 수 있다.
  const blockPinch = (/** @type {TouchEvent} */ event) => { if (event.touches.length > 1 && event.cancelable) event.preventDefault(); };
  const blockGesture = (/** @type {Event} */ event) => { if (event.cancelable) event.preventDefault(); };

  applyLock();
  // 전체 화면·설치형 앱에서는 실제로 방향을 잠글 수 있다. 브라우저 탭에서는 거절되며, 그때는 위의 돌려 그리기가 대신한다.
  try { orientation?.lock?.("portrait")?.catch?.(() => {}); } catch { /* 지원하지 않는 브라우저 */ }

  view.addEventListener("resize", onViewportChange);
  view.addEventListener("orientationchange", onViewportChange);
  orientation?.addEventListener?.("change", onViewportChange);
  visualViewport?.addEventListener?.("resize", onViewportChange);
  visualViewport?.addEventListener?.("scroll", resetZoom);
  document.addEventListener("touchmove", blockPinch, { passive: false });
  document.addEventListener("gesturestart", blockGesture, { passive: false });
  document.addEventListener("gesturechange", blockGesture, { passive: false });

  return () => {
    view.removeEventListener("resize", onViewportChange);
    view.removeEventListener("orientationchange", onViewportChange);
    orientation?.removeEventListener?.("change", onViewportChange);
    visualViewport?.removeEventListener?.("resize", onViewportChange);
    visualViewport?.removeEventListener?.("scroll", resetZoom);
    document.removeEventListener("touchmove", blockPinch);
    document.removeEventListener("gesturestart", blockGesture);
    document.removeEventListener("gesturechange", blockGesture);
    delete root.dataset.msViewportGuard;
    delete root.dataset.msPortraitLock;
    root.style.removeProperty("--ms-lock-w"); root.style.removeProperty("--ms-lock-h");
    if (createdMeta) meta.remove(); else if (originalContent !== null) meta.setAttribute("content", originalContent);
    try { orientation?.unlock?.(); } catch { /* 잠근 적이 없으면 무시 */ }
  };
}
