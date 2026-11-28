require('dotenv').config();
const express = require('express');
const line = require('@line/bot-sdk');
const { createClient } = require('@supabase/supabase-js');
const db = require('./src/db');
const { parse } = require('./src/catalog');
const { resolveMonth, addMonths, mlabel } = require('./src/months');
const {
  monthsMessage,
  cumulativeMessage,
  confirmMessage,
  helpMessage,
  codesMessage,
} = require('./src/flex');

const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

const client = new line.messagingApi.MessagingApiClient({
  channelAccessToken: config.channelAccessToken,
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

const reply = (replyToken, messages) => client.replyMessage({ replyToken, messages });
const text = (t, quick) => ({ type: 'text', text: t, ...(quick ? { quickReply: { items: quick } } : {}) });

const bkk = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const todayYm = () => bkk().slice(0, 7);

// บันทึกเข้าเดือนปัจจุบัน (todayYm) เป็นหลัก เพื่อให้ออเดอร์ย้อนหลังในเดือนเดียวกันแสดงผลครบถ้วน ไม่ถูกปัดไปเดือนหน้า
const ymFor = () => todayYm();

const chatOf = (s) => s.groupId || s.roomId || s.userId;
const ymQuick = (ym) => ({
  type: 'action',
  action: { type: 'message', label: mlabel(ym).slice(0, 20), text: `สรุป ${mlabel(ym)}` },
});

// Supabase Pending Orders Helpers
async function savePendingDb(chat, p) {
  try {
    const id = Math.random().toString(36).slice(2, 10);
    const { error } = await supabase
      .from('pending_orders')
      .insert({ id, chat_id: chat, payload: p });
    if (error) {
      console.error('savePendingDb error details:', error);
      throw error;
    }
    return id;
  } catch (err) {
    console.error('savePendingDb exception:', err);
    throw err;
  }
}

async function getPendingDb(chat, id) {
  if (!id) {
    console.warn('getPendingDb called without id');
    return null;
  }
  try {
    const { data, error } = await supabase
      .from('pending_orders')
      .select('id, chat_id, payload')
      .eq('id', String(id))
      .maybeSingle();

    if (error) {
      console.error('getPendingDb error:', error);
      return null;
    }

    if (!data) {
      console.warn('getPendingDb not found in DB:', { id: String(id), chat });
      return null;
    }

    if (data.chat_id && chat && data.chat_id !== chat) {
      console.warn('getPendingDb chat_id mismatch (still returning payload):', {
        savedChat: data.chat_id,
        currentChat: chat,
        id: String(id),
      });
    }

    return data.payload || null;
  } catch (err) {
    console.error('getPendingDb exception:', err);
    return null;
  }
}

async function updatePendingDb(chat, id, p) {
  try {
    const { error } = await supabase
      .from('pending_orders')
      .update({ payload: p })
      .eq('id', String(id));
    if (error) throw error;
  } catch (err) {
    console.error('updatePendingDb exception:', err);
    throw err;
  }
}

async function deletePendingDb(chat, id) {
  if (!id) return;
  try {
    const { error } = await supabase
      .from('pending_orders')
      .delete()
      .eq('id', String(id));
    if (error) console.error('deletePendingDb error:', error);
  } catch (err) {
    console.error('deletePendingDb exception:', err);
  }
}

async function getAllOrdersSafe(chat) {
  if (typeof db.listAllOrders === 'function') {
    return db.listAllOrders(chat);
  }
  const yms = typeof db.monthsWithData === 'function' ? await db.monthsWithData(chat) : [];
  const merged = [];
  for (const ym of yms) {
    const list = await db.listOrders(chat, ym);
    if (Array.isArray(list)) merged.push(...list);
  }
  return merged;
}

async function monthMsg(chat, ym) {
  const orders = await db.listOrders(chat, ym);
  return monthsMessage([[ym, orders]]);
}

async function cumulativeMsg(chat) {
  const allOrders = await getAllOrdersSafe(chat);
  return cumulativeMessage(allOrders);
}

async function onSummary(ev, chat, rest) {
  try {
    const yms = typeof db.monthsWithData === 'function' ? await db.monthsWithData(chat) : [];

    if (!rest) {
      if (!yms || !yms.length) return reply(ev.replyToken, [text('ยังไม่มีออเดอร์')]);
      const list = [];
      for (const ym of yms.slice(-12)) list.push([ym, await db.listOrders(chat, ym)]);
      return reply(ev.replyToken, [monthsMessage(list)]);
    }

    if (/^(?:สะสม|รวมสะสม|ยอดสะสม|cum|cumulative)$/i.test(rest)) {
      return reply(ev.replyToken, [await cumulativeMsg(chat)]);
    }

    const r = resolveMonth(rest, todayYm(), yms);
    if (r.kind === 'ok') {
      const orders = await db.listOrders(chat, r.ym);
      return reply(ev.replyToken, [monthsMessage([[r.ym, orders]])]);
    }
    if (r.kind === 'ask') return reply(ev.replyToken, [text('หมายถึงสรุปของเดือนไหนครับ?', r.options.map(ymQuick))]);

    const recent = (yms.length ? yms : [todayYm()]).slice(-4).map(ymQuick);
    return reply(ev.replyToken, [text('ไม่แน่ใจว่าเดือนไหน ลองพิมพ์เช่น สรุป Nov / สรุป พ.ย. / สรุป เดือนหน้า', recent)]);
  } catch (err) {
    console.error('onSummary error:', err);
    return reply(ev.replyToken, [text('เกิดข้อผิดพลาดในการดึงข้อมูลสรุป')]);
  }
}

async function onText(ev) {
  try {
    const rawText = ev.message.text.trim();
    const chat = chatOf(ev.source);

    // ตรวจสอบคำสั่งคู่มือ / รหัสสินค้า / สรุปสะสม
    if (/^(?:คู่มือ|help|วิธีใช้|คำสั่ง)$/i.test(rawText)) {
      return reply(ev.replyToken, [helpMessage()]);
    }
    if (/^(?:รหัสสินค้า|รหัส|codes?)$/i.test(rawText)) {
      return reply(ev.replyToken, [codesMessage()]);
    }
    if (/^(?:สรุปสะสม|ยอดสะสม|สะสม|cum|cumulative)$/i.test(rawText)) {
      return reply(ev.replyToken, [await cumulativeMsg(chat)]);
    }

    // ตรวจสอบคำสั่งสรุป
    const m = rawText.match(/^(?:สรุป\s*|(?:summary|sum)\b\s*)(.*)$/i);
    if (m) return onSummary(ev, chat, m[1].trim());

    // แยกข้อความตามบรรทัด รองรับการพิมพ์หลายวันพร้อมกัน
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const parsedOrders = [];

    for (const line of lines) {
      const p = parse(line);
      if (p && Array.isArray(p.items) && p.items.length > 0) {
        p.ym = p.ym || ymFor();
        parsedOrders.push(p);
      }
    }

    if (parsedOrders.length === 0) return;

    const autoSavedDays = [];
    let ambiguousOrder = null;
    let ambiguousId = null;

    // ตรวจสอบแต่ละออเดอร์ว่ามีความกำกวม (ต้องเลือกสินค้าเพิ่ม) หรือไม่
    for (const p of parsedOrders) {
      const hasAmbiguousItem = p.items.some((i) => i.pid === null);

      if (!hasAmbiguousItem) {
        const items = [];
        p.items.forEach((i) => {
          const e = items.find((x) => x.pid === i.pid && x.isSupport === !!i.isSupport);
          if (e) e.q += i.q;
          else items.push({ pid: i.pid, q: i.q, isSupport: !!i.isSupport });
        });
        const orderStatus = p.status || 'order';
        await db.upsertOrder(chat, { ym: p.ym, day: p.day, status: orderStatus, items });
        autoSavedDays.push(p.day);
      } else {
        const id = await savePendingDb(chat, p);
        if (!ambiguousOrder) {
          ambiguousOrder = p;
          ambiguousId = id;
        }
      }
    }

    if (ambiguousOrder) {
      let msg = `บันทึกวันที่ที่ชัดเจนแล้ว (${autoSavedDays.join(', ') || 'ไม่มี'})`;
      if (autoSavedDays.length === 0) {
        msg = 'พบข้อมูลที่ต้องตรวจสอบเพิ่มเติมครับ';
      }
      return reply(ev.replyToken, [
        text(msg),
        confirmMessage(ambiguousOrder, ambiguousId),
      ]);
    }

    const latestYm = parsedOrders[parsedOrders.length - 1].ym;
    return reply(ev.replyToken, [
      text(`✅ บันทึกออเดอร์สำเร็จทั้งหมด ${parsedOrders.length} รายการ (วันที่: ${autoSavedDays.join(', ')})`),
      await monthMsg(chat, latestYm),
    ]);
  } catch (err) {
    console.error('onText error:', err);
    try {
      return reply(ev.replyToken, [text('เกิดข้อผิดพลาดในการบันทึกออเดอร์ กรุณาลองใหม่อีกครั้ง')]);
    } catch (e) {
      console.error('Failed to reply error message:', e);
    }
  }
}

async function onPostback(ev) {
  try {
    const chat = chatOf(ev.source);
    const d = new URLSearchParams(ev.postback.data);
    const a = d.get('a');

    if (a === 'help') {
      return reply(ev.replyToken, [helpMessage()]);
    }

    if (a === 'codes') {
      return reply(ev.replyToken, [codesMessage()]);
    }

    if (a === 'cum') {
      return reply(ev.replyToken, [await cumulativeMsg(chat)]);
    }

    if (a === 'status') {
      const o = await db.updateOrderStatus(chat, +d.get('o'), d.get('s'));
      if (!o) return reply(ev.replyToken, [text('ไม่พบรายการนี้แล้ว')]);
      return reply(ev.replyToken, [await monthMsg(chat, o.ym)]);
    }

    if (a === 'next' || a === 'del') {
      let o;
      if (a === 'next') {
        const currentOrder = await db.getOrder(chat, +d.get('o'));
        if (!currentOrder) return reply(ev.replyToken, [text('ไม่พบรายการนี้แล้ว')]);
        const nextStatus = currentOrder.status === 'ยังไม่ได้ Order' ? 'ออเดอร์แล้ว' : 'ยังไม่ได้ Order';
        o = await db.updateOrderStatus(chat, +d.get('o'), nextStatus);
      } else {
        o = await db.deleteOrder(chat, +d.get('o'));
      }
      if (!o) return reply(ev.replyToken, [text('ไม่พบรายการนี้แล้ว')]);
      return reply(ev.replyToken, [await monthMsg(chat, o.ym)]);
    }

    const id = d.get('p');
    if (!id) {
      return reply(ev.replyToken, [text('คำสั่งไม่ถูกต้องหรือหมดอายุแล้ว')]);
    }

    const p = await getPendingDb(chat, id);
    if (!p) {
      return reply(ev.replyToken, [text('รายการนี้หมดอายุแล้ว กรุณาพิมพ์ใหม่')]);
    }

    if (a === 'cancel') {
      await deletePendingDb(chat, id);
      return reply(ev.replyToken, [text('ยกเลิกแล้ว')]);
    }

    if (a === 'ok') {
      const hasUnresolved = p.items.some((i) => i.pid === null);
      if (hasUnresolved) {
        return reply(ev.replyToken, [
          text('กรุณาเลือกสินค้าให้ครบทุกรายการก่อนกดยืนยันครับ'),
          confirmMessage(p, id),
        ]);
      }

      const items = [];
      p.items.forEach((i) => {
        const e = items.find((x) => x.pid === i.pid && x.isSupport === !!i.isSupport);
        if (e) e.q += i.q;
        else items.push({ pid: i.pid, q: i.q, isSupport: !!i.isSupport });
      });

      const orderStatus = p.status || 'order';
      await db.upsertOrder(chat, { ym: p.ym, day: p.day, status: orderStatus, items });
      await deletePendingDb(chat, id);
      return reply(ev.replyToken, [
        text(`✅ บันทึกออเดอร์วันที่ ${p.day} เรียบร้อยแล้ว`),
        await monthMsg(chat, p.ym),
      ]);
    }

    if (a === 'pick') {
      const idx = +d.get('i');
      const cid = +d.get('c');
      if (p.items[idx]) {
        p.items[idx].pid = cid;
        p.items[idx].c = [];
      }
    } else if (a === 'mm') {
      p.ym = addMonths(p.ym, +d.get('d'));
    } else if (a === 'setym' && d.get('ym')) {
      p.ym = d.get('ym');
    }

    await updatePendingDb(chat, id, p);
    return reply(ev.replyToken, [confirmMessage(p, id)]);
  } catch (err) {
    console.error('onPostback error:', err);
    try {
      return reply(ev.replyToken, [text('เกิดข้อผิดพลาดในการทำรายการ')]);
    } catch (e) {
      console.error('Failed to reply postback error:', e);
    }
  }
}

const app = express();
app.get('/', (_, res) => res.send('Baoboy SUM bot is running'));

app.post(
  '/webhook',
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
  async (req, res) => {
    console.log('Webhook received:', JSON.stringify(req.body));
    const signature = req.headers['x-line-signature'];
    if (!line.validateSignature(req.rawBody, config.channelSecret, signature)) {
      console.error('Invalid signature!');
      return res.status(401).send('Invalid signature');
    }

    try {
      await Promise.all(
        req.body.events.map((ev) => {
          if (ev.type === 'message' && ev.message.type === 'text') return onText(ev);
          if (ev.type === 'postback') return onPostback(ev);
        })
      );
    } catch (e) {
      console.error('Webhook execution error:', e);
    }
    res.sendStatus(200);
  }
);

db.init()
  .then(() => app.listen(process.env.PORT || 3000, () => console.log('listening')))
  .catch((e) => {
    console.error('Database init error:', e);
    process.exit(1);
  });
