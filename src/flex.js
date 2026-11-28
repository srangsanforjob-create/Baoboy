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

function formatMonthFull(ym) {
  if (!ym) return 'ไม่ระบุเดือน';
  const [y, m] = String(ym).split('-');
  const mIdx = parseInt(m, 10);
  const mName = thaiMonthsFull[mIdx] || m || '';
  return `${mName} ${y || ''}`.trim();
}

function formatMonthShort(ym) {
  if (!ym) return 'เดือนนี้';
  const [y, m] = String(ym).split('-');
  const mIdx = parseInt(m, 10);
  const mName = thaiMonthsShort[mIdx] || m || '';
  const shortY = y ? String(y).slice(-2) : '';
  return `${mName} ${shortY}`.trim().slice(0, 20) || 'เดือน';
}

// 1. การ์ดยืนยันออเดอร์ + ตัวเลือกเดือน/ปี
function confirmMessage(order, pendingId) {
  const currentYm = order.ym;
  const quickMonths = [
    addMonths(currentYm, -1),
    currentYm,
    addMonths(currentYm, 1),
    addMonths(currentYm, 2)
  ].filter(Boolean);

  const quickMonthButtons = quickMonths.map((ym) => {
    const isSelected = ym === currentYm;
    const label = formatMonthShort(ym) || 'เดือน';
    return {
      type: 'button',
      style: isSelected ? 'primary' : 'secondary',
      color: isSelected ? '#1DB446' : '#E2E8F0',
      height: 'sm',
      action: {
        type: 'postback',
        label,
        data: `a=setym&p=${pendingId}&ym=${ym}`
      }
    };
  });

  const itemRows = [];
  const orderItems = Array.isArray(order.items) ? order.items : [];

  orderItems.forEach((item, idx) => {
    const hasValidPid = item.pid !== null && item.pid !== undefined && Array.isArray(P[item.pid]);
    const rawLabel = String(item.raw || 'ไม่ระบุ').trim() || 'ไม่ระบุ';
    const prodName = hasValidPid ? P[item.pid][0] : `❓ "${rawLabel}" (เลือกสินค้า)`;
    const qtyText = `x${item.q || 1}`;

    itemRows.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'sm',
      contents: [
        {
          type: 'text',
          text: `${prodName}${item.isSupport ? ' [แถม]' : ''}`,
          size: 'sm',
          color: hasValidPid ? '#1E293B' : '#DC2626',
          weight: hasValidPid ? 'regular' : 'bold',
          flex: 4,
          wrap: true
        },
        {
          type: 'text',
          text: qtyText,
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
        .map((cid) => {
          const btnLabel = String(P[cid][0]).trim().slice(0, 20) || 'เลือกสินค้า';
          return {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            margin: 'xs',
            action: {
              type: 'postback',
              label: btnLabel,
              data: `a=pick&p=${pendingId}&i=${idx}&c=${cid}`
            }
          };
        });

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

  const monthFullText = formatMonthFull(currentYm) || 'เดือนปัจจุบัน';
  const dayText = order.day || '-';

  return {
    type: 'flex',
    altText: `ยืนยันออเดอร์วันที่ ${dayText} (${monthFullText})`.slice(0, 400),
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
            text: `วันที่ ${dayText} ${monthFullText}`,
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
                  label: '◀ เดือนก่อน',
                  data: `a=mm&p=${pendingId}&d=-1`
                }
              },
              {
                type: 'button',
                style: 'secondary',
                height: 'sm',
                action: {
                  type: 'postback',
                  label: 'เดือนหน้า ▶',
                  data: `a=mm&p=${pendingId}&d=1`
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
              label: '❌ ยกเลิก',
              data: `a=cancel&p=${pendingId}`
            }
          },
          {
            type: 'button',
            style: 'primary',
            color: '#1DB446',
            action: {
              type: 'postback',
              label: '✅ ยืนยันบันทึก',
              data: `a=ok&p=${pendingId}`
            }
          }
        ]
      }
    }
  };
}

