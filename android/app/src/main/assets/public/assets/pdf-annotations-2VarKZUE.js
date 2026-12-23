import { C as stringType, S as objectType, _ as booleanType, b as literalType, g as arrayType, v as discriminatedUnionType, w as unionType, x as numberType, y as enumType } from "./practice-ClUQ-2Q1.js";
// lib/pdf-color-names.ts
function tones(hex) {
	const [r, g, b] = [
		1,
		3,
		5
	].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
	return [
		((!d ? 0 : v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360,
		v ? 100 * d / v : 0,
		100 * v
	];
}
function mixColor([h, s, v]) {
	const channel = (n) => {
		const k = (n + h / 60) % 6;
		return Math.round(255 * (v / 100) * (1 - s / 100 * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0");
	};
	return `#${channel(5)}${channel(3)}${channel(1)}`;
}
function colorName(hex) {
	const [h, s, v] = tones(hex);
	if (v < 9) return "Preto";
	if (s < 10) return v > 95 ? "Branco" : v < 42 ? "Cinza escuro" : v > 75 ? "Cinza claro" : "Cinza";
	if (h >= 15 && h < 45 && v < 68) return "Marrom";
	if (h >= 15 && h < 50 && s < 30 && v > 78) return "Bege";
	if ((h < 15 || h >= 340) && s < 52 && v > 80) return "Rosa claro";
	const base = h < 15 || h >= 345 ? "Vermelho" : h < 45 ? "Laranja" : h < 68 ? "Amarelo" : h < 90 ? "Verde-limão" : h < 164 ? "Verde" : h < 190 ? "Turquesa" : h < 253 ? "Azul" : h < 290 ? "Roxo" : h < 320 ? "Magenta" : "Rosa";
	if (base === "Roxo" && s < 48 && v > 76) return "Lilás";
	return base + (v < 52 ? " escuro" : s < 45 && v > 74 ? " claro" : "");
}
// lib/pdf-annotations.ts
var PDF_COLORS = {
	yellow: {
		label: "Amarelo",
		fill: "#facc15",
		ink: "#a16207",
		paper: "#fef9c3"
	},
	green: {
		label: "Verde",
		fill: "#4ade80",
		ink: "#15803d",
		paper: "#dcfce7"
	},
	blue: {
		label: "Azul",
		fill: "#60a5fa",
		ink: "#1d4ed8",
		paper: "#dbeafe"
	},
	pink: {
		label: "Rosa",
		fill: "#f472b6",
		ink: "#be185d",
		paper: "#fce7f3"
	},
	purple: {
		label: "Roxo",
		fill: "#c084fc",
		ink: "#7e22ce",
		paper: "#f3e8ff"
	}
};
var pdfColorSchema = unionType([enumType([
	"yellow",
	"green",
	"blue",
	"pink",
	"purple"
]), stringType().regex(/^#[0-9a-fA-F]{6}$/).transform((value) => value.toLowerCase())]);
var DEFAULT_PDF_FAVORITES = [
	"yellow",
	"green",
	"blue",
	"pink",
	"purple"
];
function pdfColorStyle(color) {
	if (color in PDF_COLORS) return PDF_COLORS[color];
	const rgb = [
		1,
		3,
		5
	].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
	const light = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2] > .179;
	return {
		label: colorName(color),
		fill: color,
		ink: color,
		paper: light ? "#111827" : "#ffffff"
	};
}
var pdfReaderPreferencesKey = (userId) => "estudapro:pdf-reader:" + encodeURIComponent(userId);
function parsePdfReaderPreferences(raw) {
	const fallback = {
		favorites: [...DEFAULT_PDF_FAVORITES],
		controlsHidden: true
	};
	try {
		const data = JSON.parse(raw ?? "null");
		const parsed = objectType({
			favorites: arrayType(pdfColorSchema).length(5),
			controlsHidden: booleanType()
		}).safeParse(data);
		return parsed.success ? parsed.data : fallback;
	} catch {
		return fallback;
	}
}
var unit = numberType().finite().min(0).max(1);
var point = objectType({
	x: unit,
	y: unit
}).strict();
var rect = objectType({
	x: unit,
	y: unit,
	width: unit.gt(0),
	height: unit.gt(0)
}).strict().refine((r) => r.x + r.width <= 1.000001 && r.y + r.height <= 1.000001, "A anotação deve ficar dentro da página.");
var common = {
	id: stringType().uuid(),
	page: numberType().int().min(1).max(1e5),
	color: pdfColorSchema
};
var inkPaths = arrayType(arrayType(point).min(2).max(800)).min(1).max(128).refine((paths) => paths.reduce((n, path) => n + path.length, 0) <= 1200, "O traço ficou muito fragmentado. Apague o traço inteiro ou desfaça o último recorte.");
var annotationInput = discriminatedUnionType("kind", [
	objectType({
		...common,
		kind: literalType("highlight"),
		comment: stringType().trim().max(2500).optional(),
		rects: arrayType(rect).min(1).max(200),
		quote: stringType().trim().min(1).max(4e3)
	}).strict(),
	objectType({
		...common,
		kind: literalType("text"),
		rect,
		text: stringType().trim().min(1).max(2e3),
		font_size: numberType().int().min(10).max(32)
	}).strict(),
	objectType({
		...common,
		kind: literalType("ink"),
		points: arrayType(point).min(2).max(800),
		paths: inkPaths.optional(),
		width: numberType().min(1).max(8)
	}).strict()
]);
function inkPathsOf(ink) {
	return ink.paths ?? [ink.points];
}
objectType({
	annotation: annotationInput,
	revision: numberType().int().min(0)
}).strict();
objectType({ revision: numberType().int().min(0) }).strict();
function annotationPayload(value) {
	const { revision, created_at, updated_at, ...input } = value;
	return input;
}
function rotatePoint(p, rotation) {
	switch ((rotation % 360 + 360) % 360) {
		case 90: return {
			x: 1 - p.y,
			y: p.x
		};
		case 180: return {
			x: 1 - p.x,
			y: 1 - p.y
		};
		case 270: return {
			x: p.y,
			y: 1 - p.x
		};
		default: return { ...p };
	}
}
function rotateRect(r, rotation) {
	const corners = [clampPoint(rotatePoint(r, rotation)), clampPoint(rotatePoint({
		x: r.x + r.width,
		y: r.y + r.height
	}, rotation))];
	return {
		x: Math.min(corners[0].x, corners[1].x),
		y: Math.min(corners[0].y, corners[1].y),
		width: Math.abs(corners[1].x - corners[0].x),
		height: Math.abs(corners[1].y - corners[0].y)
	};
}
function clampPoint(p) {
	return {
		x: Math.max(0, Math.min(1, p.x)),
		y: Math.max(0, Math.min(1, p.y))
	};
}
function fitRect(r) {
	const width = Math.max(.01, Math.min(1, r.width)), height = Math.max(.01, Math.min(1, r.height));
	return {
		width,
		height,
		x: Math.max(0, Math.min(1 - width, r.x)),
		y: Math.max(0, Math.min(1 - height, r.y))
	};
}
function mergeTextRects(rects, pageAspect = 1) {
	const result = [];
	for (const rect of [...rects].sort((a, b) => a.y - b.y || a.x - b.x)) {
		const line = result.find((r) => Math.abs(r.y - rect.y) < Math.min(r.height, rect.height) * .25 && Math.abs(r.height - rect.height) < Math.max(r.height, rect.height) * .35 && Math.max(rect.x - r.x - r.width, r.x - rect.x - rect.width) <= Math.min(r.height, rect.height) * .65 * pageAspect);
		if (line) {
			const right = Math.max(line.x + line.width, rect.x + rect.width), bottom = Math.max(line.y + line.height, rect.y + rect.height);
			line.x = Math.min(line.x, rect.x);
			line.y = Math.min(line.y, rect.y);
			line.width = right - line.x;
			line.height = bottom - line.y;
		} else result.push({ ...rect });
	}
	return result;
}
function pdfLayout(total, sizes, fallback, width, zoom, rotation) {
	const pages = [];
	let top = 0, maxWidth = width;
	for (let i = 1; i <= total; i++) {
		const original = sizes[i] ?? fallback, base = rotation % 180 ? {
			width: original.height,
			height: original.width
		} : original;
		const scale = Math.max(.1, Math.min(5, zoom === "fit" ? width / base.width : Number(zoom) / 100 * 96 / 72));
		const size = {
			width: base.width * scale,
			height: base.height * scale,
			scale,
			top
		};
		pages.push(size);
		top += size.height + 20;
		maxWidth = Math.max(maxWidth, size.width);
	}
	return {
		pages,
		height: Math.max(0, top - 20),
		width: maxWidth
	};
}
function pageAtOffset(pages, offset) {
	let low = 0, high = pages.length - 1;
	while (low < high) {
		const mid = Math.ceil((low + high) / 2);
		if (pages[mid].top <= offset) low = mid;
		else high = mid - 1;
	}
	return low;
}
function annotationsInReadingOrder(items) {
	const entries = items.map((item) => {
		const anchor = item.kind === "highlight" ? item.rects[0] : item.kind === "text" ? item.rect : item.paths?.[0]?.[0] ?? item.points[0];
		return {
			item,
			x: anchor.x,
			y: anchor.y,
			line: anchor.y
		};
	});
	const tie = (a, b) => a.item.id.localeCompare(b.item.id);
	entries.sort((a, b) => a.item.page - b.item.page || a.y - b.y || a.x - b.x || tie(a, b));
	let previous;
	for (const entry of entries) {
		if (entry.item.kind !== "highlight") continue;
		if (previous?.item.kind === "highlight" && previous.item.page === entry.item.page && entry.y - previous.y < Math.min(entry.item.rects[0].height, previous.item.rects[0].height) * .45) entry.line = previous.line;
		previous = entry;
	}
	return entries.sort((a, b) => a.item.page - b.item.page || a.line - b.line || a.x - b.x || a.y - b.y || tie(a, b)).map((e) => e.item);
}
export { mixColor as _, clampPoint as a, mergeTextRects as c, pdfColorSchema as d, pdfColorStyle as f, rotateRect as g, rotatePoint as h, annotationsInReadingOrder as i, pageAtOffset as l, pdfReaderPreferencesKey as m, annotationInput as n, fitRect as o, pdfLayout as p, annotationPayload as r, inkPathsOf as s, DEFAULT_PDF_FAVORITES as t, parsePdfReaderPreferences as u, tones as v };
