// Reads an "SMS Backup & Restore" XML file piece by piece, so a very large backup
// (pictures are stored inside it) never has to fit in memory.
"use strict";

const TAG = /<sms\s((?:\s*[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>/y;
const ATTRIBUTE = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const LONGEST_TEXT = 1 << 20; // no real text message is longer than this
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

// The app writes an emoji as two numbers (&#55357;&#56832;), so each half is kept as it is.
function decodeEntities(text) {
  if (!text.includes("&")) return text;
  return text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (whole, dec, hex, name) => {
    if (name) return NAMED[name] ?? whole;
    const n = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    if (n <= 0xffff) return String.fromCharCode(n);
    return n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  });
}

class BackupReader {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.buffer = "";
    this.start = "";       // first characters, to recognise the wrong kind of file
    this.texts = 0;        // <sms> records read
    this.unread = 0;       // <mms> records: pictures, group chats and RCS chats
    this.damaged = 0;
    this.closed = false;   // saw the end of the backup
  }

  push(chunk) {
    if (this.start.length < 2000) this.start += chunk.slice(0, 2000);
    this.buffer += chunk;
    this.scan(false);
  }

  end() {
    this.scan(true);
  }

  scan(last) {
    const text = this.buffer;
    let at = 0;
    for (;;) {
      const next = this.findNext(text, at);
      if (next < 0) {
        // Keep a few characters in case a tag is split between two pieces.
        at = last ? text.length : Math.max(at, text.length - 8);
        break;
      }
      if (text.startsWith("<mms", next)) { this.unread++; at = next + 5; continue; }
      if (text.startsWith("</smses", next)) { this.closed = true; at = next + 7; continue; }
      TAG.lastIndex = next;
      const match = TAG.exec(text);
      if (match) {
        this.record(match[1]);
        at = TAG.lastIndex;
        continue;
      }
      const cutOff = !last && text.length - next < LONGEST_TEXT && text.indexOf("<sms ", next + 5) < 0;
      if (cutOff) { at = next; break; }
      this.damaged++;
      at = next + 5;
    }
    this.buffer = text.slice(at);
  }

  findNext(text, from) {
    const tag = /<(?:sms|mms)\s|<\/smses/g;
    tag.lastIndex = from;
    const match = tag.exec(text);
    return match ? match.index : -1;
  }

  record(attributes) {
    const raw = {};
    for (const m of attributes.matchAll(ATTRIBUTE)) raw[m[1]] = m[2] ?? m[3];
    if (raw.address === undefined || raw.body === undefined) { this.damaged++; return; }
    this.texts++;
    const contact = decodeEntities(raw.contact_name ?? "");
    this.onMessage({
      address: decodeEntities(raw.address).trim(),
      body: decodeEntities(raw.body),
      date: Number(raw.date) || 0,
      received: raw.type === "1",
      sent: raw.type === "2",
      sim: raw.sub_id && raw.sub_id !== "null" && raw.sub_id !== "-1" ? raw.sub_id : "",
      saved: contact !== "" && contact !== "(Unknown)" && contact !== "null",
    });
  }

  // Why the file could not be used, or "" if it is a text backup.
  problem() {
    if (this.texts) return "";
    const s = this.start;
    if (s.startsWith("PK")) return "This is a zip file. Open it, take out the file whose name starts with “sms”, and choose that one.";
    if (/<calls[\s>]/.test(s)) return "This is a backup of your calls. Choose the file whose name starts with “sms”.";
    if (/<smses[\s>]/.test(s)) {
      return this.unread
        ? "This backup only has picture, group or chat messages, which this page can’t read."
        : "This backup has no text messages in it. In the app, make sure Messages is switched on, then back up again.";
    }
    return "This isn’t a backup this page can read. It needs the .xml file made by SMS Backup & Restore.";
  }
}
