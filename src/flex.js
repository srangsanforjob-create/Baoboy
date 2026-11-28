const { P, CATS } = require('./catalog');
const { addMonths } = require('./months');

const thaiMonthsFull = [
  '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const thaiMonthsShort = [
  '', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
];

// ต้นทุนต่อหน่วยของสินค้าหมวด Amenity (อิง index ใน catalog.js ชุดใหม่)
const AMENITY_UNIT_COSTS = {
  3: 36, // แก้ว (Mug) = 36 บาท
  4: 46, // แก้ว (Pint) = 46 บาท
};

function formatMoney(num) {
  const n = Number(num) || 0;
  return `${n.toLocaleString('en-US')} บาท`;
}

function safeLabel(str, fallback = 'ตกลง') {
  const clean = String(str ?? '').replace(/\s+/g, ' ').trim() || fallback;
  return Array.from(clean).slice(0, 20).join('') || fallback;
}

function safeText(str, fallback = '-') {
  const clean = String(str ?? '').trim();
  return clean.length > 0 ? clean : fallback;
}

function formatMonthFull(ym) {
  if (!ym) return 'ไม่ระบุเดือน';
  const parts = String(ym).split('-');
  const y = parts[0] || '';
  const mIdx = parseInt(parts[1], 10);
  const mName = thaiMonthsFull[mIdx] || parts[1] || '';
  return safeText(`${mName} ${y}`, 'ไม่ระบุเดือน');
}

function formatMonthShort(ym) {
  if (!ym) return 'เดือนนี้';
  const parts = String(ym).split('-');
  const y = parts[0] || '';
  const mIdx = parseInt(parts[1], 10);
  const mName = thaiMonthsShort[mIdx] || parts[1] || '';
  const shortY = y ? String(y).slice(-2) : '';
  return safeLabel(`${mName} ${shortY}`, 'เดือน');
}

