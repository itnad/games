import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  MUDFLAT_PORTRAIT_LOCK_MAX_SHORT_SIDE,
  MUDFLAT_VIEWPORT_CONTENTS,
  installMudflatViewportGuard,
  mudflatPortraitLockDelta,
  mudflatPortraitLockState,
  mudflatZoomNeedsReset,
} from "../app/mudflat-viewport-guard.js";

test("세로 고정은 가로로 돌아간 폰에서만, 돌아간 방향에 맞춰 켜진다", () => {
  assert.equal(MUDFLAT_PORTRAIT_LOCK_MAX_SHORT_SIDE, 560);
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: 90, coarse: true }), "left");
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: 270, coarse: true }), "right");
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: -90, coarse: true }), "right", "window.orientation의 -90도");
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: Number.NaN, coarse: true }), "left", "각도를 모르면 반시계 회전으로 본다");
  // 세로로 쥔 폰, 마우스를 쓰는 데스크톱, 태블릿, 원래 가로가 기본인 기기는 돌리지 않는다.
  assert.equal(mudflatPortraitLockState({ width: 412, height: 915, angle: 0, coarse: true }), null);
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: 90, coarse: false }), null);
  assert.equal(mudflatPortraitLockState({ width: 1280, height: 800, angle: 90, coarse: true }), null);
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: 0, coarse: true }), null);
  assert.equal(mudflatPortraitLockState({ width: 915, height: 412, angle: 180, coarse: true }), null);
  assert.equal(mudflatPortraitLockState({ width: 900, height: 560, angle: 90, coarse: true }), "left");
  assert.equal(mudflatPortraitLockState({ width: 900, height: 561, angle: 90, coarse: true }), null);
});

test("돌려 그리는 동안 손가락 이동량을 게임 좌표로 바꾼다", () => {
  // 기기를 세로로 쥔 사람 기준 "위로": left 고정에서는 화면 왼쪽, right 고정에서는 화면 오른쪽으로 끄는 것이다.
  assert.deepEqual(mudflatPortraitLockDelta(-90, 0, "left"), { x: -0, y: -90 });
  assert.deepEqual(mudflatPortraitLockDelta(90, 0, "right"), { x: 0, y: -90 });
  // 기기 기준 "오른쪽으로": left 고정에서는 화면 위쪽, right 고정에서는 화면 아래쪽.
  assert.deepEqual(mudflatPortraitLockDelta(0, -90, "left"), { x: 90, y: 0 });
  assert.deepEqual(mudflatPortraitLockDelta(0, 90, "right"), { x: 90, y: -0 });
  assert.deepEqual(mudflatPortraitLockDelta(12, -7, undefined), { x: 12, y: -7 });
  assert.deepEqual(mudflatPortraitLockDelta(12, -7, null), { x: 12, y: -7 });
  // 두 방향 모두 길이는 그대로다.
  for (const lock of ["left", "right"]) {
    const moved = mudflatPortraitLockDelta(30, 40, lock);
    assert.equal(Math.hypot(moved.x, moved.y), 50);
  }
});

test("확대 상태 판정과 뷰포트 설정", () => {
  assert.equal(mudflatZoomNeedsReset(1), false);
  assert.equal(mudflatZoomNeedsReset(1.01), false);
  assert.equal(mudflatZoomNeedsReset(1.5), true);
  assert.equal(mudflatZoomNeedsReset(undefined), false);
  assert.equal(MUDFLAT_VIEWPORT_CONTENTS.length, 2);
  assert.notEqual(MUDFLAT_VIEWPORT_CONTENTS[0], MUDFLAT_VIEWPORT_CONTENTS[1]);
  for (const content of MUDFLAT_VIEWPORT_CONTENTS) {
    assert.match(content, /width=device-width/);
    assert.match(content, /maximum-scale=1/);
    assert.match(content, /user-scalable=no/);
  }
});

// 브라우저 없이 설치·해제 흐름을 확인하기 위한 최소 대역.
function fakeBrowser({ width, height, angle, coarse = true, scale = 1 }) {
  const listeners = { window: new Map(), document: new Map(), viewport: new Map(), orientation: new Map() };
  const register = (map) => ({
    addEventListener: (type, handler) => { map.set(type, handler); },
    removeEventListener: (type, handler) => { if (map.get(type) === handler) map.delete(type); },
  });
  const attributes = new Map([["content", "width=device-width, initial-scale=1"]]);
  const meta = { getAttribute: (name) => attributes.get(name) ?? null, setAttribute: (name, value) => { attributes.set(name, value); }, remove: () => {} };
  const style = new Map();
  const root = { dataset: {}, style: { setProperty: (name, value) => style.set(name, value), removeProperty: (name) => style.delete(name) } };
  const document = { documentElement: root, querySelector: () => meta, head: { appendChild: () => {} }, createElement: () => meta, ...register(listeners.document) };
  const window = {
    innerWidth: width, innerHeight: height,
    screen: { orientation: { angle, lock: () => Promise.reject(new Error("not fullscreen")), unlock: () => {}, ...register(listeners.orientation) } },
    visualViewport: { scale, ...register(listeners.viewport) },
    matchMedia: () => ({ matches: coarse }),
    ...register(listeners.window),
  };
  return { document, window, root, style, meta, listeners };
}

