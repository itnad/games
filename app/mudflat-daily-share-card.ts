// 오늘의 갯벌 결과 공유 이미지(1080 × 1350, SNS 피드 4:5 비율). 문구는 mudflatDailyShareCard가 정하고 여기서는 그리기만 한다.
// 게임 장면이 있으면 위쪽에 그 판의 장면(쓰러진 순간·가장 북적였던 순간)을 넣고 아래쪽에 기록을 둔다. 판마다 그림이 달라진다.
// 장면이 없으면(캡처 실패) 예전처럼 단색 바탕 카드를 그린다. 글꼴은 페이지 글꼴을 그대로 쓴다.
import { mudflatDailyShareCard, mudflatDailyShareSceneCaption } from "./mudflat-daily-challenge.js";
import { canEncodeIndexedPng, encodeIndexedPng, quantizeRgba } from "./indexed-png.js";

export type MudflatDailyShareCard = ReturnType<typeof mudflatDailyShareCard>;

export const MUDFLAT_SHARE_CARD_WIDTH = 1080;
export const MUDFLAT_SHARE_CARD_HEIGHT = 1350;
// 카드 위쪽 장면 칸. 게임 캔버스를 이 크기로 잘라 담는다.
export const MUDFLAT_SHARE_SCENE_WIDTH = 1080;
export const MUDFLAT_SHARE_SCENE_HEIGHT = 760;
// 장면이 들어간 카드는 색이 많아 팔레트 PNG로는 크기를 못 줄인다. JPEG 품질을 낮춰 가며 이 크기 아래로 맞춘다.
export const MUDFLAT_SHARE_CARD_MAX_BYTES = 100_000;
const SCENE_JPEG_QUALITIES = [.82, .74, .66, .58, .5, .42];

export type MudflatShareSceneKind = "defeat" | "peak" | "last";
export type MudflatShareScene = { canvas: HTMLCanvasElement; kind: MudflatShareSceneKind };

/**
 * 게임 캔버스의 지금 화면을 장면 칸 크기로 잘라 담는다. 플레이어가 화면 가운데에 있으므로 가운데를 기준으로
 * 칸을 가득 채우게(cover) 자른다. target을 주면 새 캔버스를 만들지 않고 거기에 덮어 그린다. 실패하면 null.
 */