// 1. การ์ดยืนยันออเดอร์ + ตัวเลือกเดือน/ปี
function confirmMessage(order, pendingId) {
  const currentYm = order.ym || '';
  const rawQuickMonths = [
    addMonths(currentYm, -1),
    currentYm,
    addMonths(currentYm, 1),
    addMonths(currentYm, 2)
  ].filter((ym) => typeof ym === 'string' && ym.trim().length > 0);

  const uniqueQuickMonths = [...new Set(rawQuickMonths)].slice(0, 4);

  const quickMonthButtons = uniqueQuickMonths.map((ym) => {
    const isSelected = ym === currentYm;
    return {
      type: 'button',
      style: isSelected ? 'primary' : 'secondary',
      ...(isSelected ? { color: '#1DB446' } : {}),
      height: 'sm',
      action: {
        type: 'postback',
        label: formatMonthShort(ym),
        data: `a=setym&p=${encodeURIComponent(String(pendingId))}&ym=${encodeURIComponent(ym)}`
      }
    };
  });

  const itemRows = [];
  const orderItems = Array.isArray(order.items) ? order.items : [];

  orderItems.forEach((item, idx) => {
    const hasValidPid =
      item.pid !== null &&
      item.pid !== undefined &&
      Array.isArray(P[item.pid]) &&
      typeof P[item.pid][0] === 'string' &&
      P[item.pid][0].trim().length > 0;

    const rawLabel = safeText(item.raw, 'ไม่ระบุ');
    const prodName = hasValidPid ? safeText(P[item.pid][0], 'สินค้า') : `❓ "${rawLabel}" (เลือกสินค้า)`;
    const qtyNum = Number(item.q);
    const qtyText = `x${Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1}`;
    const lineText = safeText(`${prodName}${item.isSupport ? ' [แถม]' : ''}`, 'รายการสินค้า');

    itemRows.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'sm',
      contents: [
        {
          type: 'text',
          text: lineText,
          size: 'sm',
          color: hasValidPid ? '#1E293B' : '#DC2626',
          weight: hasValidPid ? 'regular' : 'bold',
          flex: 4,
          wrap: true
        },
        {
          type: 'text',
          text: safeText(qtyText, 'x1'),
          size: 'sm',
          color: '#475569',
          weight: 'bold',
          align: 'end',
          flex: 1
        }
      ]
    });

    if (!hasValidPid && Array.isArray(item.c) && item.c.length > 0) {
      const choiceButtons = item.c
        .slice(0, 3)
        .filter((cid) => cid !== null && cid !== undefined && Array.isArray(P[cid]) && P[cid][0])
        .map((cid) => ({
          type: 'button',
          style: 'secondary',
          height: 'sm',
          margin: 'xs',
          action: {
            type: 'postback',
            label: safeLabel(P[cid][0], 'เลือกสินค้า'),
            data: `a=pick&p=${encodeURIComponent(String(pendingId))}&i=${idx}&c=${cid}`
          }
        }));

      if (choiceButtons.length > 0) {
        itemRows.push({
          type: 'box',
          layout: 'vertical',
          margin: 'xs',
          contents: choiceButtons
        });
      }
    }
  });

  if (itemRows.length === 0) {
    itemRows.push({
      type: 'text',
      text: 'ไม่มีรายการสินค้า',
      size: 'sm',
      color: '#64748B',
      margin: 'sm'
    });
  }

  const monthFullText = formatMonthFull(currentYm);
  const dayText = safeText(order.day, '-');

  return {
    type: 'flex',
    altText: safeLabel(`ยืนยันออเดอร์วันที่ ${dayText} (${monthFullText})`, 'ยืนยันออเดอร์').slice(0, 300),
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0F172A',
        paddingAll: 'md',
        contents: [
          {
            type: 'text',
            text: '📅 ระบุเดือน/ปี และตรวจสอบรายการ',
            color: '#94A3B8',
            size: 'xs',
            weight: 'bold'
          },
          {
            type: 'text',
            text: safeText(`วันที่ ${dayText} ${monthFullText}`, 'ยืนยันออเดอร์'),
            color: '#FFFFFF',
            size: 'lg',
            weight: 'bold',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            contents: [
              {
                type: 'button',
                style: 'secondary',
                height: 'sm',
                action: {
                  type: 'postback',
                  label: safeLabel('◀ เดือนก่อน'),
                  data: `a=mm&p=${encodeURIComponent(String(pendingId))}&d=-1`
                }
              },
              {
                type: 'button',
                style: 'secondary',
                height: 'sm',
                action: {
                  type: 'postback',
                  label: safeLabel('เดือนหน้า ▶'),
                  data: `a=mm&p=${encodeURIComponent(String(pendingId))}&d=1`
                }
              }
            ]
          },
          ...(quickMonthButtons.length > 0
            ? [
                {
                  type: 'box',
                  layout: 'horizontal',
                  spacing: 'xs',
                  margin: 'sm',
                  contents: quickMonthButtons
                }
              ]
            : []),
          {
            type: 'separator',
            margin: 'md'
          },
          {
            type: 'text',
            text: 'รายการสินค้า:',
            size: 'xs',
            color: '#64748B',
            weight: 'bold',
            margin: 'md'
          },
          ...itemRows
        ]
      },
      footer: {
        type: 'box',
        layout: 'horizontal',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'secondary',
            action: {
              type: 'postback',
              label: safeLabel('❌ ยกเลิก'),
              data: `a=cancel&p=${encodeURIComponent(String(pendingId))}`
            }
          },
          {
            type: 'button',
            style: 'primary',
            color: '#1DB446',
            action: {
              type: 'postback',
              label: safeLabel('✅ ยืนยันบันทึก'),
              data: `a=ok&p=${encodeURIComponent(String(pendingId))}`
            }
          }
        ]
      }
    }
  };
}

// คำนวณยอดสะสมข้ามทุกเดือน (ไม่แยกเดือน):
// 1) ยอดซื้อสะสมรวม (ทุกสินค้าที่สั่งซื้อปกติ ไม่รวมของแถม)
// 2) ยอดเบิก Amenity สะสม + ต้นทุนรวม Amenity
function computeCumulativeStats(allOrders) {
  const purchaseTotals = {};
  let purchaseTotalQty = 0;
  let purchaseDraftQty = 0;

  const amenityTotals = {};
  let amenityTotalQty = 0;
  let amenityTotalCost = 0;

  if (!Array.isArray(allOrders)) {
    return {
      purchaseTotals,
      purchaseTotalQty,
      purchaseDraftQty,
      amenityTotals,
      amenityTotalQty,
      amenityTotalCost
    };
  }

  allOrders.forEach((o) => {
    const oItems = Array.isArray(o && o.items) ? o.items : [];
    oItems.forEach((i) => {
      const hasProd = i.pid !== null && i.pid !== undefined && Array.isArray(P[i.pid]);
      if (!hasProd || i.isSupport) return;

      const cat = P[i.pid][1];
      const qty = Number(i.q);
      const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;

      if (cat === 'amenity') {
        amenityTotals[i.pid] = (amenityTotals[i.pid] || 0) + safeQty;
        amenityTotalQty += safeQty;

        const unitCost = AMENITY_UNIT_COSTS[Number(i.pid)];
        if (typeof unitCost === 'number') {
          amenityTotalCost += safeQty * unitCost;
        }
      } else {
        purchaseTotals[i.pid] = (purchaseTotals[i.pid] || 0) + safeQty;
        purchaseTotalQty += safeQty;
        if (cat === 'd') {
          purchaseDraftQty += safeQty;
        }
      }
    });
  });

  return {
    purchaseTotals,
    purchaseTotalQty,
    purchaseDraftQty,
    amenityTotals,
    amenityTotalQty,
    amenityTotalCost
  };
}

