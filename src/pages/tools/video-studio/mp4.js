// Chrome's MediaRecorder writes MP4 in many small pieces with no index, so players cannot jump around.
// This rewrites it as a normal MP4 (index at the start) without touching the picture or sound data.

const fourcc = (v, o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
const join = (list) => {
  const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of list) { out.set(a, at); at += a.length; }
  return out;
};
const box = (type, ...parts) => {
  const body = join(parts);
  const out = new Uint8Array(8 + body.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, out.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  return out;
};
const u32s = (...nums) => {
  const out = new Uint8Array(nums.length * 4);
  const v = new DataView(out.buffer);
  nums.forEach((n, i) => v.setUint32(i * 4, n >>> 0));
  return out;
};
const children = (bytes, start, end) => {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const list = [];
  for (let at = start; at + 8 <= end; ) {
    let size = v.getUint32(at), head = 8;
    if (size === 1) { size = Number(v.getBigUint64(at + 8)); head = 16; }
    if (size === 0) size = end - at;
    if (size < head) throw new Error("bad box");
    list.push({ type: fourcc(v, at + 4), start: at, end: at + size, body: at + head });
    at += size;
  }
  return list;
};

async function topLevel(blob) {
  const list = [];
  for (let at = 0; at < blob.size; ) {
    const v = new DataView(await blob.slice(at, at + 16).arrayBuffer());
    let size = v.getUint32(0), head = 8;
    if (size === 1) { size = Number(v.getBigUint64(8)); head = 16; }
    if (size === 0) size = blob.size - at;
    if (size < head) throw new Error("bad box");
    list.push({ type: fourcc(v, 4), start: at, size, head });
    at += size;
  }
  return list;
}

export async function makeSeekableMp4(blob) {
  try {
    const top = await topLevel(blob);
    const ftyp = top.find((b) => b.type === "ftyp");
    const moovBox = top.find((b) => b.type === "moov");
    if (!ftyp || !moovBox || !top.some((b) => b.type === "moof")) return blob; // already a normal MP4
    const moov = new Uint8Array(await blob.slice(moovBox.start, moovBox.start + moovBox.size).arrayBuffer());
    const mv = new DataView(moov.buffer);
    const parts = children(moov, 8, moov.length);
    const mvhd = parts.find((b) => b.type === "mvhd");
    const mvhdVersion = moov[mvhd.body];
    const movieScale = mv.getUint32(mvhd.body + (mvhdVersion ? 20 : 12));

    const trexByTrack = {};
    const mvex = parts.find((b) => b.type === "mvex");
    if (mvex) for (const t of children(moov, mvex.body, mvex.end).filter((b) => b.type === "trex")) {
      trexByTrack[mv.getUint32(t.body + 4)] = { dur: mv.getUint32(t.body + 12), size: mv.getUint32(t.body + 16), flags: mv.getUint32(t.body + 20) };
    }

    const tracks = {};
    for (const trak of parts.filter((b) => b.type === "trak")) {
      const kids = children(moov, trak.body, trak.end);
      const tkhd = kids.find((b) => b.type === "tkhd");
      const mdia = kids.find((b) => b.type === "mdia");
      const tv = moov[tkhd.body];
      const id = mv.getUint32(tkhd.body + (tv ? 20 : 12));
      const mk = children(moov, mdia.body, mdia.end);
      const mdhd = mk.find((b) => b.type === "mdhd");
      const hdlr = mk.find((b) => b.type === "hdlr");
      const minf = mk.find((b) => b.type === "minf");
      const mi = children(moov, minf.body, minf.end);
      const stbl = mi.find((b) => b.type === "stbl");
      const stsd = children(moov, stbl.body, stbl.end).find((b) => b.type === "stsd");
      const mdv = moov[mdhd.body];
      tracks[id] = {
        id, tkhd, tv, mdhd, mdv, hdlr, mi, stsd,
        scale: mv.getUint32(mdhd.body + (mdv ? 20 : 12)),
        kind: String.fromCharCode(...moov.slice(hdlr.body + 8, hdlr.body + 12)),
        samples: [], chunks: [], time: 0,
      };
    }

    // read every piece (moof) and note where each sample lives in the old file
    const slices = [];
    let payload = 0;
    for (const f of top.filter((b) => b.type === "moof")) {
      const bytes = new Uint8Array(await blob.slice(f.start, f.start + f.size).arrayBuffer());
      const v = new DataView(bytes.buffer);
      for (const traf of children(bytes, 8, bytes.length).filter((b) => b.type === "traf")) {
        const k = children(bytes, traf.body, traf.end);
        const tfhd = k.find((b) => b.type === "tfhd");
        const tfFlags = v.getUint32(tfhd.body) & 0xffffff;
        const id = v.getUint32(tfhd.body + 4);
        const track = tracks[id];
        if (!track) continue;
        let p = tfhd.body + 8, base = f.start;
        if (tfFlags & 1) { base = Number(v.getBigUint64(p)); p += 8; }
        if (tfFlags & 2) p += 4;
        const trex = trexByTrack[id] || {};
        const def = {
          dur: tfFlags & 8 ? v.getUint32(p + 0) : trex.dur || 0,
        };
        if (tfFlags & 8) p += 4;
        def.size = tfFlags & 0x10 ? v.getUint32(p) : trex.size || 0;
        if (tfFlags & 0x10) p += 4;
        def.flags = tfFlags & 0x20 ? v.getUint32(p) : trex.flags || 0;
        // honour the start time of this piece: a gap before it is added to the previous sample's length
        const tfdt = k.find((b) => b.type === "tfdt");
        if (tfdt && track.samples.length) {
          const start = bytes[tfdt.body] ? Number(v.getBigUint64(tfdt.body + 4)) : v.getUint32(tfdt.body + 4);
          const gap = start - track.time;
          if (gap > 0) track.samples[track.samples.length - 1].dur += gap;
          track.time += Math.max(gap, 0);
        }
        let cursor = null, chunkStart = null, chunkBytes = 0, chunkCount = 0;
        for (const trun of k.filter((b) => b.type === "trun")) {
          const ver = bytes[trun.body];
          const fl = v.getUint32(trun.body) & 0xffffff;
          const count = v.getUint32(trun.body + 4);
          let q = trun.body + 8;
          if (fl & 1) { cursor = base + v.getInt32(q); q += 4; }
          else if (cursor === null) throw new Error("no data offset");
          let first = null;
          if (fl & 4) { first = v.getUint32(q); q += 4; }
          if (chunkStart === null) chunkStart = cursor;
          for (let i = 0; i < count; i++) {
            const s = { dur: def.dur, size: def.size, flags: i === 0 && first !== null ? first : def.flags, cto: 0 };
            if (fl & 0x100) { s.dur = v.getUint32(q); q += 4; }
            if (fl & 0x200) { s.size = v.getUint32(q); q += 4; }
            if (fl & 0x400) { s.flags = v.getUint32(q); q += 4; }
            if (fl & 0x800) { s.cto = ver ? v.getInt32(q) : v.getUint32(q); q += 4; }
            track.samples.push(s);
            track.time += s.dur;
            cursor += s.size; chunkBytes += s.size; chunkCount += 1;
          }
        }
        if (chunkCount) {
          slices.push(blob.slice(chunkStart, chunkStart + chunkBytes));
          track.chunks.push({ count: chunkCount, offset: payload });
          payload += chunkBytes;
        }
      }
    }
    if (!payload) return blob;
    if (payload > 4_000_000_000) return blob;

    const runs = (list) => {
      const out = [];
      for (const x of list) {
        const last = out[out.length - 1];
        if (last && last[1] === x) last[0] += 1; else out.push([1, x]);
      }
      return out;
    };
    const full = (type, version, ...parts) => box(type, u32s(version << 24), ...parts);
    const buildMoov = (mdatStart) => {
      let longest = 0;
      const traks = Object.values(tracks).map((t) => {
        const total = t.samples.reduce((n, s) => n + s.dur, 0);
        longest = Math.max(longest, Math.round((total / t.scale) * movieScale));
        const stts = full("stts", 0, u32s(runs(t.samples.map((s) => s.dur)).length), ...runs(t.samples.map((s) => s.dur)).map(([c, d]) => u32s(c, d)));
        const hasCto = t.samples.some((s) => s.cto !== 0);
        const negative = t.samples.some((s) => s.cto < 0);
        const ctRuns = runs(t.samples.map((s) => s.cto));
        const ctts = hasCto ? [full("ctts", negative ? 1 : 0, u32s(ctRuns.length), ...ctRuns.map(([c, d]) => u32s(c, d)))] : [];
        const sync = t.kind === "vide"
          ? t.samples.map((s, i) => (s.flags & 0x10000 ? 0 : i + 1)).filter(Boolean) : [];
        const stss = t.kind === "vide" && sync.length < t.samples.length ? [full("stss", 0, u32s(sync.length, ...sync))] : [];
        const stsz = full("stsz", 0, u32s(0, t.samples.length, ...t.samples.map((s) => s.size)));
        const stscRuns = [];
        t.chunks.forEach((c, i) => { if (!stscRuns.length || stscRuns[stscRuns.length - 1][1] !== c.count) stscRuns.push([i + 1, c.count]); });
        const stsc = full("stsc", 0, u32s(stscRuns.length), ...stscRuns.map(([a, b]) => u32s(a, b, 1)));
        const stco = full("stco", 0, u32s(t.chunks.length, ...t.chunks.map((c) => mdatStart + c.offset)));
        const stbl = box("stbl", moov.slice(t.stsd.start, t.stsd.end), stts, ...ctts, ...stss, stsc, stsz, stco);
        const keep = t.mi.filter((b) => b.type === "vmhd" || b.type === "smhd" || b.type === "dinf").map((b) => moov.slice(b.start, b.end));
        const mdhd = moov.slice(t.mdhd.start, t.mdhd.end);
        const mdhdView = new DataView(mdhd.buffer);
        if (t.mdv) mdhdView.setBigUint64(8 + 24, BigInt(total)); else mdhdView.setUint32(8 + 16, total);
        const tkhd = moov.slice(t.tkhd.start, t.tkhd.end);
        const tkView = new DataView(tkhd.buffer);
        const inMovie = Math.round((total / t.scale) * movieScale);
        if (t.tv) tkView.setBigUint64(8 + 28, BigInt(inMovie)); else tkView.setUint32(8 + 20, inMovie);
        return box("trak", tkhd, box("mdia", mdhd, moov.slice(t.hdlr.start, t.hdlr.end), box("minf", ...keep, stbl)));
      });
      const head = moov.slice(mvhd.start, mvhd.end);
      const hv = new DataView(head.buffer);
      if (mvhdVersion) hv.setBigUint64(8 + 24, BigInt(longest)); else hv.setUint32(8 + 16, longest);
      return box("moov", head, ...traks);
    };

    const ftypBytes = new Uint8Array(await blob.slice(ftyp.start, ftyp.start + ftyp.size).arrayBuffer());
    const moovSize = buildMoov(0).length;
    const mdatStart = ftypBytes.length + moovSize + 8;
    const mdatHead = u32s(payload + 8);
    const header = join([mdatHead, new Uint8Array([0x6d, 0x64, 0x61,
 0x74])]);
    return new Blob([ftypBytes, buildMoov(mdatStart), header, ...slices], { type: "video/mp4" });
  } catch (err) {
    console.warn("Could not make the MP4 seekable", err);
    return blob;
  }
}