export function captureMudflatShareScene(source: HTMLCanvasElement | null, target: HTMLCanvasElement | null = null): HTMLCanvasElement | null {
  if (!source || source.width <= 0 || source.height <= 0 || typeof document === "undefined") return null;
  const canvas = target ?? document.createElement("canvas");
  canvas.width = MUDFLAT_SHARE_SCENE_WIDTH; canvas.height = MUDFLAT_SHARE_SCENE_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const scale = Math.max(canvas.width / source.width, canvas.height / source.height);
  const cropWidth = canvas.width / scale; const cropHeight = canvas.height / scale;
  try {
    context.drawImage(source, (source.width - cropWidth) / 2, (source.height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
  } catch { return null; }
  return canvas;
}

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

// 너무 긴 글자는 폭에 맞춰 글자 크기를 줄인다(최소 minSize).
function fitFont(context: CanvasRenderingContext2D, text: string, weight: number, size: number, minSize: number, maxWidth: number, family: string) {
  let current = size;
  context.font = `${weight} ${current}px ${family}`;
  while (current > minSize && context.measureText(text).width > maxWidth) {
    current -= 2;
    context.font = `${weight} ${current}px ${family}`;
  }
  return current;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// 장면이 있는 카드: 위쪽 760px에 게임 장면, 아래쪽 590px에 제목·점수·기록·주소.
function drawMudflatDailySceneCard(context: CanvasRenderingContext2D, card: MudflatDailyShareCard, family: string, scene: MudflatShareScene) {
  const width = MUDFLAT_SHARE_CARD_WIDTH; const height = MUDFLAT_SHARE_CARD_HEIGHT; const inset = 64; const sceneHeight = MUDFLAT_SHARE_SCENE_HEIGHT;
  context.fillStyle = "#23453f"; context.fillRect(0, 0, width, height);
  context.drawImage(scene.canvas, 0, 0, width, sceneHeight);
  context.textBaseline = "alphabetic"; context.textAlign = "left";

  // 장면 위 꼬리표: 왼쪽 위에 게임 이름, 오른쪽 위에 대왕 박하지 포획, 왼쪽 아래에 어떤 순간인지.
  const tag = (text: string, x: number, y: number, fill: string, color: string, alignRight = false) => {
    context.font = `900 30px ${family}`;
    const tagWidth = context.measureText(text).width + 48;
    const left = alignRight ? x - tagWidth : x;
    roundedRect(context, left, y, tagWidth, 58, 29);
    context.fillStyle = fill; context.fill();
    context.fillStyle = color; context.fillText(text, left + 24, y + 40);
  };
  tag(card.eyebrow, inset, 40, "rgba(24,48,43,.86)", "#ffc978");
  if (card.badge) tag(card.badge, width - inset, 40, "rgba(74,70,50,.92)", "#ffcf9a", true);
  tag(mudflatDailyShareSceneCaption(scene.kind), inset, sceneHeight - 90, "rgba(24,48,43,.86)", "#fff9ea");

  context.fillStyle = "#fff9ea"; fitFont(context, card.title, 900, 64, 44, width - inset * 2, family);
  context.fillText(card.title, inset, sceneHeight + 92);
  context.fillStyle = "#e2d9ca"; fitFont(context, card.dateLine, 700, 30, 24, width - inset * 2, family);
  context.fillText(card.dateLine, inset, sceneHeight + 140);

  // 점수 칸: 왼쪽에 점수, 오른쪽에 순위.
  const scoreTop = sceneHeight + 170; const scoreHeight = 170;
  roundedRect(context, inset, scoreTop, width - inset * 2, scoreHeight, 34);
  context.fillStyle = "#2f534b"; context.fill();
  context.strokeStyle = "#5b6d5c"; context.lineWidth = 2; context.stroke();
  let rankWidth = 0;
  if (card.rankText) {
    context.font = `900 34px ${family}`;
    rankWidth = context.measureText(card.rankText).width + 56;
    const rankLeft = width - inset - 36 - rankWidth;
    roundedRect(context, rankLeft, scoreTop + (scoreHeight - 64) / 2, rankWidth, 64, 32);
    context.fillStyle = "#ffd887"; context.fill();
    context.fillStyle = "#4e3520"; context.fillText(card.rankText, rankLeft + 28, scoreTop + scoreHeight / 2 + 12);
  }
  const scoreRoom = width - inset * 2 - 72 - (rankWidth ? rankWidth + 28 : 0) - (card.scoreUnit ? 64 : 0);
  const scoreSize = fitFont(context, card.scoreText, 900, card.scoreUnit ? 112 : 84, 56, scoreRoom, family);
  const scoreY = scoreTop + scoreHeight / 2 + scoreSize * .36;
  context.fillStyle = "#fff9ea"; context.fillText(card.scoreText, inset + 36, scoreY);
  if (card.scoreUnit) {
    const scoreWidth = context.measureText(card.scoreText).width;
    context.font = `800 42px ${family}`; context.fillStyle = "#ffc978";
    context.fillText(card.scoreUnit, inset + 46 + scoreWidth, scoreY);
  }

  // 기록 세 칸.
  const statTop = scoreTop + scoreHeight + 18; const gap = 18; const statWidth = (width - inset * 2 - gap * 2) / 3; const statHeight = 118;
  card.stats.forEach((stat, index) => {
    const x = inset + index * (statWidth + gap);
    roundedRect(context, x, statTop, statWidth, statHeight, 26);
    context.fillStyle = "#1d3a35"; context.fill();
    context.fillStyle = "#c4b8a9"; context.font = `700 24px ${family}`;
    context.fillText(stat.label, x + 26, statTop + 42);
    context.fillStyle = "#fff9ea"; fitFont(context, stat.value, 900, 46, 30, statWidth - 52, family);
    context.fillText(stat.value, x + 26, statTop + 94);
  });

  // 맨 아래 한 줄: 왼쪽에 권유 문구, 오른쪽에 주소.
  context.fillStyle = "#fff9ea"; context.font = `800 32px ${family}`;
  context.fillText(card.footer, inset, height - 44);
  const footerWidth = context.measureText(card.footer).width;
  context.fillStyle = "#ffc978"; fitFont(context, card.link, 800, 30, 20, width - inset * 2 - footerWidth - 28, family);
  context.textAlign = "right"; context.fillText(card.link, width - inset, height - 44); context.textAlign = "left";
}

export function drawMudflatDailyShareCard(context: CanvasRenderingContext2D, card: MudflatDailyShareCard, family: string, mascot: HTMLImageElement | null, scene: MudflatShareScene | null = null) {
  if (scene) { drawMudflatDailySceneCard(context, card, family, scene); return; }
  const width = MUDFLAT_SHARE_CARD_WIDTH; const height = MUDFLAT_SHARE_CARD_HEIGHT; const inset = 84;
  // 배경은 단색이다. 그라데이션은 PNG 압축이 거의 안 돼 파일이 1MB를 넘기 때문에 쓰지 않는다(목표 100KB 이하).
  context.fillStyle = "#23453f"; context.fillRect(0, 0, width, height);

  // 바닥의 갯벌 물결.
  context.lineWidth = 6; context.lineCap = "round";
  [0, 1, 2].forEach((row) => {
    context.strokeStyle = ["#344f45", "#3e584b", "#486050"][row];
    context.beginPath();
    const baseY = height - 310 + row * 40;
    for (let x = -20; x <= width + 20; x += 20) {
      const y = baseY + Math.sin((x / width) * Math.PI * 4 + row) * 14;
      if (x === -20) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.stroke();
  });

  if (mascot) {
    const size = 230;
    context.save();
    context.drawImage(mascot, width - inset - size + 20, 96, size, size * (mascot.naturalHeight / mascot.naturalWidth || 1));
    context.restore();
  }

  context.textBaseline = "alphabetic"; context.textAlign = "left";
  context.fillStyle = "#ffc978"; context.font = `900 30px ${family}`;
  context.fillText(card.eyebrow, inset, 150);
  context.fillStyle = "#e2d9ca"; fitFont(context, card.dateLine, 700, 36, 26, width - inset * 2 - 230, family);
  context.fillText(card.dateLine, inset, 206);
  context.fillStyle = "#fff9ea"; fitFont(context, card.title, 900, 76, 52, width - inset * 2 - 250, family);
  context.fillText(card.title, inset, 330);

  // 점수 칸.
  const scoreTop = 400; const scoreHeight = 300;
  roundedRect(context, inset, scoreTop, width - inset * 2, scoreHeight, 40);
  context.fillStyle = "#2f534b"; context.fill();
  context.strokeStyle = "#5b6d5c"; context.lineWidth = 2; context.stroke();
  if (card.rankText) {
    context.font = `900 34px ${family}`;
    const pillWidth = context.measureText(card.rankText).width + 56;
    roundedRect(context, inset + 44, scoreTop + 44, pillWidth, 64, 32);
    context.fillStyle = "#ffd887"; context.fill();
    context.fillStyle = "#4e3520"; context.fillText(card.rankText, inset + 72, scoreTop + 88);
  }
  const scoreSize = fitFont(context, card.scoreText, 900, card.scoreUnit ? 150 : 110, 72, width - inset * 2 - 200, family);
  context.fillStyle = "#fff9ea";
  // 순위 배지가 있으면 배지 아래에, 없으면 칸 가운데에 놓는다.
  const scoreY = card.rankText ? scoreTop + scoreHeight - 56 : scoreTop + scoreHeight / 2 + scoreSize * .36;
  context.fillText(card.scoreText, inset + 44, scoreY);
  if (card.scoreUnit) {
    const scoreWidth = context.measureText(card.scoreText).width;
    context.font = `800 48px ${family}`; context.fillStyle = "#ffc978";
    context.fillText(card.scoreUnit, inset + 56 + scoreWidth, scoreY);
  }

  // 기록 세 칸.
  const statTop = 740; const gap = 22; const statWidth = (width - inset * 2 - gap * 2) / 3; const statHeight = 170;
  card.stats.forEach((stat, index) => {
    const x = inset + index * (statWidth + gap);
    roundedRect(context, x, statTop, statWidth, statHeight, 30);
    context.fillStyle = "#1d3a35"; context.fill();
    context.fillStyle = "#c4b8a9"; context.font = `700 28px ${family}`;
    context.fillText(stat.label, x + 32, statTop + 60);
    context.fillStyle = "#fff9ea"; fitFont(context, stat.value, 900, 56, 36, statWidth - 64, family);
    context.fillText(stat.value, x + 32, statTop + 132);
  });

  if (card.badge) {
    context.font = `900 32px ${family}`;
    const badgeWidth = context.measureText(card.badge).width + 64;
    roundedRect(context, inset, statTop + statHeight + 34, badgeWidth, 62, 31);
    context.fillStyle = "#4a4632"; context.fill();
    context.fillStyle = "#ffcf9a"; context.fillText(card.badge, inset + 32, statTop + statHeight + 76);
  }

  context.fillStyle = "#fff9ea"; context.font = `800 42px ${family}`;
  context.fillText(card.footer, inset, height - 128);
  context.fillStyle = "#ffc978"; context.font = `800 32px ${family}`;
  context.fillText(card.link, inset, height - 78);
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * 카드를 이미지 파일로 만든다. 캔버스를 쓸 수 없으면 null.
 * 게임 장면이 있으면 JPEG(100KB 이하가 될 때까지 품질을 낮춤), 없으면 256색 팔레트 PNG다.
 */
export async function renderMudflatDailyShareCard(card: MudflatDailyShareCard, mascotSrc: string, scene: MudflatShareScene | null = null): Promise<File | null> {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = MUDFLAT_SHARE_CARD_WIDTH; canvas.height = MUDFLAT_SHARE_CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  try { await document.fonts?.ready; } catch { /* 글꼴 대기 실패는 기본 글꼴로 그린다 */ }
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  if (scene) {
    try {
      drawMudflatDailyShareCard(context, card, family, null, scene);
      let smallest: Blob | null = null;
      for (const quality of SCENE_JPEG_QUALITIES) {
        const blob = await canvasBlob(canvas, "image/jpeg", quality);
        // JPEG를 못 만드는 브라우저는 다른 형식을 돌려준다. 그때는 아래 장면 없는 카드로 넘어간다.
        if (!blob || blob.type !== "image/jpeg") { smallest = null; break; }
        smallest = blob;
        if (blob.size <= MUDFLAT_SHARE_CARD_MAX_BYTES) break;
      }
      if (smallest) return new File([smallest], card.fileName.replace(/\.png$/, ".jpg"), { type: "image/jpeg" });
    } catch { /* 아래 장면 없는 카드로 */ }
  }
  drawMudflatDailyShareCard(context, card, family, await loadImage(mascotSrc));
  // 256색 팔레트 PNG로 줄인다(100KB 이하). 압축 API가 없거나 실패하면 캔버스 기본 PNG를 쓴다.
  if (canEncodeIndexedPng()) {
    try {
      const { palette, indices } = quantizeRgba(context.getImageData(0, 0, canvas.width, canvas.height).data);
      const bytes = await encodeIndexedPng(canvas.width, canvas.height, palette, indices);
      return new File([bytes], card.fileName, { type: "image/png" });
    } catch { /* 아래 기본 PNG로 */ }
  }
  const blob = await canvasBlob(canvas, "image/png");
  return blob ? new File([blob], card.fileName, { type: "image/png" }) : null;
}