// 2. การ์ดสรุปยอดรายเดือน + ยอดซื้อสะสมทุกเดือน + ยอด Amenity สะสมและต้นทุนรวม
function monthsMessage(monthList, allOrders = null) {
  const safeList = Array.isArray(monthList) && monthList.length > 0 ? monthList.slice(0, 10) : [['', []]];

  const sourceOrdersForCumulative = Array.isArray(allOrders)
    ? allOrders
    : safeList.flatMap(([, orders]) => (Array.isArray(orders) ? orders : []));

  const cumulative = computeCumulativeStats(sourceOrdersForCumulative);

  const bubbles = safeList.map(([ym, orders]) => {
    const statusMap = {
      order: { label: 'รอจัดส่ง', color: '#D97706' },
      delivery: { label: 'รอชำระ', color: '#DC2626' },
      paid: { label: 'ชำระแล้ว', color: '#16A34A' }
    };

    const normalTotals = {};
    const installTotals = {};
    const posmTotals = {};
    const supportTotals = {};
    let draftTotal = 0;

    const orderBoxes = [];
    if (!Array.isArray(orders) || orders.length === 0) {
      orderBoxes.push({
        type: 'text',
        text: 'ยังไม่มีรายการออเดอร์ในเดือนนี้',
        size: 'sm',
        color: '#94A3B8',
        align: 'center',
        margin: 'lg'
      });
    } else {
      const maxOrdersPerBubble = 15;
      const visibleOrders = orders.slice(0, maxOrdersPerBubble);

      orders.forEach((o) => {
        const oItems = Array.isArray(o.items) ? o.items : [];
        oItems.forEach((i) => {
          const hasProd = i.pid !== null && i.pid !== undefined && Array.isArray(P[i.pid]);
          const prod = hasProd ? P[i.pid] : null;
          const cat = prod && prod[1] ? prod[1] : 'otheralc';
          const qty = Number(i.q);
          const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;

          if (hasProd) {
            if (i.isSupport) {
              supportTotals[i.pid] = (supportTotals[i.pid] || 0) + safeQty;
            } else if (cat === 'amenity') {
              // สะสมข้ามทุกเดือนผ่าน computeCumulativeStats
            } else if (cat === 'install') {
              installTotals[i.pid] = (installTotals[i.pid] || 0) + safeQty;
            } else if (cat === 'posm') {
              posmTotals[i.pid] = (posmTotals[i.pid] || 0) + safeQty;
            } else {
              normalTotals[i.pid] = (normalTotals[i.pid] || 0) + safeQty;
              if (cat === 'd') {
                draftTotal += safeQty;
              }
            }
          }
        });
      });

      visibleOrders.forEach((o) => {
        const st = statusMap[o.status] || { label: safeText(o.status, 'รอจัดส่ง'), color: '#64748B' };
        const oItems = Array.isArray(o.items) ? o.items : [];

        const lines = oItems.map((i) => {
          const hasProd = i.pid !== null && i.pid !== undefined && Array.isArray(P[i.pid]);
          const prod = hasProd ? P[i.pid] : null;
          const name = safeText(prod && prod[0], 'สินค้า');
          const qty = Number(i.q);
          const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;
          return `${name} x${safeQty}${i.isSupport ? ' (แถม)' : ''}`;
        });

        const itemsDesc = safeText(lines.join('\n'), 'ไม่มีรายการสินค้า');

        orderBoxes.push({
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#F8FAFC',
          cornerRadius: 'md',
          paddingAll: 'sm',
          margin: 'sm',
          contents: [
            {
              type: 'box',
              layout: 'horizontal',
              contents: [
                {
                  type: 'text',
                  text: safeText(`วันที่ ${o.day || '-'}`, 'วันที่ -'),
                  weight: 'bold',
                  size: 'sm',
                  color: '#0F172A',
                  flex: 2
                },
                {
                  type: 'text',
                  text: safeText(`● ${st.label}`, '● รอจัดส่ง'),
                  size: 'xs',
                  weight: 'bold',
                  color: st.color,
                  align: 'end',
                  flex: 3
                }
              ]
            },
            {
              type: 'text',
              text: itemsDesc,
              size: 'xs',
              color: '#334155',
              wrap: true,
              margin: 'xs'
            },
            {
              type: 'box',
              layout: 'horizontal',
              spacing: 'xs',
              margin: 'sm',
              contents: [
                {
                  type: 'button',
                  style: o.status === 'order' ? 'primary' : 'secondary',
                  ...(o.status === 'order' ? { color: '#D97706' } : {}),
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: safeLabel('รอจัดส่ง'),
                    data: `a=status&o=${o.id}&s=order`
                  }
                },
                {
                  type: 'button',
                  style: o.status === 'delivery' ? 'primary' : 'secondary',
                  ...(o.status === 'delivery' ? { color: '#DC2626' } : {}),
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: safeLabel('รอชำระ'),
                    data: `a=status&o=${o.id}&s=delivery`
                  }
                },
                {
                  type: 'button',
                  style: o.status === 'paid' ? 'primary' : 'secondary',
                  ...(o.status === 'paid' ? { color: '#16A34A' } : {}),
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: safeLabel('ชำระแล้ว'),
                    data: `a=status&o=${o.id}&s=paid`
                  }
                },
                {
                  type: 'button',
                  style: 'secondary',
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: safeLabel('ลบ'),
                    data: `a=del&o=${o.id}`
                  }
                }
              ]
            }
          ]
        });
      });

      if (orders.length > maxOrdersPerBubble) {
        orderBoxes.push({
          type: 'text',
          text: `...แสดง ${maxOrdersPerBubble} จาก ${orders.length} รายการ (ยอดรวมคำนวณครบทุกรายการแล้ว)`,
          size: 'xs',
          color: '#64748B',
          wrap: true,
          margin: 'sm'
        });
      }
    }

    const buildCategorySummary = (title, color, totalsObj, totalCount = null, totalLabel = 'ยอดรวมหมวด:') => {
      const entries = Object.entries(totalsObj);
      if (entries.length === 0) return [];

      const boxContents = [
        {
          type: 'text',
          text: safeText(title, 'หมวดหมู่'),
          weight: 'bold',
          size: 'xs',
          color: color,
          margin: 'md'
        }
      ];

      if (totalCount !== null && totalCount > 0) {
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: safeText(totalLabel, 'ยอดรวม:'),
              size: 'xs',
              weight: 'bold',
              color: color,
              flex: 4
            },
            {
              type: 'text',
              text: `${totalCount}`,
              size: 'xs',
              weight: 'bold',
              color: color,
              align: 'end',
              flex: 1
            }
          ]
        });
      }

      entries.forEach(([pid, qty]) => {
        const itemName = safeText(P[pid] && P[pid][0], 'สินค้า');
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: itemName,
              size: 'xs',
              color: '#334155',
              flex: 4
            },
            {
              type: 'text',
              text: `${qty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              align: 'end',
              flex: 1
            }
          ]
        });
      });

      return boxContents;
    };

    const buildCumulativePurchaseSummary = () => {
      const entries = Object.entries(cumulative.purchaseTotals);
      if (entries.length === 0 && cumulative.purchaseTotalQty === 0) {
        return [];
      }

      const boxContents = [
        {
          type: 'text',
          text: '🛒 ยอดซื้อสะสม (ทุกเดือน):',
          weight: 'bold',
          size: 'xs',
          color: '#0F172A',
          margin: 'md'
        },
        {
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: 'ยอดซื้อสะสมรวม:',
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              flex: 4
            },
            {
              type: 'text',
              text: `${cumulative.purchaseTotalQty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              align: 'end',
              flex: 1
            }
          ]
        }
      ];

      if (cumulative.purchaseDraftQty > 0) {
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: '🍺 เบียร์สดสะสม (L, R, D):',
              size: 'xs',
              weight: 'bold',
              color: '#0284C7',
              flex: 4
            },
            {
              type: 'text',
              text: `${cumulative.purchaseDraftQty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0284C7',
              align: 'end',
              flex: 1
            }
          ]
        });
      }

      entries.forEach(([pid, qty]) => {
        const itemName = safeText(P[pid] && P[pid][0], 'สินค้า');
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: itemName,
              size: 'xs',
              color: '#334155',
              flex: 4
            },
            {
              type: 'text',
              text: `${qty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              align: 'end',
              flex: 1
            }
          ]
        });
      });

      return boxContents;
    };

    const buildCumulativeAmenitySummary = () => {
      const entries = Object.entries(cumulative.amenityTotals);
      if (entries.length === 0 && cumulative.amenityTotalQty === 0 && cumulative.amenityTotalCost === 0) {
        return [];
      }

      const boxContents = [
        {
          type: 'text',
          text: '🍺 ยอดเบิก Amenity (สะสมทุกเดือน):',
          weight: 'bold',
          size: 'xs',
          color: '#2563EB',
          margin: 'md'
        },
        {
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: 'ยอดรวม Amenity สะสม:',
              size: 'xs',
              weight: 'bold',
              color: '#2563EB',
              flex: 4
            },
            {
              type: 'text',
              text: `${cumulative.amenityTotalQty}`,
              size: 'xs',
              weight: 'bold',
              color: '#2563EB',
              align: 'end',
              flex: 1
            }
          ]
        },
        {
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: '💰 ต้นทุน Amenity รวม:',
              size: 'xs',
              weight: 'bold',
              color: '#1D4ED8',
              flex: 3
            },
            {
              type: 'text',
              text: formatMoney(cumulative.amenityTotalCost),
              size: 'xs',
              weight: 'bold',
              color: '#1D4ED8',
              align: 'end',
              flex: 2
            }
          ]
        }
      ];

      entries.forEach(([pid, qty]) => {
        const itemName = safeText(P[pid] && P[pid][0], 'สินค้า');
        const unitCost = AMENITY_UNIT_COSTS[Number(pid)];
        const lineCostText = typeof unitCost === 'number' ? ` (${(qty * unitCost).toLocaleString('en-US')} ฿)` : '';

        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: safeText(`${itemName}${lineCostText}`, itemName),
              size: 'xs',
              color: '#334155',
              wrap: true,
              flex: 4
            },
            {
              type: 'text',
              text: `${qty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              align: 'end',
              flex: 1
            }
          ]
        });
      });

      return boxContents;
    };

    const buildNormalCategorySummary = () => {
      const entries = Object.entries(normalTotals);
      if (entries.length === 0 && draftTotal === 0) return [];

      const boxContents = [
        {
          type: 'text',
          text: '📦 สินค้าปกติ (เดือนนี้):',
          weight: 'bold',
          size: 'xs',
          color: '#0F172A',
          margin: 'md'
        }
      ];

      if (draftTotal > 0) {
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: '🍺 ยอดรวมเบียร์สด (L, R, D):',
              size: 'xs',
              weight: 'bold',
              color: '#0284C7',
              flex: 4
            },
            {
              type: 'text',
              text: `${draftTotal}`,
              size: 'xs',
              weight: 'bold',
              color: '#0284C7',
              align: 'end',
              flex: 1
            }
          ]
        });
      }

      entries.forEach(([pid, qty]) => {
        const itemName = safeText(P[pid] && P[pid][0], 'สินค้า');
        boxContents.push({
          type: 'box',
          layout: 'horizontal',
          margin: 'xs',
          contents: [
            {
              type: 'text',
              text: itemName,
              size: 'xs',
              color: '#334155',
              flex: 4
            },
            {
              type: 'text',
              text: `${qty}`,
              size: 'xs',
              weight: 'bold',
              color: '#0F172A',
              align: 'end',
              flex: 1
            }
          ]
        });
      });

      return boxContents;
    };

    const summaryContents = [
      {
        type: 'separator',
        margin: 'md'
      },
      {
        type: 'text',
        text: '📊 สรุปยอดและยอดสะสม',
        weight: 'bold',
        size: 'sm',
        color: '#0F172A',
        margin: 'md'
      },
      ...buildCumulativePurchaseSummary(),
      ...buildNormalCategorySummary(),
      ...buildCumulativeAmenitySummary(),
      ...buildCategorySummary('🛠️ ยอดติดตั้ง (Install):', '#0F766E', installTotals),
      ...buildCategorySummary('🪧 ยอดสื่อ POSM:', '#7C3AED', posmTotals),
      ...buildCategorySummary('🎁 ยอด Support (ของแถม):', '#D97706', supportTotals)
    ];

    const monthTitle = formatMonthFull(ym);

    return {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#1DB446',
        paddingAll: 'md',
        contents: [
          {
            type: 'text',
            text: '📊 สรุปออเดอร์ประจำเดือน',
            color: '#DCFCE7',
            size: 'xs',
            weight: 'bold'
          },
          {
            type: 'text',
            text: monthTitle,
            color: '#FFFFFF',
            size: 'lg',
            weight: 'bold',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          ...orderBoxes,
          ...summaryContents
        ]
      }
    };
  });

  return {
    type: 'flex',
    altText: 'สรุปรายการออเดอร์',
    contents: bubbles.length > 1 ? { type: 'carousel', contents: bubbles } : bubbles[0]
  };
}

// 3. การ์ดคู่มือการใช้งาน
function helpMessage() {
  return {
    type: 'flex',
    altText: 'คู่มือการใช้งานบอท',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0F172A',
        paddingAll: 'md',
        contents: [
          {
            type: 'text',
            text: '📖 คู่มือการใช้งานบอท',
            color: '#93C5FD',
            size: 'xs',
            weight: 'bold'
          },
          {
            type: 'text',
            text: 'Baoboy Order & Summary',
            color: '#FFFFFF',
            size: 'lg',
            weight: 'bold',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📝 การบันทึกออเดอร์',
            size: 'sm',
            weight: 'bold',
            color: '#0F172A'
          },
          {
            type: 'text',
            text: '• พิมพ์: <วัน> <รหัส/ชื่อสินค้า> <จำนวน>\n  เช่น: 28 L 5 M 3\n• ระบุวันที่แบบ วว/ดด/ปป ได้:\n  เช่น: 15/11/26 R 2 bill\n• ของแถม: พิมพ์ แถม หรือ support นำหน้า\n  เช่น: แถม R 2\n• สถานะ: order / bill (รอชำระ) / paid',
            size: 'xs',
            color: '#334155',
            wrap: true,
            margin: 'xs'
          },
          {
            type: 'separator',
            margin: 'md'
          },
          {
            type: 'text',
            text: '📊 การดูสรุปยอด',
            size: 'sm',
            weight: 'bold',
            color: '#0F172A',
            margin: 'md'
          },
          {
            type: 'text',
            text: '• สรุป (ยอดซื้อสะสม + Amenity สะสมทุกเดือน)\n• สรุป พ.ย. หรือ สรุป Nov (ดูเฉพาะเดือน)',
            size: 'xs',
            color: '#334155',
            wrap: true,
            margin: 'xs'
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#2563EB',
            height: 'sm',
            action: {
              type: 'postback',
              label: safeLabel('📋 ดูรหัสสินค้าทั้งหมด'),
              data: 'a=codes'
            }
          },
          {
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            contents: [
              {
                type: 'button',
                style: 'secondary',
                height: 'sm',
                action: {
                  type: 'message',
                  label: safeLabel('ดูสรุปยอดทั้งหมด'),
                  text: 'สรุป'
                }
              },
              {
                type: 'button',
                style: 'secondary',
                height: 'sm',
                action: {
                  type: 'message',
                  label: safeLabel('ดูสรุปเดือนนี้'),
                  text: 'สรุป เดือนนี้'
                }
              }
            ]
          }
        ]
      }
    }
  };
}

// 4. การ์ดรหัสสินค้าทั้งหมด
function codesMessage() {
  const sections = [
    {
      title: `🍺 ${CATS.d || 'Draft Beer'}`,
      color: '#0284C7',
      body: '• L → GTD LAGER 20L\n• R → GTD ROSE 20L\n• D → GTD DUNKEL'
    },
    {
      title: `🍻 ${CATS.amenity || 'Amenity'}`,
      color: '#2563EB',
      body: '• M / Mug / แก้ว → แก้ว (Mug) [36฿]\n• P / Pint → แก้ว (Pint) [46฿]\n• J / Jug / เหยือก → เหยือก (Jug)\n• T / Tower / ทาวเวอร์ → ทาวเวอร์ (Tower)\n• CO / CO2 → CO2 | ICE → ถังน้ำแข็ง\n• Coast → ที่รองแก้ว'
    },
    {
      title: `🛠️ ${CATS.install || 'Install'}`,
      color: '#0F766E',
      body: '• H40L / Hoshizaki 40 → Hoshizaki 40L\n• H90 / Hoshizaki 90 → Hoshizaki 90L\n• H120 / Hoshizaki 120 → Hoshizaki 120L\n• Celli → Celli\n• SCT / Counter → Standless Counter\n• Table → Standless Table'
    },
    {
      title: `🪧 ${CATS.posm || 'POSM'}`,
      color: '#7C3AED',
      body: '• AST / A-Stand / AStand → A-Stand\n• LEDA2V / A2 แนวตั้ง → LED Signage A2 แนวตั้ง\n• LEDA2L / A2 แนวนอน → LED Signage A2 แนวนอน\n• LEDA3V / A3 แนวตั้ง → LED Signage A3 แนวตั้ง\n• LEDA3L / A3 แนวนอน → LED Signage A3 แนวนอน\n• LEDA4V / A4 แนวตั้ง → LED Signage A4 แนวตั้ง\n• LEDA4L / A4 แนวนอน → LED Signage A4 แนวนอน\n• ACLA5 / A5 → อะคริลิกตั้งโต๊ะ A5\n• ACLA6 / A6 → อะคริลิกตั้งโต๊ะ A6\n• MHD / Menu Holder → ตัวหนีบเมนู / Menu Holder'
    },
    {
      title: `🥃 ${CATS.otheralc || 'OtherALC'}`,
      color: '#B45309',
      body: '• GALF → Galaxy แบน 350ml\n• GALR → Galaxy กลม 700ml\n• TEND3 → Tendo 360ml | TEND7 → Tendo 700ml\n• KACH → Kacha 375ml\n• SOJY → Soju โยเกิร์ต | SOJP → Soju พีช\n• SOJG → Soju องุ่น | SOJF → Soju เกรปฟรุ๊ต\n• SOJS → Soju สตรอเบอรี่'
    },
    {
      title: `🍾 ${CATS.b || 'Bottle/Cans Beer'}`,
      color: '#15803D',
      body: '• LB → CARABAO LAGER bottle 620ml\n• DB → CARABAO DUNKEL bottle 620ml\n• LC → CARABAO LAGER can 490ml\n• DC → CARABAO DUNKEL can 490ml\n• WC → TAWANDANG WEIZEN can 490ml\n• RC → TAWANDANG ROSE can 490ml\n• IPAC → TAWANDANG IPA can 490ml\n• PTYB → PATTAYA 320ml / PHUKET 320ml\n• PTYC → PATTAYA 490ml / PHUKET 490ml'
    }
  ];

  const bodyContents = [];
  sections.forEach((sec, idx) => {
    if (idx > 0) {
      bodyContents.push({ type: 'separator', margin: 'md' });
    }
    bodyContents.push({
      type: 'text',
      text: safeText(sec.title),
      size: 'xs',
      weight: 'bold',
      color: sec.color,
      margin: idx === 0 ? 'none' : 'md'
    });
    bodyContents.push({
      type: 'text',
      text: safeText(sec.body),
      size: 'xs',
      color: '#334155',
      wrap: true,
      margin: 'xs'
    });
  });

  return {
    type: 'flex',
    altText: 'รหัสสินค้าทั้งหมด',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#14532D',
        paddingAll: 'md',
        contents: [
          {
            type: 'text',
            text: '📋 รหัสสินค้าทั้งหมด',
            color: '#BBF7D0',
            size: 'xs',
            weight: 'bold'
          },
          {
            type: 'text',
            text: 'รายการรหัสย่อและชื่อสินค้า',
            color: '#FFFFFF',
            size: 'lg',
            weight: 'bold',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: bodyContents
      },
      footer: {
        type: 'box',
        layout: 'horizontal',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: safeLabel('◀ กลับหน้าคู่มือ'),
              data: 'a=help'
            }
          },
          {
            type: 'button',
            style: 'primary',
            color: '#1DB446',
            height: 'sm',
            action: {
              type: 'message',
              label: safeLabel('ดูสรุปยอดทั้งหมด'),
              text: 'สรุป'
            }
          }
        ]
      }
    }
  };
}

module.exports = { monthsMessage, confirmMessage, helpMessage, codesMessage };
