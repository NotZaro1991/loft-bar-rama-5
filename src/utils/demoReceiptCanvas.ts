export type DemoPaymentMethod = 'cash' | 'transfer' | 'card';

export interface DemoReceiptLineItem {
  name: string;
  categoryName?: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  isPricePending?: boolean;
}

export interface DemoReceiptData {
  billNumber: string; // e.g. "LOFT BAR RAMA 5 - 0001"
  issuedAt: Date;
  tableLabel: string;
  staffLabel: string;
  guestCount: number;
  items: DemoReceiptLineItem[];
  allowance: number;
  subtotal: number;
  discount: number;
  netTotal: number;
  paymentMethod: DemoPaymentMethod;
  amountReceived: number;
  changeAmount: number;
  perPerson: number;
}

const RECEIPT_HEADER_IMAGE_SRC = '/assets/aistudio/111111_f42d8eab.png';
const FONT_KANIT = '"Kanit", "Prompt", "Noto Sans Thai", sans-serif';

export function formatMoney(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatThaiReceiptDateTime(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const beYear = date.getFullYear() + 543;
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${beYear}  เวลา ${hours}:${mins} น.`;
}

export function getPaymentMethodLabelTh(method: DemoPaymentMethod): string {
  switch (method) {
    case 'cash':
      return 'เงินสด (จำลอง)';
    case 'transfer':
      return 'โอนพร้อมเพย์ (จำลอง)';
    case 'card':
      return 'บัตรเครดิต (จำลอง)';
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Wraps Thai/English text to fit within maxWidth on the canvas context.
 */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  if (ctx.measureText(text).width <= maxWidth) {
    return [text];
  }

  const lines: string[] = [];
  let current = '';

  // Segment gracefully across characters so Thai strings without spaces wrap cleanly
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const test = current + chars[i];
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current.trim());
      current = chars[i];
      if (lines.length === maxLines - 1) {
        // Put remaining into last line with ellipsis if needed
        let rest = current + chars.slice(i + 1).join('');
        while (rest.length > 1 && ctx.measureText(`${rest}…`).width > maxWidth) {
          rest = rest.slice(0, -1);
        }
        lines.push(ctx.measureText(rest).width > maxWidth ? `${rest}…` : rest);
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current.trim().length > 0) {
    lines.push(current.trim());
  }
  return lines;
}

async function ensureKanitLoaded() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load(`400 28px Kanit`),
      document.fonts.load(`500 28px Kanit`),
      document.fonts.load(`600 32px Kanit`),
      document.fonts.load(`700 44px Kanit`),
      document.fonts.load(`italic 600 48px Kanit`),
    ]);
    await document.fonts.ready;
  } catch {
    // Fallback gracefully if font API throws
  }
}

export async function generateDemoReceiptPng(data: DemoReceiptData): Promise<string> {
  await ensureKanitLoaded();
  const headerImg = await loadImage(RECEIPT_HEADER_IMAGE_SRC);

  const width = 1080;
  const padX = 64;
  const contentWidth = width - padX * 2;

  // Pre-measure wrapped rows so dynamic canvas height never clips items
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  const displayRows: Array<{
    lines: string[];
    qtyText: string;
    unitText: string;
    totalText: string;
    isPricePending?: boolean;
  }> = [];

  if (mCtx) {
    mCtx.font = `500 28px ${FONT_KANIT}`;
    const nameColWidth = 420;
    for (const item of data.items) {
      const wrapped = wrapTextLines(mCtx, item.name, nameColWidth, 2);
      displayRows.push({
        lines: wrapped,
        qtyText: String(item.qty),
        unitText: item.isPricePending ? 'รอราคา' : formatMoney(item.unitPrice),
        totalText: item.isPricePending ? 'รอข้อมูลราคา' : formatMoney(item.lineTotal),
        isPricePending: item.isPricePending,
      });
    }
    if (data.allowance > 0) {
      displayRows.push({
        lines: ['งบสำรองเพิ่มเติม'],
        qtyText: '1',
        unitText: formatMoney(data.allowance),
        totalText: formatMoney(data.allowance),
      });
    }
  }

  const rowHeights = displayRows.map((row) => (row.lines.length > 1 ? 82 : 58));
  const totalItemsHeight = Math.max(88, rowHeights.reduce((sum, h) => sum + h, 0) + 12);

  // Dynamic total height (minimum 1680px for balanced poster aspect ratio)
  const baseFixedHeight = 1480;
  const height = Math.max(1680, baseFixedHeight + totalItemsHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  // 1. Deep Black-Purple Nightlife Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#070310');
  bgGrad.addColorStop(0.35, '#110622');
  bgGrad.addColorStop(0.7, '#0B0419');
  bgGrad.addColorStop(1, '#06020E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient purple & pink glow clouds behind receipt body
  const glowTop = ctx.createRadialGradient(width * 0.5, 420, 40, width * 0.5, 420, 580);
  glowTop.addColorStop(0, 'rgba(168, 85, 247, 0.22)');
  glowTop.addColorStop(0.55, 'rgba(157, 0, 255, 0.08)');
  glowTop.addColorStop(1, 'rgba(7, 3, 16, 0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, width, height);

  const glowBottom = ctx.createRadialGradient(
    width * 0.5,
    height - 320,
    30,
    width * 0.5,
    height - 320,
    560
  );
  glowBottom.addColorStop(0, 'rgba(236, 72, 153, 0.18)');
  glowBottom.addColorStop(0.6, 'rgba(139, 92, 246, 0.08)');
  glowBottom.addColorStop(1, 'rgba(7, 3, 16, 0)');
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, width, height);

  // Subtle fine cosmic texture dots
  ctx.save();
  ctx.fillStyle = 'rgba(216, 180, 254, 0.05)';
  for (let i = 0; i < 120; i++) {
    const px = ((i * 197 + 43) % (width - 80)) + 40;
    const py = ((i * 353 + 127) % (height - 80)) + 40;
    const pr = (i % 3) + 1;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Clip inside Outer Neon Frame & Draw Top LOFT BAR Neon Artwork Header
  const frameX = 24;
  const frameY = 24;
  const frameW = width - 48;
  const frameH = height - 48;
  const frameR = 36;

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.clip();

  const headerH = 345;
  if (headerImg) {
    // Source image is 1024x1536; crop top bar artwork cleanly (above "ตัวอย่างใบเสร็จรับเงิน")
    const sx = 18;
    const sy = 16;
    const sw = headerImg.width - 36;
    const sh = Math.round(headerImg.height * 0.215);
    ctx.drawImage(headerImg, sx, sy, sw, sh, frameX, frameY, frameW, headerH);

    // Smooth seamless fade at bottom of header image into dark purple canvas
    const fadeGrad = ctx.createLinearGradient(0, frameY + headerH - 120, 0, frameY + headerH + 6);
    fadeGrad.addColorStop(0, 'rgba(12, 5, 25, 0)');
    fadeGrad.addColorStop(0.65, 'rgba(12, 5, 25, 0.82)');
    fadeGrad.addColorStop(1, 'rgba(13, 6, 26, 1)');
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(frameX, frameY + headerH - 120, frameW, 130);
  } else {
    // Vector fallback header in case banner image is unavailable
    const fallbackGrad = ctx.createLinearGradient(0, frameY, 0, frameY + headerH);
    fallbackGrad.addColorStop(0, '#1D0938');
    fallbackGrad.addColorStop(1, '#0D061A');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(frameX, frameY, frameW, headerH);

    ctx.textAlign = 'center';
    ctx.shadowColor = '#D946EF';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 84px ${FONT_KANIT}`;
    ctx.fillText('LOFT BAR', width / 2, frameY + 185);
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#F472B6';
    ctx.font = `600 34px ${FONT_KANIT}`;
    ctx.fillText('R A M A   5', width / 2, frameY + 245);
    ctx.shadowBlur = 0;
  }

  // Prominent DEMO SAMPLE Neon Corner Stamp (top-right inside frame)
  ctx.save();
  const badgeW = 228;
  const badgeH = 48;
  const badgeX = frameX + frameW - badgeW - 26;
  const badgeY = frameY + 24;
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = 'rgba(15, 5, 32, 0.86)';
  ctx.fill();
  ctx.shadowColor = '#FF2E93';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#FF5CC8';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFE4F6';
  ctx.font = `700 22px ${FONT_KANIT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEMO SAMPLE', badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  ctx.restore();

  ctx.restore(); // End inner clip

  // 3. Title Section ("ตัวอย่างใบเสร็จรับเงิน (DEMO)")
  let cursorY = frameY + headerH + 28;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Flanking neon purple lines
  const titleText = 'ตัวอย่างใบเสร็จรับเงิน (DEMO)';
  ctx.font = `700 44px ${FONT_KANIT}`;
  const titleW = ctx.measureText(titleText).width;
  const lineGap = 24;
  const leftLineEnd = width / 2 - titleW / 2 - lineGap;
  const rightLineStart = width / 2 + titleW / 2 + lineGap;

  if (leftLineEnd > padX + 24) {
    ctx.shadowColor = '#C04BFF';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#D966FF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(padX, cursorY);
    ctx.lineTo(leftLineEnd, cursorY);
    ctx.moveTo(rightLineStart, cursorY);
    ctx.lineTo(width - padX, cursorY);
    ctx.stroke();
  }

  ctx.shadowColor = 'rgba(217, 70, 239, 0.6)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(titleText, width / 2, cursorY);
  ctx.shadowBlur = 0;

  cursorY += 46;
  ctx.fillStyle = '#F0D9FF';
  ctx.font = `500 25px ${FONT_KANIT}`;
  ctx.fillText('เพื่อใช้ในการคำนวณค่าอาหารก่อนมารับบริการ', width / 2, cursorY);

  cursorY += 34;
  ctx.fillStyle = '#FF9EE2';
  ctx.font = `600 23px ${FONT_KANIT}`;
  ctx.fillText('(ไม่ใช่หลักฐานการรับชำระเงินจริง · ไม่ใช่ใบกำกับภาษี)', width / 2, cursorY);

  // Venue Name & Address
  cursorY += 50;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 32px ${FONT_KANIT}`;
  ctx.fillText('LOFT BAR RAMA 5', width / 2, cursorY);

  cursorY += 36;
  ctx.fillStyle = '#E5DCF2';
  ctx.font = `400 25px ${FONT_KANIT}`;
  ctx.fillText('67 ถนนนครอินทร์ ตำบลตลาดขวัญ', width / 2, cursorY);

  cursorY += 34;
  ctx.fillText('อำเภอเมืองนนทบุรี จังหวัดนนทบุรี 11000', width / 2, cursorY);
  ctx.restore();

  // Divider line 1
  cursorY += 36;
  drawNeonDivider(ctx, padX, cursorY, contentWidth);

  // 4. Receipt Metadata Block
  cursorY += 44;
  const metaLabelX = padX + 8;
  const metaValueX = padX + 350;
  const metaRows: Array<[string, string]> = [
    ['เลขที่บิล :', data.billNumber],
    ['วันและเวลา :', formatThaiReceiptDateTime(data.issuedAt)],
    ['โต๊ะ / แขก :', `${data.tableLabel || 'จำลอง'}  ·  ${data.guestCount} ท่าน`],
    ['พนักงาน :', `${data.staffLabel || 'Demo'}  (DEMO SAMPLE)`],
  ];

  ctx.save();
  ctx.textBaseline = 'middle';
  for (const [label, value] of metaRows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#D7C9EE';
    ctx.font = `500 27px ${FONT_KANIT}`;
    ctx.fillText(label, metaLabelX, cursorY);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `500 27px ${FONT_KANIT}`;
    ctx.fillText(value, metaValueX, cursorY);
    cursorY += 42;
  }
  ctx.restore();

  // 5. Rounded Purple Table Header Bar
  cursorY += 10;
  const tableHeaderH = 60;
  ctx.save();
  drawRoundedRectPath(ctx, padX, cursorY, contentWidth, tableHeaderH, 16);
  const thGrad = ctx.createLinearGradient(padX, cursorY, padX + contentWidth, cursorY);
  thGrad.addColorStop(0, 'rgba(126, 34, 206, 0.62)');
  thGrad.addColorStop(0.5, 'rgba(162, 28, 175, 0.56)');
  thGrad.addColorStop(1, 'rgba(126, 34, 206, 0.62)');
  ctx.fillStyle = thGrad;
  ctx.fill();
  ctx.shadowColor = '#C04BFF';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#D966FF';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const colNameX = padX + 24;
  const colQtyX = padX + 515;
  const colUnitX = padX + 745;
  const colTotalX = padX + contentWidth - 24;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 27px ${FONT_KANIT}`;
  ctx.textBaseline = 'middle';
  const thTextY = cursorY + tableHeaderH / 2 + 1;
  ctx.textAlign = 'left';
  ctx.fillText('รายการสินค้า', colNameX, thTextY);
  ctx.textAlign = 'center';
  ctx.fillText('จำนวน', colQtyX, thTextY);
  ctx.textAlign = 'right';
  ctx.fillText('ราคา/หน่วย', colUnitX, thTextY);
  ctx.fillText('จำนวนเงิน', colTotalX, thTextY);
  ctx.restore();

  cursorY += tableHeaderH + 14;

  // 6. Itemized Rows
  if (displayRows.length === 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#A899C2';
    ctx.font = `400 26px ${FONT_KANIT}`;
    ctx.fillText('ยังไม่มีรายการสินค้าในใบเสร็จจำลอง', width / 2, cursorY + 34);
    ctx.restore();
    cursorY += 76;
  } else {
    for (let i = 0; i < displayRows.length; i++) {
      const row = displayRows[i];
      const rh = rowHeights[i];

      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.font = `500 28px ${FONT_KANIT}`;

      if (row.lines.length === 1) {
        const midY = cursorY + rh / 2;
        ctx.fillStyle = '#F8F5FF';
        ctx.textAlign = 'left';
        ctx.fillText(row.lines[0], colNameX, midY);

        ctx.textAlign = 'center';
        ctx.fillText(row.qtyText, colQtyX, midY);

        ctx.textAlign = 'right';
        ctx.fillStyle = row.isPricePending ? '#FCD34D' : '#E5DCF2';
        ctx.fillText(row.unitText, colUnitX, midY);

        ctx.fillStyle = row.isPricePending ? '#FCD34D' : '#FFFFFF';
        ctx.font = `600 28px ${FONT_KANIT}`;
        ctx.fillText(row.totalText, colTotalX, midY);
      } else {
        const line1Y = cursorY + 26;
        const line2Y = cursorY + 58;
        ctx.fillStyle = '#F8F5FF';
        ctx.textAlign = 'left';
        ctx.fillText(row.lines[0], colNameX, line1Y);
        ctx.fillText(row.lines[1], colNameX, line2Y);

        const midY = cursorY + rh / 2;
        ctx.textAlign = 'center';
        ctx.fillText(row.qtyText, colQtyX, midY);

        ctx.textAlign = 'right';
        ctx.fillStyle = row.isPricePending ? '#FCD34D' : '#E5DCF2';
        ctx.fillText(row.unitText, colUnitX, midY);

        ctx.fillStyle = row.isPricePending ? '#FCD34D' : '#FFFFFF';
        ctx.font = `600 28px ${FONT_KANIT}`;
        ctx.fillText(row.totalText, colTotalX, midY);
      }

      // Subtle dotted separator between rows
      if (i < displayRows.length - 1) {
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(padX + 12, cursorY + rh);
        ctx.lineTo(padX + contentWidth - 12, cursorY + rh);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      cursorY += rh;
    }
  }

  // Divider line 2
  cursorY += 14;
  drawNeonDivider(ctx, padX, cursorY, contentWidth);

  // 7. Totals Section
  cursorY += 46;
  const rightAmountX = padX + contentWidth - 88;
  const rightUnitX = padX + contentWidth - 10;

  ctx.save();
  ctx.textBaseline = 'middle';

  // ยอดรวม
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5EEFF';
  ctx.font = `600 32px ${FONT_KANIT}`;
  ctx.fillText('ยอดรวม', padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 40px ${FONT_KANIT}`;
  ctx.fillText(formatMoney(data.subtotal), rightAmountX, cursorY);
  ctx.font = `500 28px ${FONT_KANIT}`;
  ctx.fillStyle = '#E5DCF2';
  ctx.fillText('บาท', rightUnitX, cursorY + 2);

  // ส่วนลด
  cursorY += 50;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D7C9EE';
  ctx.font = `500 30px ${FONT_KANIT}`;
  ctx.fillText('ส่วนลด', padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = data.discount > 0 ? '#FF85D5' : '#E5DCF2';
  ctx.font = `600 32px ${FONT_KANIT}`;
  ctx.fillText(
    data.discount > 0 ? `-${formatMoney(data.discount)}` : formatMoney(0),
    rightAmountX,
    cursorY
  );
  ctx.font = `500 26px ${FONT_KANIT}`;
  ctx.fillStyle = '#D7C9EE';
  ctx.fillText('บาท', rightUnitX, cursorY + 1);
  ctx.restore();

  // Highlighted Neon Pink-Purple Box: ยอดสุทธิ
  cursorY += 38;
  const netBoxH = 84;
  ctx.save();
  drawRoundedRectPath(ctx, padX, cursorY, contentWidth, netBoxH, 18);
  const netFillGrad = ctx.createLinearGradient(padX, cursorY, padX + contentWidth, cursorY);
  netFillGrad.addColorStop(0, 'rgba(126, 34, 206, 0.52)');
  netFillGrad.addColorStop(0.55, 'rgba(192, 38, 211, 0.44)');
  netFillGrad.addColorStop(1, 'rgba(236, 72, 153, 0.48)');
  ctx.fillStyle = netFillGrad;
  ctx.fill();

  ctx.shadowColor = '#FF2E93';
  ctx.shadowBlur = 20;
  ctx.strokeStyle = '#FF6EC7';
  ctx.lineWidth = 3;
  ctx.stroke();

  const netMidY = cursorY + netBoxH / 2 + 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(255, 46, 147, 0.65)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 40px ${FONT_KANIT}`;
  ctx.fillText('ยอดสุทธิ', padX + 26, netMidY);

  // Pink-Purple Neon Highlighted Net Total Number
  const amountGrad = ctx.createLinearGradient(
    rightAmountX - 240,
    cursorY,
    rightAmountX,
    cursorY + netBoxH
  );
  amountGrad.addColorStop(0, '#FFFFFF');
  amountGrad.addColorStop(0.55, '#FF9BE4');
  amountGrad.addColorStop(1, '#E879F9');
  ctx.textAlign = 'right';
  ctx.shadowColor = 'rgba(255, 46, 147, 0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = amountGrad;
  ctx.font = `700 48px ${FONT_KANIT}`;
  ctx.fillText(formatMoney(data.netTotal), rightAmountX - 10, netMidY);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFD6F2';
  ctx.font = `600 30px ${FONT_KANIT}`;
  ctx.fillText('บาท', rightUnitX - 10, netMidY + 2);
  ctx.restore();

  // 8. Simulated Payment & Change Rows
  cursorY += netBoxH + 44;
  ctx.save();
  ctx.textBaseline = 'middle';

  // วิธีชำระเงินจำลอง
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D7C9EE';
  ctx.font = `500 28px ${FONT_KANIT}`;
  ctx.fillText('วิธีชำระเงินจำลอง :', padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 28px ${FONT_KANIT}`;
  ctx.fillText(getPaymentMethodLabelTh(data.paymentMethod), rightUnitX, cursorY);

  // เงินทดลองรับ
  cursorY += 44;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D7C9EE';
  ctx.font = `500 28px ${FONT_KANIT}`;
  ctx.fillText('เงินทดลองรับ :', padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 30px ${FONT_KANIT}`;
  ctx.fillText(formatMoney(data.amountReceived), rightAmountX, cursorY);
  ctx.font = `500 26px ${FONT_KANIT}`;
  ctx.fillStyle = '#D7C9EE';
  ctx.fillText('บาท', rightUnitX, cursorY + 1);

  // เงินทอนจำลอง
  cursorY += 44;
  const isShortfall = data.changeAmount < 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = isShortfall ? '#FCA5A5' : '#D7C9EE';
  ctx.font = `500 28px ${FONT_KANIT}`;
  ctx.fillText(isShortfall ? 'ยอดคงเหลือ (จำลอง) :' : 'เงินทอนจำลอง :', padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = isShortfall ? '#FCA5A5' : '#7DF2FF';
  ctx.font = `700 32px ${FONT_KANIT}`;
  ctx.fillText(formatMoney(Math.abs(data.changeAmount)), rightAmountX, cursorY);
  ctx.font = `500 26px ${FONT_KANIT}`;
  ctx.fillStyle = isShortfall ? '#FCA5A5' : '#A8F6FF';
  ctx.fillText('บาท', rightUnitX, cursorY + 1);

  // เฉลี่ยต่อท่าน
  cursorY += 44;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B8A5D8';
  ctx.font = `400 25px ${FONT_KANIT}`;
  ctx.fillText(`เฉลี่ยต่อท่าน (${data.guestCount} ท่าน) :`, padX + 12, cursorY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E9D5FF';
  ctx.font = `600 27px ${FONT_KANIT}`;
  ctx.fillText(formatMoney(data.perPerson), rightAmountX, cursorY);
  ctx.font = `400 24px ${FONT_KANIT}`;
  ctx.fillStyle = '#B8A5D8';
  ctx.fillText('บาท', rightUnitX, cursorY + 1);
  ctx.restore();

  // 9. Footer Thank You & Explicit DEMO SAMPLE Stamp
  const footerBaseY = height - 210;
  drawNeonDivider(ctx, padX, footerBaseY - 36, contentWidth, 0.55);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const thankText = 'ขอบคุณที่มาใช้บริการ';
  ctx.font = `italic 600 46px ${FONT_KANIT}`;
  const thankW = ctx.measureText(thankText).width;
  const thankY = footerBaseY + 18;

  // Flanking neon purple lines
  ctx.shadowColor = '#C04BFF';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#C04BFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX, thankY);
  ctx.lineTo(width / 2 - thankW / 2 - 24, thankY);
  ctx.moveTo(width / 2 + thankW / 2 + 24, thankY);
  ctx.lineTo(width - padX, thankY);
  ctx.stroke();

  ctx.shadowColor = '#FF2E93';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#FF62D1';
  ctx.fillText(thankText, width / 2, thankY);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#F3E8FF';
  ctx.font = `600 28px ${FONT_KANIT}`;
  ctx.fillText('L O F T   B A R   R A M A   5', width / 2, footerBaseY + 74);

  // Explicit DEMO SAMPLE footer pill
  const stampW = contentWidth - 40;
  const stampH = 48;
  const stampX = (width - stampW) / 2;
  const stampY = footerBaseY + 104;
  drawRoundedRectPath(ctx, stampX, stampY, stampW, stampH, 12);
  ctx.fillStyle = 'rgba(157, 0, 255, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 110, 199, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#FFE4F6';
  ctx.font = `600 22px ${FONT_KANIT}`;
  ctx.fillText(
    'DEMO SAMPLE · ตัวอย่างใบเสร็จเพื่อการสาธิตและคำนวณงบเท่านั้น ไม่ใช่เอกสารรับเงินจริง',
    width / 2,
    stampY + stampH / 2 + 1
  );
  ctx.restore();

  // 10. Outer Neon Purple Glowing Frame Border (drawn on top so corners are razor crisp)
  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.shadowColor = '#A855F7';
  ctx.shadowBlur = 28;
  ctx.strokeStyle = '#C04BFF';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.shadowColor = '#E879F9';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#F0ABFC';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL('image/png', 1.0);
}

function drawNeonDivider(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  alpha = 1
) {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, `rgba(168, 85, 247, ${0.45 * alpha})`);
  grad.addColorStop(0.5, `rgba(232, 121, 249, ${0.95 * alpha})`);
  grad.addColorStop(1, `rgba(168, 85, 247, ${0.45 * alpha})`);
  ctx.shadowColor = '#C04BFF';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}