test("보호 장치 설치: 뷰포트 설정을 바꾸고, 가로 폰에서는 세로 고정 표시와 크기를 단다. 해제하면 원래대로 돌아간다", () => {
  const browser = fakeBrowser({ width: 915, height: 412, angle: 90 });
  const uninstall = installMudflatViewportGuard(browser.document, browser.window);
  assert.equal(browser.meta.getAttribute("content"), MUDFLAT_VIEWPORT_CONTENTS[0]);
  assert.equal(browser.root.dataset.msViewportGuard, "on");
  assert.equal(browser.root.dataset.msPortraitLock, "left");
  assert.equal(browser.style.get("--ms-lock-w"), "412px");
  assert.equal(browser.style.get("--ms-lock-h"), "915px");

  // 다시 세로로 쥐면 고정이 풀린다.
  browser.window.innerWidth = 412; browser.window.innerHeight = 915; browser.window.screen.orientation.angle = 0;
  browser.listeners.window.get("resize")();
  assert.equal(browser.root.dataset.msPortraitLock, undefined);
  assert.equal(browser.style.has("--ms-lock-w"), false);

  // 확대된 상태가 감지되면 뷰포트 설정을 다른 문자열로 다시 써서 배율을 되돌리게 한다.
  browser.window.visualViewport.scale = 2.4;
  browser.listeners.viewport.get("resize")();
  assert.equal(browser.meta.getAttribute("content"), MUDFLAT_VIEWPORT_CONTENTS[1]);
  browser.listeners.viewport.get("scroll")();
  assert.equal(browser.meta.getAttribute("content"), MUDFLAT_VIEWPORT_CONTENTS[0]);
  browser.window.visualViewport.scale = 1;
  browser.listeners.viewport.get("resize")();
  assert.equal(browser.meta.getAttribute("content"), MUDFLAT_VIEWPORT_CONTENTS[0], "확대가 아니면 건드리지 않는다");

  // 두 손가락이 함께 움직일 때만 막는다(한 손가락 스크롤과 누르기는 그대로).
  const touchMove = browser.listeners.document.get("touchmove");
  let prevented = 0;
  touchMove({ touches: [{}], cancelable: true, preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 0);
  touchMove({ touches: [{}, {}], cancelable: true, preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 1);
  assert.equal(browser.listeners.document.has("touchstart"), false, "누르기는 막지 않는다");

  uninstall();
  assert.equal(browser.meta.getAttribute("content"), "width=device-width, initial-scale=1");
  assert.equal(browser.root.dataset.msViewportGuard, undefined);
  assert.equal(browser.listeners.window.size, 0);
  assert.equal(browser.listeners.document.size, 0);
  assert.equal(browser.listeners.viewport.size, 0);
});

test("게임과 스타일이 세로 고정을 함께 따른다", async () => {
  const game = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
  assert.match(game, /useEffect\(\(\) => installMudflatViewportGuard\(document, window\), \[\]\);/);
  assert.match(game, /const drag = mudflatPortraitLockDelta\(event\.clientX - joystick\.originX, event\.clientY - joystick\.originY, document\.documentElement\.dataset\.msPortraitLock\);\s*const vector = mudflatJoystickVector\(drag\.x, drag\.y\);/);
  // 돌려 그린 상자의 getBoundingClientRect는 가로·세로가 뒤바뀌므로 배치 크기(offsetHeight)를 쓴다.
  assert.match(game, /setDepartureSpace\(Math\.ceil\(panel\.offsetHeight\) \+ 32\)/);

  const css = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");
  const scope = 'html\\[data-ms-portrait-lock\\] \\.game-readability-scope\\[data-game-id="mudflat-survivor"\\]';
  assert.match(css, new RegExp(`${scope}\\{display:block;position:fixed;top:0;left:0;z-index:40;width:var\\(--ms-lock-w\\);height:var\\(--ms-lock-h\\);overflow:hidden;transform-origin:0 0;--ms-vh:var\\(--ms-lock-h\\)\\}`));
  assert.match(css, /html\[data-ms-portrait-lock="left"\] \.game-readability-scope\[data-game-id="mudflat-survivor"\]\{transform:rotate\(-90deg\) translateX\(-100%\)\}/);
  assert.match(css, /html\[data-ms-portrait-lock="right"\] \.game-readability-scope\[data-game-id="mudflat-survivor"\]\{transform:rotate\(90deg\) translateY\(-100%\)\}/);
  // 돌려 그린 스크롤 상자는 가로 넘침을 숨기면 터치로 스크롤되지 않는다.
  assert.match(css, new RegExp(`${scope}>\\.ms-shell\\{height:100%;min-height:0;overflow:auto;overscroll-behavior:contain\\}`));
  assert.match(css, /html\[data-ms-viewport-guard\] body\{touch-action:pan-x pan-y\}/);
  // 화면 높이를 쓰는 배치는 세로 고정 때 바뀐 높이를 따른다.
  assert.match(css, /\.ms-canvas-wrap\{position:relative;height:calc\(var\(--ms-vh,100dvh\) - 150px\)/);
  assert.doesNotMatch(css, /\.ms-canvas-wrap\{[^}]*height:calc\(100dvh/);
  // 폰 너비 규칙은 가로로 돌아간 폰에서도 적용된다(돌려 그린 영역의 너비는 화면의 짧은 쪽).
  const widthQueries = css.match(/@media ?\(max-width:\d+px\)[^{]*\{/g) ?? [];
  assert.ok(widthQueries.length >= 40);
  for (const query of widthQueries) assert.match(query, /,\(orientation:landscape\) and \(pointer:coarse\) and \(max-height:\d+px\)\{$/, query);
});
