// 오늘의 갯벌 결과 공유 이미지(1080 × 1350, SNS 피드 4:5 비율). 문구는 mudflatDailyShareCard가 정하고 여기서는 그리기만 한다.
// 결과 화면과 같은 짙은 청록 바탕·호박색 강조를 쓰고, 글꼴은 페이지 글꼴을 그대로 쓴다.
import { mudflatDailyShareCard } from "./mudflat-daily-challenge.js";
import { canEncodeIndexedPng, encodeIndexedPng, quantizeRgba } from "./indexed-png.js";

export type MudflatDailyShareCard = ReturnType<typeof mudflatDailyShareCard>;

export const MUDFLAT_SHARE_CARD_WIDTH = 1080;
export const MUDFLAT_SHARE_CARD_HEIGHT = 1350;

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

export function drawMudflatDailyShareCard(context: CanvasRenderingContext2D, card: MudflatDailyShareCard, family: string, mascot: HTMLImageElement | null) {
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

/** 카드를 PNG 파일로 만든다. 캔버스를 쓸 수 없으면 null. */
export async function renderMudflatDailyShareCard(card: MudflatDailyShareCard, mascotSrc: string): Promise<File | null> {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = MUDFLAT_SHARE_CARD_WIDTH; canvas.height = MUDFLAT_SHARE_CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  try { await document.fonts?.ready; } catch { /* 글꼴 대기 실패는 기본 글꼴로 그린다 */ }
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  drawMudflatDailyShareCard(context, card, family, await loadImage(mascotSrc));
  // 256색 팔레트 PNG로 줄인다(100KB 이하). 압축 API가 없거나 실패하면 캔버스 기본 PNG를 쓴다.
  if (canEncodeIndexedPng()) {
    try {
      const { palette, indices } = quantizeRgba(context.getImageData(0, 0, canvas.width, canvas.height).data);
      const bytes = await encodeIndexedPng(canvas.width, canvas.height, palette, indices);
      return new File([bytes], card.fileName, { type: "image/png" });
    } catch { /* 아래 기본 PNG로 */ }
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob ? new File([blob], card.fileName, { type: "image/png" }) : null;
}
