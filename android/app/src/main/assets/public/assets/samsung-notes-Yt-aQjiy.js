import { n as annotationInput } from "./pdf-annotations-2VarKZUE.js";
import "./pdf-reader-iN4Gv_Oj.js";
import { t as __vitePreload } from "./index-B3mWQTZy.js";
// lib/samsung-page.ts
function decodeSamsungPage(v) {
	const u = (i) => v.getUint32(i, true), double = (i) => v.getFloat64(i, true);
	if (v.byteLength < 200) return;
	const w = u(22), h = u(26);
	let marker = 0;
	for (let k = 106; k + 8 <= Math.min(v.byteLength, 1024); k++) if (u(k) === w && u(k + 4) === h && u(k - 18) === 1 && u(k - 12) < 1e5) {
		marker = k;
		break;
	}
	if (!marker || !w || !h) return;
	const page = u(marker - 12) + 1, marks = [];
	const ids = [];
	const seen = /* @__PURE__ */ new Set();
	function readMark(j, k, uid, brush) {
		if (j < 0 || k < j + 76 || k + 20 > v.byteLength || seen.has(k)) return;
		if (!brush && (u(k) !== 1 || u(k + 12) !== 2 || u(k + 16) !== 1)) return;
		const opacity = v.getUint8(k + 7);
		if (!opacity || !brush && opacity === 255) return;
		const color = "#" + (u(k + 4) & 0xffffff).toString(16).padStart(6, "0");
		const l = double(j + 44), t = double(j + 52), r = double(j + 60), b = double(j + 68);
		const thickness = v.getFloat32(k + 8, true);
		if (!(r > l && b >= t && thickness > 0 && thickness < h * .1 && b - t < thickness * 2)) return;
		const x = Math.max(0, (l - thickness / 2) / w), y = Math.max(0, (t - thickness / 2) / h);
		const width = Math.min(1, (r + thickness / 2) / w) - x, height = Math.min(1, (b + thickness / 2) / h) - y;
		if (width <= 0 || height <= 0) return;
		seen.add(k);
		const key = uid || [
			l,
			t,
			r,
			b,
			thickness,
			color
		].join("/");
		marks.push({
			uid: key,
			color,
			x,
			y,
			width,
			height
		});
	}
	const idAt = (j) => {
		const value = String.fromCharCode(...new Uint8Array(v.buffer, v.byteOffset + j, 36));
		return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value) ? value : "";
	};
	for (let j = 28; j + 76 <= v.byteLength; j++) {
		if (v.getUint8(j + 8) !== 45 || v.getUint8(j + 13) !== 45 || v.getUint8(j + 18) !== 45 || v.getUint8(j + 23) !== 45) continue;
		const uid = idAt(j);
		if (uid) {
			ids.push({
				j,
				uid
			});
			j += 35;
		}
	}
	const owners = /* @__PURE__ */ new Map();
	for (const entry of ids) {
		const end = entry.j - 24 + u(entry.j - 28);
		if (end <= v.byteLength && end > entry.j + 100) owners.set(end, entry);
	}
	for (let i = 107; i + 28 <= v.byteLength; i++) {
		if (v.getUint8(i) !== 2 || v.getUint8(i + 7) !== 0) continue;
		const type = u(i + 3);
		if (type !== 298500 && type !== 2395652) continue;
		const brushEnd = i + u(i - 4), k = brushEnd - 10;
		if (k < i + 28 || k + 20 > v.byteLength || u(k) !== 1) continue;
		const owner = owners.get(brushEnd + (type === 2395652 ? 46 : 42));
		if (owner && owner.j + 107 <= i) readMark(owner.j, k, owner.uid, true);
		else if (type === 298500) readMark(i - 107, k, idAt(i - 107), true);
	}
	for (const [index, { j, uid }] of ids.entries()) {
		const end = Math.min(ids[index + 1]?.j ?? v.byteLength, j + 131072);
		for (let k = j + 76; k + 20 <= end; k++) {
			if (u(k) !== 1 || u(k + 12) !== 2 || u(k + 16) !== 1) continue;
			readMark(j, k, uid, false);
			break;
		}
	}
	return {
		page,
		marks
	};
}
// lib/samsung-notes.ts
var unsupported = "Formato do Samsung Notes não reconhecido. Exporte a nota com um único PDF original.";
function check(ok) {
	if (!ok) throw Error(unsupported);
}
async function unpack(file) {
	if (file.size > 41943040) throw Error("O limite para arquivos .sdocx é 40 MB.");
	const data = await file.arrayBuffer(), v = new DataView(data);
	const u = (i) => v.getUint32(i, true), short = (i) => v.getUint16(i, true);
	let end = data.byteLength - 22;
	while (end >= Math.max(0, data.byteLength - 65557) && u(end) !== 0x6054b50) end--;
	check(end >= 0 && u(end) === 0x6054b50 && short(end + 10) <= 5e3);
	let pos = u(end + 16), budget = 50331648, pdf;
	const pages = [];
	let manifest;
	for (let i = 0; i < short(end + 10); i++) {
		check(u(pos) === 33639248);
		const name = new TextDecoder().decode(new Uint8Array(data, pos + 46, short(pos + 28)));
		const off = u(pos + 42), size = u(pos + 24), compressed = u(pos + 20), method = short(pos + 10);
		pos += 46 + short(pos + 28) + short(pos + 30) + short(pos + 32);
		const isPdf = /\.pdf$/i.test(name);
		const prepared = name === "estudapro.json" && /\.zip$/i.test(file.name);
		if (!isPdf && !prepared && !name.endsWith(".page")) continue;
		if (prepared) check(size <= 4e6 && !manifest);
		check(u(off) === 67324752 && (method === 0 || method === 8) && !(short(off + 6) & 1));
		const start = off + 30 + short(off + 26) + short(off + 28);
		if (isPdf && size > 20971520) throw Error("O PDF incorporado excede 20 MB.");
		budget -= size;
		check(budget >= 0 && start + compressed <= end);
		const raw = new Uint8Array(size);
		if (method === 0) {
			check(compressed === size);
			raw.set(new Uint8Array(data, start, size));
		} else {
			const stream = file.slice(start, start + compressed).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
			let at = 0;
			while (true) {
				const part = await stream.read();
				if (part.done) break;
				if (at + part.value.length > size) {
					await stream.cancel();
					throw Error(unsupported);
				}
				raw.set(part.value, at);
				at += part.value.length;
			}
			check(at === size);
		}
		if (prepared) manifest = new TextDecoder().decode(raw);
		else if (isPdf) {
			check(!pdf);
			pdf = raw.buffer;
		} else pages.push(new DataView(raw.buffer));
	}
	check(pdf && (pages.length || manifest));
	return {
		pdf,
		pages,
		manifest
	};
}
async function uuid(data) {
	const digest = await crypto.subtle.digest("SHA-256", typeof data === "string" ? new TextEncoder().encode(data) : data);
	const h = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
	return h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-8" + h.slice(17, 20) + "-" + h.slice(20, 32);
}
async function importSamsung(file, user, progress) {
	const { pdf, pages, manifest } = await unpack(file);
	const id = await uuid(user + ":sdocx:" + await uuid(pdf));
	const original = new File([pdf], file.name.replace(/\.(sdocx|zip)$/i, ".pdf"), { type: "application/pdf" });
	if (manifest) {
		const data = JSON.parse(manifest);
		if (Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", pdf)), (v) => v.toString(16).padStart(2, "0")).join("") !== data.sha256) throw Error("O resumo de grifos não corresponde ao PDF.");
		const items = annotationInput.array().min(1).max(2e3).parse(data.items);
		for (const item of items) {
			check(item.kind === "highlight");
			item.id = await uuid(id + ":" + item.page + ":" + item.id);
		}
		check(new Set(items.map((i) => i.id)).size === items.length);
		return {
			id,
			original,
			items,
			skipped: 0
		};
	}
	const engine = await __vitePreload(() => import("./pdf-DUSP6y3l.js"), []);
	engine.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs?compat=1&v=" + engine.version;
	const task = engine.getDocument({
		data: new Uint8Array(pdf),
		standardFontDataUrl: "/pdfjs/standard_fonts/",
		cMapUrl: "/pdfjs/cmaps/",
		cMapPacked: true,
		enableXfa: false
	});
	const items = [];
	let skipped = 0;
	try {
		const doc = await task.promise;
		const records = pages.map(decodeSamsungPage).filter((r) => !!r).sort((a, b) => a.page - b.page);
		check(records.length === doc.numPages && records.every((r, i) => r.page === i + 1));
		for (const { page, marks } of records) {
			if (!marks.length) continue;
			progress("Analisando página " + page + " de " + doc.numPages + "…");
			const p = await doc.getPage(page);
			const indexed = await pdfWords(p, p.getViewport({ scale: 1 }));
			for (const { uid, color, ...rect } of marks.sort((a, b) => a.y - b.y || a.x - b.x)) {
				const quote = indexed.filter((w) => w.x >= rect.x && w.x <= rect.x + rect.width && w.y >= rect.y && w.y <= rect.y + rect.height).map((w, i, list) => (i && !(w.join && list[i - 1].index === w.index - 1) ? " " : "") + w.text).join("").replace(/ +([,.;:!?])/g, "$1");
				if (!quote || quote.length > 4e3) {
					skipped++;
					continue;
				}
				items.push(annotationInput.parse({
					id: await uuid(id + ":" + page + ":" + uid),
					kind: "highlight",
					page,
					color,
					rects: [rect],
					quote
				}));
				if (items.length > 2e3) throw Error("O limite é de 2.000 grifos por PDF.");
			}
			p.cleanup();
		}
		if (!items.length) {
			const reason = skipped ? skipped + " traços encontrados, mas sem texto correspondente." : "Nenhum traço de marca-texto compatível nos registros desta nota.";
			throw Error(reason + " Nenhum PDF foi alterado. Diagnóstico SN4: " + doc.numPages + " páginas, " + pages.length + " registros, " + file.size + " bytes.");
		}
		return {
			id,
			original,
			items,
			skipped
		};
	} finally {
		await task.destroy();
	}
}
async function pdfWords(p, view) {
	const content = await p.getTextContent();
	let previous;
	return content.items.flatMap((item) => {
		if (!("str" in item)) return [];
		if (!item.str.trim()) {
			if (item.hasEOL || item.str.length) previous = void 0;
			return [];
		}
		const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5]);
		const join = !!previous && !/^\s/.test(item.str) && Math.abs(y - previous.baseline) < item.height * .25 && Math.abs(x - previous.end) < Math.min(item.height, previous.height) * .12;
		previous = item.hasEOL || /\s$/.test(item.str) ? void 0 : {
			end: x + item.width,
			baseline: y,
			height: item.height
		};
		return Array.from(item.str.matchAll(/\S+/g), (m) => ({
			join: join && m.index === 0,
			text: m[0],
			x: (x + item.width * (m.index + m[0].length / 2) / item.str.length) / view.width,
			y: (y - item.height * .35) / view.height
		}));
	}).map((word, index) => ({
		...word,
		index
	}));
}
async function importNative(file, user, progress) {
	const bytes = await file.arrayBuffer();
	const id = await uuid(user + ":native:" + await uuid(bytes));
	const engine = await __vitePreload(() => import("./pdf-DUSP6y3l.js"), []);
	engine.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs?compat=1&v=" + engine.version;
	const task = engine.getDocument({
		data: new Uint8Array(bytes),
		standardFontDataUrl: "/pdfjs/standard_fonts/",
		cMapUrl: "/pdfjs/cmaps/",
		cMapPacked: true,
		enableXfa: false
	});
	const items = [], native = {};
	let skipped = 0;
	try {
		const doc = await task.promise;
		for (let page = 1; page <= doc.numPages; page++) {
			progress("Procurando grifos · " + page + " de " + doc.numPages);
			const p = await doc.getPage(page);
			try {
				const annotations = (await p.getAnnotations({ intent: "display" })).filter((a) => a.subtype === "Highlight" && !(a.annotationFlags & 34));
				if (!annotations.length) continue;
				const view = p.getViewport({ scale: 1 }), words = await pdfWords(p, view);
				for (const mark of annotations) {
					const pts = mark.quadPoints;
					if (!pts?.length || pts.length % 8 || pts.length > 1600 || !mark.id) {
						skipped++;
						continue;
					}
					const rects = [];
					for (let i = 0; i < pts.length; i += 8) {
						const [a, b] = view.convertToViewportPoint(pts[i], pts[i + 1]);
						const [c, d] = view.convertToViewportPoint(pts[i + 6], pts[i + 7]);
						const x = Math.max(0, Math.min(a, c) / view.width), y = Math.max(0, Math.min(b, d) / view.height);
						rects.push({
							x,
							y,
							width: Math.min(1, Math.max(a, c) / view.width) - x,
							height: Math.min(1, Math.max(b, d) / view.height) - y
						});
					}
					const quote = words.filter((w) => rects.some((r) => w.x >= r.x && w.x <= r.x + r.width && w.y >= r.y && w.y <= r.y + r.height)).map((w, i, list) => (i && !(w.join && list[i - 1].index === w.index - 1) ? " " : "") + w.text).join("");
					const color = mark.color?.length === 3 ? "#" + Array.from(mark.color, (v) => v.toString(16).padStart(2, "0")).join("") : "yellow";
					const uid = await uuid(id + ":" + page + ":" + mark.id);
					const parsed = annotationInput.safeParse({
						id: uid,
						kind: "highlight",
						page,
						color,
						rects,
						quote
					});
					if (!parsed.success) {
						skipped++;
						continue;
					}
					native[uid] = mark.id;
					items.push(parsed.data);
					if (items.length > 2e3) throw Error("O PDF ultrapassa o limite de 2.000 grifos. Importe sem converter as marcações.");
				}
			} finally {
				p.cleanup();
			}
		}
		return {
			id,
			original: file,
			items,
			skipped,
			native
		};
	} finally {
		await task.destroy();
	}
}
export { importNative, importSamsung };