// 2. การ์ดสรุปยอดรายเดือน (เพิ่มยอดรวมเบียร์สด L, R, D แยกในสินค้าปกติ + แยกยอด Install / POSM + ยอดรวม Amenity)
function monthsMessage(monthList) {
  const safeList = Array.isArray(monthList) && monthList.length > 0 ? monthList : [['', []]];

  const bubbles = safeList.map(([ym, orders]) => {
    const statusMap = {
      order: { label: 'รอจัดส่ง', color: '#D97706' },
      delivery: { label: 'รอชำระ', color: '#DC2626' },
      paid: { label: 'ชำระแล้ว', color: '#16A34A' }
    };

    const normalTotals = {};
    const amenityTotals = {};
    const installTotals = {};
    const posmTotals = {};
    const supportTotals = {};
    let draftTotal = 0;
    let amenityTotal = 0;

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
      orders.forEach((o) => {
        const st = statusMap[o.status] || { label: o.status || 'รอจัดส่ง', color: '#64748B' };
        const oItems = Array.isArray(o.items) ? o.items : [];

        const lines = oItems.map((i) => {
          const hasProd = i.pid !== null && i.pid !== undefined && Array.isArray(P[i.pid]);
          const prod = hasProd ? P[i.pid] : null;
          const name = prod && prod[0] ? String(prod[0]) : 'สินค้า';
          const cat = prod && prod[1] ? prod[1] : 'otheralc';
          const qty = Number(i.q) || 1;

          if (hasProd) {
            if (i.isSupport) {
              supportTotals[i.pid] = (supportTotals[i.pid] || 0) + qty;
            } else if (cat === 'amenity') {
              amenityTotals[i.pid] = (amenityTotals[i.pid] || 0) + qty;
              amenityTotal += qty;
            } else if (cat === 'install') {
              installTotals[i.pid] = (installTotals[i.pid] || 0) + qty;
            } else if (cat === 'posm') {
              posmTotals[i.pid] = (posmTotals[i.pid] || 0) + qty;
            } else {
              normalTotals[i.pid] = (normalTotals[i.pid] || 0) + qty;
              if (cat === 'd') {
                draftTotal += qty;
              }
            }
          }
          return `${name} x${qty}${i.isSupport ? ' (แถม)' : ''}`;
        });

        const itemsDesc = lines.join('\n').trim() || 'ไม่มีรายการสินค้า';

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
                  text: `วันที่ ${o.day || '-'}`,
                  weight: 'bold',
                  size: 'sm',
                  color: '#0F172A',
                  flex: 2
                },
                {
                  type: 'text',
                  text: `● ${st.label}`,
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
                  color: o.status === 'order' ? '#D97706' : '#F1F5F9',
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: 'รอจัดส่ง',
                    data: `a=status&o=${o.id}&s=order`
                  }
                },
                {
                  type: 'button',
                  style: o.status === 'delivery' ? 'primary' : 'secondary',
                  color: o.status === 'delivery' ? '#DC2626' : '#F1F5F9',
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: 'รอชำระ',
                    data: `a=status&o=${o.id}&s=delivery`
                  }
                },
                {
                  type: 'button',
                  style: o.status === 'paid' ? 'primary' : 'secondary',
                  color: o.status === 'paid' ? '#16A34A' : '#F1F5F9',
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: 'ชำระแล้ว',
                    data: `a=status&o=${o.id}&s=paid`
                  }
                },
                {
                  type: 'button',
                  style: 'secondary',
                  color: '#E2E8F0',
                  height: 'sm',
                  action: {
                    type: 'postback',
                    label: 'ลบ',
                    data: `a=del&o=${o.id}`
                  }
                }
              ]
            }
          ]
        });
      });
    }

    const buildCategorySummary = (title, color, totalsObj, totalCount = null, totalLabel = 'ยอดรวมหมวด:') => {
      const entries = Object.entries(totalsObj);
      if (entries.length === 0) return [];

      const boxContents = [
        {
          type: 'text',
          text: title,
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
              text: totalLabel,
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
        const itemName = P[pid] && P[pid][0] ? String(P[pid][0]) : 'สินค้า';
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

    const buildNormalCategorySummary = () => {
      const entries = Object.entries(normalTotals);
      if (entries.length === 0 && draftTotal === 0) return [];

      const boxContents = [
        {
          type: 'text',
          text: '📦 สินค้าปกติ:',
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
        const itemName = P[pid] && P[pid][0] ? String(P[pid][0]) : 'สินค้า';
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
        text: '📊 ยอดรวมประจำเดือน',
        weight: 'bold',
        size: 'sm',
        color: '#0F172A',
        margin: 'md'
      },
      ...buildNormalCategorySummary(),
      ...buildCategorySummary('🍺 ยอดเบิก Amenity:', '#2563EB', amenityTotals, amenityTotal, 'ยอดรวม Amenity:'),
      ...buildCategorySummary('🛠️ ยอดติดตั้ง (Install):', '#0F766E', installTotals),
      ...buildCategorySummary('🪧 ยอดสื่อ POSM:', '#7C3AED', posmTotals),
      ...buildCategorySummary('🎁 ยอด Support (ของแถม):', '#D97706', supportTotals)
    ];

    const monthTitle = formatMonthFull(ym) || 'สรุปเดือน';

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

module.exports = { monthsMessage, confirmMessage };
