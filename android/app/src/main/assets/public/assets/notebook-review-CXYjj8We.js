import { E as ChevronDown, Et as TriangleAlert, G as Layers, Gt as scopeHash, Jt as require_react_dom, Kt as syncStudy, P as ExternalLink, Pt as escapeRef, Wt as require_jsx_runtime, Xt as __toESM, Yt as require_react, b as ArrowUpRight, c as Modal, d as Button, f as useApp, g as ArrowLeft, ht as RotateCcw, it as NotebookPen, jt as X, kt as Undo2, q as Lightbulb, s as Loading, v as ArrowRight, w as Check, x as BookOpen, xt as Square, y as ArrowUp } from "./index-B3mWQTZy.js";
import { C as stringType, S as objectType, _ as booleanType, a as promptFor, g as arrayType, l as resumeIndex, m as preview, t as defaults$1, u as reviewQueue, x as numberType, y as enumType } from "./practice-ClUQ-2Q1.js";
import { FlashcardEditor, a as MemoryInfo, c as Setup, f as grades, i as removeRetention, l as duration, o as Reason, r as recordRetention, s as Report, u as usePracticeTime } from "./flashcards-Dg8pBmH6.js";
import { f as pdfColorStyle } from "./pdf-annotations-2VarKZUE.js";
import { a as outcomes, c as quickTurn, n as useTutorProfile, o as questionSet, r as assessment, s as weak } from "./tutor-profile-DDH03AVd.js";
// lib/book-blocks.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_react_dom = /* @__PURE__ */ __toESM(require_react_dom(), 1);
function bookBlocks(items, weight, limit = 10) {
	const blocks = [];
	for (let i = 0; i < items.length; i++) {
		const units = Math.max(1, weight(items[i]));
		let block = blocks.at(-1);
		if (!block || block.units + units > limit) {
			block = {
				start: i,
				end: i,
				units: 0
			};
			blocks.push(block);
		}
		block.end = i + 1;
		block.units += units;
	}
	return blocks;
}
// components/estudapro/book-window.tsx
var import_jsx_runtime = require_jsx_runtime();
var listeners = /* @__PURE__ */ new Map();
var observer;
function observe(el, update) {
	observer ??= new IntersectionObserver((entries) => {
		for (const entry of entries) listeners.get(entry.target)?.(entry.isIntersecting);
	}, { rootMargin: "900px 0px" });
	listeners.set(el, update);
	observer.observe(el);
	return () => {
		listeners.delete(el);
		observer?.unobserve(el);
		if (!listeners.size) {
			observer?.disconnect();
			observer = void 0;
		}
	};
}
function Block({ pin, estimate, children }) {
	const node = import_react.useRef(null), height = import_react.useRef(0);
	const [near, setNear] = import_react.useState(typeof IntersectionObserver === "undefined");
	const [focused, setFocused] = import_react.useState(false);
	const [expanded, setExpanded] = import_react.useState(false);
	const [selected, setSelected] = import_react.useState(false);
	const mounted = near || pin || focused || expanded || selected;
	import_react.useLayoutEffect(() => {
		const el = node.current;
		if (!el || typeof IntersectionObserver === "undefined") return;
		return observe(el, setNear);
	}, []);
	import_react.useLayoutEffect(() => {
		const el = node.current;
		if (!el || !mounted) return;
		const measure = () => {
			if (el.offsetHeight) height.current = el.offsetHeight;
		};
		const toggle = () => setExpanded(!!el.querySelector("details[open]"));
		const selection = () => {
			const s = window.getSelection();
			setSelected(!!s && !s.isCollapsed && s.containsNode(el, true));
		};
		measure();
		const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
		resize?.observe(el);
		el.addEventListener("toggle", toggle, true);
		document.addEventListener("selectionchange", selection);
		return () => {
			resize?.disconnect();
			el.removeEventListener("toggle", toggle, true);
			document.removeEventListener("selectionchange", selection);
		};
	}, [mounted]);
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		ref: node,
		className: "sb-chunk",
		style: {
			display: "flow-root",
			height: mounted ? "auto" : height.current || estimate
		},
		onFocusCapture: () => setFocused(true),
		onBlurCapture: (e) => {
			if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
		},
		children: mounted ? children() : null
	});
}
var unit = () => 1;
function BookWindow({ items, active, render, estimate = 125, enabled = true, weight = unit }) {
	const [printing, setPrinting] = import_react.useState(false);
	import_react.useLayoutEffect(() => {
		if (!enabled) return;
		const before = () => import_react_dom.flushSync(() => setPrinting(true));
		const after = () => setPrinting(false);
		window.addEventListener("beforeprint", before);
		window.addEventListener("afterprint", after);
		return () => {
			window.removeEventListener("beforeprint", before);
			window.removeEventListener("afterprint", after);
		};
	}, [enabled]);
	if (!enabled) return /* @__PURE__ */ import_jsx_runtime.jsx(import_jsx_runtime.Fragment, { children: items.map(render) });
	return /* @__PURE__ */ import_jsx_runtime.jsx(import_jsx_runtime.Fragment, { children: bookBlocks(items, weight).map(({ start, end, units }) => {
		const group = items.slice(start, end);
		return /* @__PURE__ */ import_jsx_runtime.jsx(Block, {
			pin: printing || start === 0 || group.some(active),
			estimate: estimate * units,
			children: () => group.map((r, j) => render(r, start + j))
		}, start);
	}) });
}
// lib/reader-fit.ts
function paletteTracks(length) {
	return length >= 438 ? 9 : length >= 254 ? 5 : 3;
}
function floatingPanel(width, height, x, y, bw, bh, mw, mh, vertical) {
	const fit = (value, max) => Math.max(6, Math.min(value, max - 6));
	const maxWidth = Math.max(0, width - 12), maxHeight = Math.max(0, height - 12);
	mw = Math.min(mw, maxWidth);
	mh = Math.min(mh, maxHeight);
	const down = height - y - bh - 14, up = y - 14, right = width - x - bw - 14, left = x - 14;
	const along = [{
		width: mw,
		height: Math.min(mh, down),
		x: x + (bw - mw) / 2,
		y: y + bh + 8
	}, {
		width: mw,
		height: Math.min(mh, up),
		x: x + (bw - mw) / 2,
		y: y - 8 - Math.min(mh, up)
	}];
	const across = [{
		width: Math.min(mw, right),
		height: mh,
		x: x + bw + 8,
		y: y + (bh - mh) / 2
	}, {
		width: Math.min(mw, left),
		height: mh,
		x: x - 8 - Math.min(mw, left),
		y: y + (bh - mh) / 2
	}];
	const ordered = vertical ? [...across, ...along] : [...along, ...across];
	const best = ordered.find((p) => p.width === mw && p.height === mh) ?? along.filter((p) => p.height >= Math.min(110, mh)).sort((a, b) => b.height - a.height)[0] ?? ordered.filter((p) => p.width >= Math.min(216, mw) && p.height >= Math.min(88, mh)).sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? ordered.filter((p) => p.width > 0 && p.height > 0).sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? {
		x: 6,
		y: 6,
		width: mw,
		height: mh
	};
	return {
		left: fit(best.x, width - best.width),
		top: fit(best.y, height - best.height),
		maxHeight: best.height,
		maxWidth: best.width
	};
}
function selectionMenu(anchor, view, width, height) {
	const pad = 8, gap = 10;
	const left = view.left + pad, top = view.top + pad;
	const right = view.left + view.width - pad, bottom = view.top + view.height - pad;
	const above = anchor.top - gap - top, below = bottom - anchor.top - anchor.height - gap;
	const desired = above >= height || below < height && above >= below ? anchor.top - gap - height : anchor.top + anchor.height + gap;
	return {
		left: Math.max(left, Math.min(right - width, anchor.left + (anchor.width - width) / 2)),
		top: Math.max(top, Math.min(bottom - height, desired))
	};
}
function paletteEdge(left, top, freeX, freeY, dx, dy) {
	const horizontal = Math.abs(dx) > Math.abs(dy);
	const side = Math.min(left, freeX - left) <= 32 && (freeX > 64 || horizontal);
	const end = Math.min(top, freeY - top) <= 32 && (freeY > 64 || !horizontal);
	if (side && (!end || horizontal)) return (freeX <= 64 ? dx > 0 : left > freeX / 2) ? "right" : "left";
	if (end) return (freeY <= 64 ? dy > 0 : top > freeY / 2) ? "bottom" : "top";
	return null;
}
// components/estudapro/use-selection-menu.ts
function useSelectionMenu(visible) {
	const ref = import_react.useRef(null);
	import_react.useLayoutEffect(() => {
		const menu = ref.current;
		if (!visible || !menu) return;
		const viewport = window.visualViewport;
		let frame = 0;
		function align() {
			const current = window.getSelection();
			if (!menu || !current?.rangeCount || current.isCollapsed) return;
			const anchor = current.getRangeAt(0).getBoundingClientRect();
			const view = {
				left: viewport?.offsetLeft ?? 0,
				top: viewport?.offsetTop ?? 0,
				width: viewport?.width ?? document.documentElement.clientWidth,
				height: viewport?.height ?? innerHeight
			};
			menu.style.maxWidth = Math.max(0, view.width - 16) + "px";
			menu.style.maxHeight = Math.max(0, view.height - 16) + "px";
			const pos = selectionMenu(anchor, view, menu.offsetWidth, menu.offsetHeight);
			menu.style.left = pos.left + "px";
			menu.style.top = pos.top + "px";
			menu.style.visibility = anchor.top > view.top + view.height || anchor.bottom < view.top ? "hidden" : "visible";
		}
		function schedule() {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(align);
		}
		const resize = new ResizeObserver(schedule);
		resize.observe(menu);
		const anchor = window.getSelection()?.anchorNode?.parentElement;
		if (anchor) resize.observe(anchor);
		const controller = new AbortController(), signal = controller.signal;
		document.addEventListener("selectionchange", schedule, { signal });
		window.addEventListener("scroll", schedule, {
			signal,
			capture: true,
			passive: true
		});
		window.addEventListener("resize", schedule, { signal });
		viewport?.addEventListener("resize", schedule, { signal });
		viewport?.addEventListener("scroll", schedule, { signal });
		align();
		return () => {
			controller.abort();
			resize.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [visible]);
	return ref;
}
// lib/editorial.ts
var defaults = {
	font: "Georgia",
	size: 20,
	line: 1.7,
	width: 1080,
	theme: "sepia",
	justify: false,
	colors: true,
	paged: false,
	margin: true
};
var categories = {
	yellow: "Conceito",
	green: "Jurisprudência",
	blue: "Legislação",
	pink: "Exceção",
	purple: "Doutrina",
	"#f97316": "Prazo"
};
function cue(text) {
	const deadline = text.match(/\b(?:\d+(?:[.,]\d+)?|(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|quinze|vinte|trinta|quarenta|sessenta|noventa)(?: e (?:um|dois|três|quatro|cinco|seis|sete|oito|nove))?)\s*(?:%|dias?\b|meses\b|mês\b|anos?\b|horas?\b|minutos?\b)/iu);
	const rule = text.match(/\b(?:salvo|exceto|ressalvad[oa]s?|vedad[oa]s?|não se aplica|requisitos?|cumulativamente|em regra|considera-se|entende-se por|diferentemente|não se confunde|é obrigatóri[oa])\b/iu);
	const label = rule ? /salvo|exceto|ressalv|não se aplica/i.test(rule[0]) ? "Exceção" : /cumulativ|requisit/i.test(rule[0]) ? "Requisitos" : /confunde|diferente/i.test(rule[0]) ? "Distinção" : /considera|entende/i.test(rule[0]) ? "Conceito" : "Regra" : null;
	return {
		key: deadline?.[0] || rule?.[0] || "",
		label: label || (deadline ? deadline[0].includes("%") ? "Percentual" : "Prazo" : "")
	};
}
function uniqueRows(rows) {
	const seen = /* @__PURE__ */ new Set();
	return rows.filter((r) => {
		const k = JSON.stringify([
			r.pdf_id,
			r.section,
			r.page,
			r.comment || "",
			r.quote.replace(/\s+/g, " ").trim()
		]);
		if (seen.has(k)) return false;
		seen.add(k);
		return true;
	});
}
// lib/notebook-summary.ts
function escapeHtml(value) {
	return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\n", "<br>");
}
function notebookSummary(rows, subject, book) {
	const groups = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const section = row.section?.trim() || "";
		const sources = groups.get(section) ?? /* @__PURE__ */ new Map();
		const excerpts = sources.get(row.pdf_id) ?? [];
		excerpts.push(row);
		sources.set(row.pdf_id, excerpts);
		groups.set(section, sources);
	}
	const title = book || subject || "Resumo de grifos";
	const plain = [title], rich = ["<h1>" + escapeHtml(title) + "</h1>"];
	if (book && subject && subject !== book) {
		plain.push(subject);
		rich.push("<p>" + escapeHtml(subject) + "</p>");
	}
	for (const [section, sources] of groups) {
		const label = section || (groups.size > 1 ? "Sem seção" : "");
		if (label) {
			plain.push("", "§ " + label);
			rich.push("<h2>" + escapeHtml(label) + "</h2>");
		}
		for (const excerpts of sources.values()) {
			const source = excerpts[0].title;
			plain.push("", source);
			rich.push("<h3>" + escapeHtml(source) + "</h3>", "<ul>");
			for (const item of excerpts.sort((a, b) => a.page - b.page)) {
				const quote = item.quote.trim().replace(/\r\n?/g, "\n");
				const page = "(p. " + item.page + ")";
				plain.push("• " + quote.replaceAll("\n", "\n  ") + " " + page);
				if (item.comment) plain.push("  Minha nota: " + item.comment);
				rich.push("<li>" + escapeHtml(quote) + " <em>" + page + "</em>" + (item.comment ? "<blockquote>Minha nota: " + escapeHtml(item.comment) + "</blockquote>" : "") + "</li>");
			}
			rich.push("</ul>");
		}
	}
	return {
		text: plain.join("\n"),
		html: rich.join("")
	};
}
var links = [
	"parágrafo",
	"seguir",
	"Além disso",
	"Contudo",
	"Por exemplo",
	"Em outras palavras",
	"Por sua vez",
	"Assim"
];
function parseLinks(value, count) {
	if (!Array.isArray(value) || value.length !== count || !value.every((x) => links.includes(x))) throw Error("Plano de leitura inválido.");
	return value;
}
var clean = (s) => s.replace(/\s+/g, " ").replace(/ +([,;:.!?])/g, "$1").trim();
var complete = /[.!?][”’"]?$/u;
var start = /^(?:O|A|Os|As|Um|Uma|Esse|Essa|Este|Esta|Isso|Ele|Ela|Não|É|São|Cabe|Pode|Deve|Há)\s/u;
var existing = /^(?:Porém|Entretanto|Mas|Assim|Todavia|Portanto|Logo|Contudo|Além disso|Ou seja|Por exemplo|Em regra|Salvo|Exceto|Ressalvad[oa]s?|Por sua vez|Ainda|Também|Já|E|Ou)\b/i;
function composePassages(rows, plan) {
	const result = [];
	let last, previous = "", run;
	for (const [i, row] of rows.entries()) {
		const text = clean(row.quote);
		if (!text) continue;
		const near = last && (last.order === void 0 || row.order === last.order + 1) && last.pdf_id === row.pdf_id && last.section === row.section && row.page >= last.page && row.page <= last.page + 1;
		if (near && run && row.page === last?.page && previous === text) {
			run.sources.push(row);
			last = row;
			continue;
		}
		const fragment = near && !complete.test(previous) && /^\p{Ll}/u.test(text);
		const safe = near && complete.test(previous) && !/(?:art|inc|pág|nº|etc)\.$/i.test(previous);
		const local = safe && start.test(text) && !/^A exceção/i.test(text) && run?.parts.length === 1 ? "Além disso" : "seguir";
		const link = plan?.[i] ?? local;
		if (!run || !near || !fragment && (!safe || link === "parágrafo" || !plan && run.parts.length >= 3)) {
			run = {
				sources: [],
				parts: []
			};
			result.push(run);
		}
		const connector = run.parts.length && safe && link !== "seguir" && link !== "parágrafo" && !existing.test(text) && start.test(text) ? link + ", " : "";
		run.parts.push({
			connector,
			text: connector ? text[0].toLocaleLowerCase("pt-BR") + text.slice(1) : text
		});
		run.sources.push(row);
		last = row;
		previous = text;
	}
	return result;
}
function passageText(p) {
	return p.parts.map((x) => x.connector + x.text).join(" ");
}
function passageHeading(p) {
	const first = p.sources[0];
	return [first.section, first.title].filter(Boolean).join(" · ");
}
function passagePages(p) {
	return [...new Set(p.sources.map((s) => s.page))];
}
function exportPassages(passages, subject, title, justify = false) {
	const heading = [title, subject !== title ? subject : ""].filter(Boolean).join(" · ");
	const plain = [heading], html = ["<h1>" + escapeHtml(heading) + "</h1>"];
	let last = "";
	for (const p of passages) {
		const name = passageHeading(p);
		if (last !== name) {
			plain.push("", name);
			html.push("<h2>" + escapeHtml(name) + "</h2>");
			last = name;
		}
		const page = "(p. " + passagePages(p).join(", ") + ")", text = passageText(p);
		plain.push("", text + " " + page);
		html.push((justify ? "<p style=\"text-align:justify\">" : "<p>") + escapeHtml(text) + " <em>" + page + "</em></p>");
		for (const source of p.sources) if (source.comment) {
			const note = "Minha nota (p. " + source.page + "): " + source.comment;
			plain.push(note);
			html.push("<blockquote>" + escapeHtml(note) + "</blockquote>");
		}
	}
	return {
		text: plain.join("\n"),
		html: html.join(""),
		markdown: "# " + plain.map((s) => escapeHtml(s).replace(/([\\*_\[\]\x60#])/g, "\\$1")).join("\n")
	};
}
function markdownNotes(row) {
	if (!row.comment) return "";
	return "\n\n> **Minha nota:** " + escapeHtml(row.comment).replace(/([\\*_\[\]\x60#])/g, "\\$1").replaceAll("<br>", "\n> ");
}
// components/estudapro/editorial.tsx
function ReadingOptions({ value: p, set, close }) {
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		title: "Aparência do resumo",
		onClose: close,
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "ed-options",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Fonte", /* @__PURE__ */ import_jsx_runtime.jsx("select", {
					value: p.font,
					onChange: (e) => set({
						...p,
						font: e.target.value
					}),
					children: [
						"Georgia",
						"Times New Roman",
						"Arial",
						"system-ui"
					].map((f) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: f,
						children: f === "system-ui" ? "Sistema" : f
					}, f))
				})] }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Fundo", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
					value: p.theme,
					onChange: (e) => set({
						...p,
						theme: e.target.value
					}),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "white",
							children: "Branco"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "sepia",
							children: "Sépia"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "night",
							children: "Escuro"
						})
					]
				})] }),
				[
					[
						"size",
						"Tamanho",
						16,
						30,
						1
					],
					[
						"line",
						"Entrelinhas",
						1.3,
						2.2,
						.1
					],
					[
						"width",
						"Largura da página",
						660,
						1320,
						30
					]
				].map(([k, label, min, max, step]) => /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [
					label,
					" · ",
					p[k].toLocaleString("pt-BR"),
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "range",
						min,
						max,
						step,
						value: p[k],
						onChange: (e) => set({
							...p,
							[k]: Number(e.target.value)
						})
					})
				] }, k)),
				[
					["justify", "Texto justificado"],
					["colors", "Exibir cores dos grifos"],
					["margin", "Mostrar “Para lembrar”"],
					["paged", "Ler por páginas em vez de rolar"]
				].map(([k, label]) => /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
					type: "checkbox",
					checked: p[k],
					onChange: () => set({
						...p,
						[k]: !p[k]
					})
				}), label] }, k)),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "paper-toggle",
					onClick: () => set(defaults),
					children: "Restaurar padrão"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "paper-toggle",
					onClick: close,
					children: "Concluir"
				})
			]
		})
	});
}
function Editorial({ activeId, infinite, anchor, rows, passages, prefs: p, title, discipline, index, open, act, copy }) {
	const { enabled: tutorEnabled } = useTutorProfile("", 0);
	const perPage = 3;
	const [page, turn] = import_react.useState(() => anchor ? Math.max(0, Math.floor(passages.findIndex((a) => a.sources.some((r) => r.id === anchor)) / perPage)) : 0), [selection, pick] = import_react.useState(null);
	const menu = useSelectionMenu(!!selection);
	const [choosing, choose] = import_react.useState(false), [limit, setLimit] = import_react.useState(20);
	const lookup = import_react.useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
	const total = Math.ceil(passages.length / perPage);
	const here = Math.min(page, total - 1);
	import_react.useEffect(() => {
		function select() {
			const s = window.getSelection();
			const node = s?.anchorNode?.parentElement?.closest("[data-excerpt]");
			const end = node?.contains(s?.focusNode ?? null);
			const r = node?.dataset.excerpt ? lookup.get(node.dataset.excerpt) : void 0;
			if (!s || !s.rangeCount || !r || !end || !s.toString().trim()) {
				pick(null);
				return;
			}
			pick({
				r,
				text: s.toString().trim()
			});
		}
		document.addEventListener("selectionchange", select);
		return () => document.removeEventListener("selectionchange", select);
	}, [lookup]);
	const refs = Array.from(new Map(rows.map((r) => [r.pdf_id + ":" + r.page, r])).values());
	const numbers = new Map(refs.map((r, i) => [r.pdf_id + ":" + r.page, i + 1]));
	const number = (r) => numbers.get(r.pdf_id + ":" + r.page);
	const active = passages.filter((_, i) => !p.paged || Math.floor(i / perPage) === here);
	const activeSet = new Set(active);
	const sourceIds = new Set(active.flatMap((a) => a.sources.map((s) => s.id)));
	const shown = rows.filter((r) => sourceIds.has(r.id));
	const points = shown.filter((r) => cue(r.quote).key).slice(0, 6);
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "paper-sheet ed-sheet",
			"data-paper": p.theme,
			style: {
				"--ed-size": p.size + "px",
				"--ed-line": p.line,
				"--ed-font": p.font + ", serif",
				maxWidth: p.width
			},
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
					String(index + 1).padStart(2, "0"),
					"　/　",
					discipline
				] }),
				/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: title }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "ed-columns",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", { children: /* @__PURE__ */ import_jsx_runtime.jsx(BookWindow, {
						enabled: infinite && !p.paged,
						items: passages,
						estimate: 160,
						weight: (a) => a.sources.length,
						active: (a) => !!anchor && a.sources.some((r) => r.id === anchor),
						render: (a, i) => {
							const first = lookup.get(a.sources[0].id);
							const heading = first.section || first.title;
							return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
								className: activeSet.has(a) ? "" : "ed-off",
								children: [
									(!i || passageHeading(passages[i - 1]) !== passageHeading(a) || p.paged && i % perPage === 0) && heading !== title && /* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: heading }),
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										lang: "pt-BR",
										style: p.justify ? {
											textAlign: "justify",
											textAlignLast: "start",
											hyphens: "auto"
										} : void 0,
										children: a.parts.map((part, j) => {
											const r = lookup.get(a.sources[j].id);
											const key = cue(part.text).key || part.text.split(/[,;:.]/)[0].split(" ").slice(0, 4).join(" ");
											const at = part.text.indexOf(key);
											return /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												id: "grifo-" + r.id,
												children: [
													j ? " " : "",
													part.connector && /* @__PURE__ */ import_jsx_runtime.jsx("em", { children: part.connector }),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														"data-excerpt": r.id,
														children: p.colors && key ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
															part.text.slice(0, at),
															/* @__PURE__ */ import_jsx_runtime.jsx("mark", {
																style: { background: "color-mix(in srgb," + pdfColorStyle(r.color).fill + " 32%,transparent)" },
																children: key
															}),
															part.text.slice(at + key.length)
														] }) : part.text
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("sup", { children: /* @__PURE__ */ import_jsx_runtime.jsx("button", {
														"aria-label": "Fonte " + number(r) + ", página " + r.page,
														onClick: () => open(r),
														children: number(r)
													}) })
												]
											}, r.id);
										})
									}),
									a.sources.map((r) => r.comment && /* @__PURE__ */ import_jsx_runtime.jsxs("blockquote", {
										className: "ed-personal",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: ["Minha nota · Página ", r.page] }), r.comment]
									}, r.id)),
									/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: a.sources.length === 1 ? "Ver trecho original" : "Ver " + a.sources.length + " trechos originais" }), a.sources.map((s) => /* @__PURE__ */ import_jsx_runtime.jsxs("blockquote", { children: [
										s.quote,
										" ",
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											onClick: () => open(lookup.get(s.id)),
											children: [
												"p. ",
												s.page,
												" ↗"
											]
										})
									] }, s.id))] })
								]
							}, first.id);
						}
					}) }), /* @__PURE__ */ import_jsx_runtime.jsxs("aside", { children: [
						p.margin && points.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h4", { children: "Para lembrar" }), points.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							className: "ed-point",
							onClick: () => open(r),
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: cue(r.quote).key }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
									cue(r.quote).label,
									" · p. ",
									r.page
								] }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: r.quote.length > 155 ? r.quote.slice(0, 152) + "…" : r.quote })
							]
						}, r.id))] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("h4", { children: "Fontes" }),
						/* @__PURE__ */ import_jsx_runtime.jsx(BookWindow, {
							enabled: infinite && !p.paged,
							items: refs,
							estimate: 78,
							active: (r) => r.id === anchor,
							render: (r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								className: "ed-ref",
								onClick: () => open(r),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: number(r) }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [r.title, /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
									"Página ",
									r.page,
									" ↗"
								] })] })]
							}, r.id)
						})
					] })]
				})
			]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "ed-dock nb-dock",
			role: "group",
			"aria-label": "Ações do resumo",
			children: [
				p.paged && total > 1 && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: !here,
						"aria-label": "Folha anterior",
						onClick: () => turn(here - 1),
						children: "‹"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "nb-page-current ed-folio",
						"aria-live": "polite",
						"aria-atomic": "true",
						children: [
							"Folha ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: here + 1 }),
							" de ",
							total
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: here === total - 1,
						"aria-label": "Folha seguinte",
						onClick: () => turn(here + 1),
						children: "›"
					})
				] }),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: copy,
					children: "Copiar resumo"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					disabled: !shown.length,
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => {
						if (selection && sourceIds.has(selection.r.id)) {
							act("card", selection.r, selection.text);
							pick(null);
							window.getSelection()?.removeAllRanges();
							return;
						}
						const active = activeId ? lookup.get(activeId) : void 0;
						if (active) {
							act("card", active, active.quote);
							return;
						}
						setLimit(20);
						choose(true);
					},
					children: "Criar flashcard"
				})
			]
		}),
		choosing && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
			title: "Escolha um grifo",
			description: "O trecho escolhido será usado no flashcard.",
			onClose: () => choose(false),
			children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "ed-card-sources",
				children: [shown.slice(0, limit).map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: () => {
						choose(false);
						act("card", r, r.quote);
					},
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
						r.title,
						" · p. ",
						r.page
					] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: r.quote })]
				}, r.id)), shown.length > limit && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: () => setLimit((n) => n + 20),
					children: "Mostrar mais grifos"
				})]
			})
		}),
		selection && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "ed-context",
			role: "group",
			"aria-label": "Ações da seleção",
			ref: menu,
			children: [
				["card", "Criar flashcard"],
				["note", "Anotar"],
				["tutor", "Tutor"],
				["pdf", "Abrir PDF"]
			].filter(([k]) => k !== "tutor" || tutorEnabled).map(([k, label]) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => {
					act(k, selection.r, selection.text);
					pick(null);
					window.getSelection()?.removeAllRanges();
				},
				children: label
			}, k))
		})
	] });
}
// components/estudapro/tutor-book.tsx
function TutorBook() {
	const id = import_react.useId();
	return /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 80 68",
		width: "54",
		height: "46",
		className: "tc-book",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("defs", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("linearGradient", {
				id,
				x2: "0",
				y2: "1",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("stop", { stopColor: "#16b39f" }), /* @__PURE__ */ import_jsx_runtime.jsx("stop", {
					offset: "1",
					stopColor: "#00564e"
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("linearGradient", {
				id: id + "p",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("stop", { stopColor: "#e9deca" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("stop", {
						offset: ".18",
						stopColor: "#fffaf0"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("stop", {
						offset: ".49",
						stopColor: "#eee3d0"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("stop", {
						offset: ".54",
						stopColor: "#fffaf0"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("stop", {
						offset: "1",
						stopColor: "#f6ecd9"
					})
				]
			})] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("g", {
				transform: "rotate(-8 40 35)",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M4 20Q4 16 8 16H72Q76 16 76 20V57Q76 61 72 61Q49 57 40 64Q30 57 8 61Q4 61 4 57Z",
						fill: "url(#" + id + ")"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M9 16Q24 8 40 18Q57 8 71 16V56Q49 52 40 60Q28 53 9 56Z",
						fill: "#cbb999"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M11 13Q28 6 40 16Q53 6 69 13V53Q53 49 40 57Q26 49 11 53Z",
						fill: "url(#" + id + "p)"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("g", {
						fill: "#19292c",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("ellipse", {
								cx: "29",
								cy: "32",
								rx: "3",
								ry: "4.5"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("ellipse", {
								cx: "51",
								cy: "32",
								rx: "3",
								ry: "4.5"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("path", { d: "M35 38Q40 40 45 38C44 46 36 46 35 38" })
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M37 43Q40 40 43 43Q40 46 37 43",
						fill: "#fa8777"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("g", {
						fill: "white",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
							cx: "28",
							cy: "30",
							r: "1"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("circle", {
							cx: "50",
							cy: "30",
							r: "1"
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("path", {
				fill: "#ffb51c",
				d: "M69 0Q70 9 77 10Q70 11 69 20Q68 11 61 10Q68 9 69 0"
			})
		]
	});
}
var cache = /* @__PURE__ */ new Map();
function QuickTutor({ pdf, page, text, cue, expand }) {
	const [turn, set] = import_react.useState(null), [open, show] = import_react.useState(false);
	const pet = import_react.useRef(null);
	const { userId } = useApp();
	const { level } = useTutorProfile(pdf, page);
	const excerpt = text.trim().replace(/\s+/g, " ").slice(0, 9e3);
	const key = JSON.stringify([
		userId,
		pdf,
		page,
		excerpt
	]);
	const [busy, wait] = import_react.useState(false), [error, fail] = import_react.useState("");
	const request = import_react.useRef(null);
	import_react.useEffect(() => () => request.current?.abort(), []);
	async function generate() {
		if (request.current) return;
		const ctl = new AbortController();
		request.current = ctl;
		wait(true);
		fail("");
		try {
			const r = await fetch("/api/pdf-tutor", {
				method: "POST",
				signal: ctl.signal,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					mode: "question",
					quick: true,
					excerpt,
					previous: turn?.question.slice(0, 400)
				})
			});
			const data = await r.json();
			if (!r.ok || !data.correct) throw Error(data.error || "Questão indisponível.");
			if (!ctl.signal.aborted) {
				const q = {
					...data,
					answer: "",
					hinted: false
				};
				cache.set(key, q);
				if (cache.size > 24) cache.delete(cache.keys().next().value);
				set(q);
			}
		} catch (e) {
			if (!ctl.signal.aborted) {
				if (!turn) set(quickTurn(excerpt));
				fail(e instanceof Error && !(e instanceof TypeError || e instanceof SyntaxError) ? e.message : "Falha de conexão com a IA.");
			}
		} finally {
			if (request.current === ctl) {
				request.current = null;
				wait(false);
			}
		}
	}
	import_react.useEffect(() => {
		if (turn || busy || error) return;
		if (excerpt.length < 25) {
			set(quickTurn(excerpt));
			return;
		}
		const saved = cache.get(key);
		if (saved) {
			set(saved);
			return;
		}
		if (!open && level === "quiet") return;
		let timer = 0;
		function schedule() {
			clearTimeout(timer);
			if (!document.hidden) timer = window.setTimeout(() => void generate(), open ? 0 : 6e3);
		}
		schedule();
		document.addEventListener("visibilitychange", schedule);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", schedule);
		};
	}, [
		key,
		level,
		open,
		turn,
		busy,
		error
	]);
	function close() {
		show(false);
		pet.current?.focus();
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
		ref: pet,
		type: "button",
		className: "pdf-tutor-pet tc-pet",
		"data-cue": !!cue || !!turn && !open && level !== "quiet",
		"aria-label": open ? "Recolher Tutor" : "Tutor · " + (cue || "Pergunta rápida"),
		"aria-expanded": open,
		"aria-controls": open ? "tc-quick" : void 0,
		title: cue || "Tutor",
		onClick: () => {
			show(!open);
		},
		onKeyDown: (e) => {
			if (open && e.key === "Escape") {
				e.stopPropagation();
				close();
			}
		},
		children: /* @__PURE__ */ import_jsx_runtime.jsx(TutorBook, {})
	}), open && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		id: "tc-quick",
		"aria-label": "Pergunta rápida do Tutor",
		ref: escapeRef(() => close()),
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("header", { children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("b", { children: "Tutor" }),
			" · p. ",
			page,
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				"aria-label": "Fechar pergunta",
				onClick: close,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 17 })
			})
		] }), busy ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
			role: "status",
			children: "Preparando questão com IA…"
		}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: error
			}),
			!turn && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Preparando a pergunta…" }),
			turn && !turn.why && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Pergunta local" }),
			turn && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: turn.question }),
				turn.options.length ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "tc-choices",
					children: turn.options.map((o) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						"data-correct": turn.answer && turn.why ? turn.correct === o : void 0,
						disabled: !!turn.why && !!turn.answer,
						"aria-pressed": turn.answer === o,
						onClick: () => set({
							...turn,
							answer: o
						}),
						children: o
					}, o))
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
					rows: 2,
					"aria-label": "Resposta rápida",
					placeholder: "Responda com suas palavras…",
					value: turn.answer,
					maxLength: 600,
					onChange: (e) => set({
						...turn,
						answer: e.target.value
					})
				}),
				turn.why && turn.answer ? /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					className: "tc-explanation",
					"data-result": turn.answer === turn.correct ? "complete" : "partial",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("b", {
							role: "status",
							children: turn.answer === turn.correct ? "Resposta correta" : "Resposta correta: " + turn.correct
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: turn.why }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Ver trecho · p. ", page] }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: turn.quote })] })
					]
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("small", {
					role: "status",
					children: turn.answer && turn.correct ? (turn.answer === turn.correct ? "Isso! Agora, por que esse termo se encaixa?" : "Confira o trecho e tente outra vez. ") + (turn.answer !== turn.correct && turn.hinted ? turn.hint : "") : turn.hinted ? turn.hint : ""
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("footer", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: () => set({
						...turn,
						hinted: !turn.hinted
					}),
					disabled: !!turn.answer && !!turn.correct,
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Lightbulb, { size: 16 }), turn.hinted ? "Ocultar pista" : "Pedir pista"]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: () => expand(turn),
					children: ["Aprofundar ", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUpRight, { size: 16 })]
				})] })
			] }),
			turn && excerpt.length >= 25 && /* @__PURE__ */ import_jsx_runtime.jsx("div", { children: /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: () => void generate(),
				children: error ? "Tentar novamente" : "Outra pergunta"
			}) })
		] })]
	})] });
}
// lib/tutor-chat.ts
var turn = objectType({
	question: stringType(),
	answer: stringType(),
	hints: arrayType(stringType()),
	feedback: assessment.optional(),
	shown: booleanType(),
	step: numberType().int().min(0).max(2),
	extra: booleanType()
});
function blank(question, step = 0, extra = false) {
	return {
		question,
		answer: "",
		hints: [],
		shown: false,
		step,
		extra
	};
}
var warmup = objectType({
	question: stringType(),
	options: arrayType(stringType()),
	correct: stringType(),
	answer: stringType(),
	hint: stringType(),
	hinted: booleanType()
});
var session = objectType({
	warmup: warmup.optional(),
	source: stringType(),
	provider: enumType([
		"Guiado",
		"NVIDIA",
		"OpenAI"
	]),
	turns: arrayType(turn).min(1).max(12),
	pending: arrayType(numberType()),
	finished: booleanType()
});
function restoreChat(raw, text) {
	if (!raw) return;
	try {
		const s = session.parse(JSON.parse(raw));
		if (s.source.trim() && text.includes(s.source)) return s;
	} catch {}
}
function chatKey(user, pdf, page, scope) {
	return "ep-chat:" + JSON.stringify([
		user,
		pdf,
		page,
		scope
	]);
}
function appendTurn(session, next) {
	return {
		...session,
		turns: [...session.turns.slice(-11), next]
	};
}
// components/estudapro/notebook-notes.tsx
function NotebookNotes({ book, onClose, insert = "" }) {
	const [text, T] = import_react.useState(""), [saved, S] = import_react.useState(""), [revision, R] = import_react.useState(null), [busy, B] = import_react.useState(false), [error, E] = import_react.useState("");
	const editor = import_react.useRef(null), [preview, P] = import_react.useState(false);
	function format(prefix) {
		const el = editor.current;
		if (!el) return;
		const start = text.lastIndexOf("\n", el.selectionStart - 1) + 1;
		const end = text.indexOf("\n", el.selectionEnd);
		const stop = end < 0 ? text.length : end;
		const next = text.slice(0, start) + text.slice(start, stop).split("\n").map((line) => prefix + line).join("\n") + text.slice(stop);
		if (next.length > 12e3) {
			E("Limite de 12000 caracteres atingido.");
			return;
		}
		T(next);
		requestAnimationFrame(() => el.focus());
	}
	const dirty = text !== saved;
	import_react.useEffect(() => {
		let live = true;
		fetch("/api/notebooks?notes=" + book, { cache: "no-store" }).then(async (r) => {
			const d = await r.json();
			if (!r.ok) throw Error(d.error);
			if (live) {
				T([d.notes, insert].filter(Boolean).join("\n\n"));
				S(d.notes);
				R(d.revision);
			}
		}).catch((e) => {
			if (live) E(e.message);
		});
		return () => {
			live = false;
		};
	}, [book, insert]);
	import_react.useEffect(() => {
		const f = (e) => {
			if (dirty) {
				e.preventDefault();
				e.returnValue = "";
			}
		};
		window.addEventListener("beforeunload", f);
		return () => window.removeEventListener("beforeunload", f);
	}, [dirty]);
	function close() {
		if (!busy && (!dirty || window.confirm("Descartar as alterações não salvas desta nota?"))) onClose();
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		title: "Minhas notas",
		description: "Sua explicação, dúvidas e pontos de atenção. Os grifos originais permanecem separados.",
		wide: true,
		onClose: close,
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: async (e) => {
				e.preventDefault();
				if (revision === null || busy) return;
				B(true);
				E("");
				try {
					const r = await fetch("/api/notebooks", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							op: "notes",
							book,
							notes: text,
							revision
						})
					});
					const d = await r.json();
					if (!r.ok) throw Error(d.error);
					S(text);
					R(d.revision);
				} catch (e) {
					E(e.message);
				} finally {
					B(false);
				}
			},
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "nb-tools",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "button",
							variant: "outline",
							disabled: busy || revision === null || preview,
							onClick: () => format("## "),
							children: "Título"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "button",
							variant: "outline",
							disabled: busy || revision === null || preview,
							onClick: () => format("- "),
							children: "Lista"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "button",
							variant: "outline",
							"aria-pressed": preview,
							onClick: () => P(!preview),
							children: preview ? "Editar" : "Visualizar"
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Use Título ou Lista na linha atual ou no trecho selecionado." }),
				preview ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "nb-note-preview",
					children: text.split("\n").map((line, i) => line.startsWith("## ") ? /* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: line.slice(3) }, i) : line.startsWith("- ") ? /* @__PURE__ */ import_jsx_runtime.jsx("ul", { children: /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: line.slice(2) }) }, i) : /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: line || "\xA0" }, i))
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
					className: "field",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Notas do caderno" }), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
						ref: editor,
						rows: 16,
						maxLength: 12e3,
						value: text,
						disabled: revision === null || busy,
						onChange: (e) => T(e.target.value),
						placeholder: "Título do assunto\n\nMinha explicação:\n• Ponto importante\n• Dúvida para revisar"
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					role: "status",
					children: [
						revision === null ? "Carregando…" : dirty ? "Alterações não salvas" : "Notas salvas",
						" · ",
						text.length,
						"/12000"
					]
				}),
				error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy,
						onClick: close,
						children: "Fechar"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "submit",
						disabled: busy || revision === null || !dirty || text.length > 12e3,
						children: "Salvar notas"
					})]
				})
			]
		})
	});
}
// components/estudapro/tutor-actions.tsx
function TutorActions({ title, pdf, page, front, back, quote, locate }) {
	const [card, edit] = import_react.useState(false), [books, list] = import_react.useState(), [book, choose] = import_react.useState(""), [busy, wait] = import_react.useState(false), [error, fail] = import_react.useState("");
	async function load() {
		wait(true);
		fail("");
		try {
			const r = await fetch("/api/notebooks", { cache: "no-store" });
			if (!r.ok) throw Error();
			list((await r.json()).books);
		} catch {
			fail("Não foi possível abrir os cadernos. Tente novamente.");
		} finally {
			wait(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "tc-actions",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: () => locate(quote),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, {}),
						"Fonte · p. ",
						page
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: () => edit(true),
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, {}), "Flashcard"]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					disabled: busy,
					onClick: () => void load(),
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(NotebookPen, {}), "Caderno"]
				})
			]
		}),
		error && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
			role: "alert",
			children: error
		}),
		card && /* @__PURE__ */ import_jsx_runtime.jsx(FlashcardEditor, {
			tutor: {
				pdf,
				page,
				title,
				front,
				back,
				excerpt: quote.slice(0, 6e3)
			},
			onClose: () => edit(false)
		}),
		books && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
			title: "Salvar em um caderno",
			onClose: () => list(void 0),
			children: books.length ? books.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
				variant: "outline",
				onClick: () => {
					choose(b.id);
					list(void 0);
				},
				children: b.name
			}, b.id)) : /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Crie um caderno na aba Cadernos para salvar a explicação." })
		}),
		book && /* @__PURE__ */ import_jsx_runtime.jsx(NotebookNotes, {
			book,
			insert: [
				"## Tutor · " + title + " · p. " + page,
				front,
				back,
				back !== quote ? "“" + quote + "”" : ""
			].filter(Boolean).join("\n"),
			onClose: () => choose("")
		})
	] });
}
// components/estudapro/pdf-ai-tutor.tsx
var clues = [
	[
		"Qual é o tema?",
		"Procure a ação principal e quem a pratica.",
		"Complete: “A ideia principal é ___, desde que ___”."
	],
	[
		"Localize a frase que embasa a conclusão.",
		"Há uma condição ou exceção?",
		"Complete: “Concluo ___ porque o texto afirma ___”."
	],
	[
		"Escolha uma situação simples.",
		"Mude uma condição do exemplo.",
		"Compare: “Se ___, então ___. Se mudar ___, o resultado é ___”."
	]
];
var stages = [
	"Compreensão",
	"Fundamento",
	"Aplicação"
];
function PdfAiTutor({ warmup: entry, guidedFallback, checkpoint, storage, text, provider, revisit, remember, page, pdf, title, reference, locate, finish, active }) {
	const guided = provider === "Guiado";
	const warmup = entry;
	const starter = warmup?.answer.trim() ? warmup.correct ? "Você escolheu “" + warmup.answer + "”. Que parte do trecho justifica ou contradiz essa escolha?" : "Qual passagem da página fundamenta sua resposta?" : warmup?.question;
	const [session, set] = import_react.useState(() => {
		try {
			const last = restoreChat(localStorage.getItem(storage), text);
			if (last && last.provider === provider) return entry ? {
				...last,
				warmup: entry
			} : last;
		} catch {}
		return {
			warmup,
			source: guided ? text : text.trim().slice(0, 2500).trim(),
			provider,
			turns: [blank(guided ? starter || questionSet(text, revisit)[0] : "")],
			pending: [],
			finished: false
		};
	});
	const [busy, wait] = import_react.useState(false), [error, fail] = import_react.useState(""), [unsaved, warn] = import_react.useState(false);
	const [operation, showOp] = import_react.useState(""), [retry, setRetry] = import_react.useState(null);
	const controller = import_react.useRef(null), feed = import_react.useRef(null);
	const { turns, source, finished } = session, current = turns[turns.length - 1], step = current.step;
	const latest = import_react.useRef(session);
	latest.current = session;
	const pristine = turns.length === 1 && !step && !current.answer && !current.hints.length && !current.shown && guided;
	const dirty = import_react.useRef(false);
	const initial = import_react.useRef(session);
	import_react.useEffect(() => {
		if (session === initial.current && !entry) return;
		if (current.question && (!pristine || session.warmup) && !dirty.current) {
			dirty.current = true;
			checkpoint();
		}
	}, [
		session,
		pristine,
		current.question,
		checkpoint
	]);
	import_react.useEffect(() => () => {
		try {
			if (dirty.current && latest.current.turns.at(-1)?.question) localStorage.setItem(storage, JSON.stringify(latest.current));
		} catch {}
	}, [storage]);
	const update = (patch) => set((s) => ({
		...s,
		turns: [...s.turns.slice(0, -1), {
			...s.turns[s.turns.length - 1],
			...patch
		}]
	}));
	import_react.useEffect(() => {
		if ((!current.question || pristine) && !session.warmup) return;
		const save = () => {
			try {
				localStorage.setItem(storage, JSON.stringify(session));
			} catch {
				warn(true);
			}
		};
		const t = setTimeout(save, 350);
		window.addEventListener("pagehide", save);
		return () => {
			clearTimeout(t);
			window.removeEventListener("pagehide", save);
		};
	}, [session, storage]);
	import_react.useEffect(() => () => controller.current?.abort(), []);
	import_react.useEffect(() => {
		const el = feed.current;
		if (active && el) el.scrollTop = el.scrollHeight;
	}, [
		active,
		current.question,
		current.shown,
		current.hints.length,
		busy,
		finished
	]);
	function cancel() {
		controller.current?.abort();
		controller.current = null;
		wait(false);
	}
	function clear() {
		cancel();
		dirty.current = false;
		try {
			localStorage.removeItem(storage);
		} catch {}
		set({
			...session,
			warmup: void 0,
			finished: false,
			pending: [],
			turns: [blank(guided ? questionSet(source, revisit)[0] : "")]
		});
		fail("");
	}
	function advance(hard = false) {
		if (guided) {
			if (hard) remember("partial");
			else if (step === 2 && !session.pending.length) remember("complete");
		}
		const next = hard ? {
			...session,
			pending: [...session.pending, step]
		} : session;
		if (step === 2) {
			set({
				...next,
				finished: true
			});
			return;
		}
		if (guided) set(appendTurn(next, blank(questionSet(source, revisit)[step + 1], step + 1)));
		else ask("question", step + 1);
	}
	async function ask(mode, target = step) {
		if (controller.current) return;
		const ctl = new AbortController();
		controller.current = ctl;
		wait(true);
		fail("");
		setRetry(null);
		showOp(mode === "feedback" ? "Conferindo sua resposta" : mode === "hint" ? "Preparando uma pista" : "Preparando a pergunta");
		try {
			const r = await fetch("/api/pdf-tutor", {
				method: "POST",
				signal: ctl.signal,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					adaptive: true,
					step: target,
					mode,
					excerpt: source,
					...mode === "question" ? {
						revisit: revisit || !!session.pending.length,
						previous: current.feedback?.follow || (!current.question && session.warmup ? (session.warmup.question + " Resposta do aluno: " + session.warmup.answer).slice(0, 400) : void 0)
					} : { question: current.question },
					...mode === "hint" ? { hintLevel: current.hints.length } : {},
					...mode === "feedback" ? { answer: current.answer } : {}
				})
			});
			const data = await r.json();
			if (ctl.signal.aborted) return;
			if (!r.ok) throw Error(data.error || "Tente novamente.");
			if (mode === "feedback" && data.assessment) {
				const feedback = data.assessment, pending = session.pending.filter((n) => n !== step);
				if (feedback.status !== "complete") pending.push(step);
				set({
					...session,
					pending,
					turns: [...turns.slice(0, -1), {
						...current,
						feedback,
						shown: true
					}]
				});
				remember(pending.length && feedback.status === "complete" ? "partial" : feedback.status);
			} else if (mode === "hint" && data.text) update({ hints: [...current.hints, data.text] });
			else if (mode === "question" && data.text && data.text.length <= 1800) {
				const item = blank(data.text, target);
				set(current.question ? appendTurn(session, item) : {
					...session,
					turns: [item]
				});
			} else throw Error("Resposta incompleta. Tente novamente.");
		} catch (e) {
			if (!ctl.signal.aborted) {
				setRetry({
					mode,
					target
				});
				fail(e instanceof Error && !(e instanceof TypeError || e instanceof SyntaxError) ? e.message : "Não foi possível conectar ao Tutor. Confira sua rede.");
			}
		} finally {
			if (controller.current === ctl) {
				controller.current = null;
				wait(false);
			}
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "tc-stage",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: current.extra ? "Aprofundamento" : stages[step] }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [step + 1, " de 3"] })]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx("progress", {
			"aria-label": "Etapa da prática",
			max: 3,
			value: step + 1
		}),
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "tc-feed",
			ref: feed,
			role: "log",
			"aria-label": "Conversa com o Tutor",
			children: [
				session.warmup && /* @__PURE__ */ import_jsx_runtime.jsx("article", {
					className: "tc-recap",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
						open: turns.length === 1 && !current.shown,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Pergunta rápida · ", reference] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: session.warmup.question }),
							session.warmup.hinted && /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: ["Pista · ", session.warmup.hint] }),
							session.warmup.answer && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "tc-me",
								children: session.warmup.answer
							}),
							session.warmup.answer && session.warmup.correct && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: session.warmup.answer === session.warmup.correct ? "Correto." : "No PDF: " + session.warmup.correct })
						]
					})
				}),
				!current.question && !busy && /* @__PURE__ */ import_jsx_runtime.jsx(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "tc-start",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "O que você quer praticar?" }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [source.slice(0, 145), source.length > 145 ? "…" : ""] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: [
								"Ajustar trecho · ",
								source.length,
								" caracteres"
							] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								"aria-label": "Texto do PDF",
								readOnly: true,
								rows: 5,
								value: text,
								onSelect: (e) => {
									const t = e.currentTarget;
									if (t.selectionEnd > t.selectionStart) set({
										...session,
										source: t.value.slice(t.selectionStart, t.selectionEnd).trim()
									});
								}
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								onClick: () => set({
									...session,
									source: text.trim().slice(0, 2500).trim()
								}),
								children: "Usar trecho inicial"
							})
						] }),
						(source.length < 25 || source.length > 2500) && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
							role: "alert",
							children: "Selecione de 25 a 2.500 caracteres."
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
							"Ao iniciar, a IA recebe o trecho, a indicação de retomada",
							session.warmup ? " e a pergunta rápida com sua resposta" : "",
							". As próximas respostas só são enviadas ao tocar em enviar."
						] })
					]
				}) }),
				turns.map((t, i) => {
					if (!t.question) return null;
					const f = t.feedback, quote = f?.evidence || source, reply = f ? f.comment + "\n\n“" + quote + "”" : t.answer.trim() || quote;
					const status = f?.status;
					return /* @__PURE__ */ import_jsx_runtime.jsxs("article", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "tc-question",
							children: t.question
						}),
						t.hints.map((h, j) => /* @__PURE__ */ import_jsx_runtime.jsxs("aside", { children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(Lightbulb, { size: 15 }),
							" Pista ",
							j + 1,
							" · ",
							h
						] }, j)),
						t.shown && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "tc-me",
								children: t.answer || "Não sei"
							}),
							f ? /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
								className: "tc-verdict tc-explanation",
								"data-result": status,
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [status === "complete" ? /* @__PURE__ */ import_jsx_runtime.jsx(Check, {}) : status === "partial" ? /* @__PURE__ */ import_jsx_runtime.jsx(TriangleAlert, {}) : /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, {}), outcomes[f.status]] }),
									/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: f.comment }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Ver fundamento · ", reference] }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: quote })] }),
									source !== quote && /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Ver contexto completo" }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: source })] })
								]
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
								className: "tc-verdict",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: ["Confira com a fonte · ", reference] }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: source })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx(TutorActions, {
								title,
								pdf,
								page,
								front: t.question,
								back: reply,
								quote,
								locate
							}),
							f && !t.extra && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: f.follow })
						] })
					] }, i);
				}),
				busy && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "tc-thinking",
					role: "status",
					children: [operation, "…"]
				}),
				error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "tc-failure",
					role: "alert",
					children: [error, /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [retry && current.question && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: () => void ask(retry.mode, retry.target),
						children: "Tentar novamente"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: guidedFallback,
						children: "Usar modo Guiado"
					})] })]
				}),
				unsaved && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Sem espaço para guardar a conversa neste navegador." })
			]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "tc-foot",
			children: [busy ? /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				onClick: cancel,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Square, { size: 14 }), "Cancelar consulta"]
			}) : !current.question ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "tc-primary tc-begin",
				disabled: source.length < 25 || source.length > 2500,
				onClick: () => void ask("question"),
				children: error ? "Tentar novamente" : "Gerar primeira pergunta"
			}) : finished ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: clear,
				children: "Nova conversa"
			}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: finish,
				children: "Concluir"
			})] }) : current.shown ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
				!guided && !current.extra && current.feedback && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => set(appendTurn(session, blank(current.feedback.follow, step, true))),
					children: "Aprofundar"
				}),
				guided ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => advance(true),
					children: "Preciso retomar"
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => {
						fail("");
						update({
							feedback: void 0,
							shown: false
						});
					},
					children: "Revisar resposta"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "tc-primary",
					onClick: () => advance(),
					children: step === 2 ? "Finalizar" : guided ? "Entendi · próxima" : "Próxima pergunta"
				})
			] }) : current.question ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "tc-compose",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
					"aria-label": "Sua resposta",
					rows: 2,
					maxLength: guided ? 6e3 : 3e3,
					placeholder: "Responda com suas palavras…",
					value: current.answer,
					onKeyDown: (e) => {
						if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && current.answer.trim() && !e.nativeEvent.isComposing) {
							e.preventDefault();
							if (guided) update({ shown: true });
							else ask("feedback");
						}
					},
					onChange: (e) => update({ answer: e.target.value })
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					disabled: current.hints.length >= 3,
					onClick: () => guided ? update({ hints: [...current.hints, clues[step][current.hints.length]] }) : void ask("hint"),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(Lightbulb, { size: 16 }),
						"Pista · ",
						current.hints.length,
						"/3"
					]
				}), guided && !current.answer.trim() ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => update({ shown: true }),
					children: "Não sei"
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "tc-primary",
					"aria-label": "Enviar resposta",
					disabled: !current.answer.trim(),
					onClick: () => guided ? update({ shown: true }) : void ask("feedback"),
					children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUp, { size: 18 })
				})] })]
			}) : null, !busy && current.question && !finished && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "tc-reset",
				onClick: () => {
					if (window.confirm("Apagar esta conversa neste navegador e recomeçar?")) clear();
				},
				children: "Recomeçar"
			})]
		})
	] });
}
// components/estudapro/pdf-tutor.tsx
function PdfTutor({ warmup, resume, locate, pages, pdfId, markId, focus, title, page, text, excerpt, open, onClose, onReset }) {
	const { state, userId } = useApp(), profile = useTutorProfile(pdfId, page);
	const reference = pages?.includes(",") ? "páginas " + pages : "página " + page;
	const [failed, fail] = import_react.useState(false);
	const [prior] = import_react.useState(() => profile.history && profile.history !== "complete");
	const difficult = !!focus || !!(markId && weak(state.learning?.marks[markId])) || state.flashcards.some((c) => c.origin_pdf_id === pdfId && c.source_page === page && (!markId || c.origin_annotation_id === markId) && weak(c.memory));
	const base = chatKey(userId, pdfId, page, markId || (excerpt ? "trecho:" + text.slice(0, 90) + ":" + text.length : "pagina"));
	const pointer = chatKey(userId, pdfId, 0, "last");
	const [last, dismiss] = import_react.useState(() => {
		try {
			const value = JSON.parse(localStorage.getItem(pointer) || "null");
			if (value && Number.isInteger(value.page) && value.page > 0 && typeof value.text === "string" && typeof value.excerpt === "boolean" && (value.page !== page || text !== value.text)) return value;
		} catch {}
	});
	function checkpoint() {
		if (!resume) return;
		try {
			localStorage.setItem(pointer, JSON.stringify({
				page,
				text,
				excerpt: !!excerpt,
				pages
			}));
			dismiss(void 0);
		} catch {
			fail(true);
		}
	}
	const [provider, select] = import_react.useState(() => {
		try {
			const value = localStorage.getItem(base);
			if (value === "OpenAI" || value === "NVIDIA" || value === "Guiado") return value;
		} catch {}
		try {
			if (localStorage.getItem(base + ":Guiado")) return "Guiado";
		} catch {}
		return text.trim().length >= 25 ? "NVIDIA" : "Guiado";
	});
	const [historySlot] = import_react.useState(() => {
		try {
			return provider === "OpenAI" || provider === "Guiado" && localStorage.getItem(base + ":OpenAI") && !localStorage.getItem(base + ":NVIDIA") ? "OpenAI" : "NVIDIA";
		} catch {
			return "NVIDIA";
		}
	});
	const [focused, focusOn] = import_react.useState(false);
	const material = focused && focus ? focus : text;
	function switchTo(v) {
		select(v);
		try {
			localStorage.setItem(base, v);
		} catch {
			fail(true);
		}
	}
	const storage = base + ":" + provider + (focused && focus ? ":focus" : "");
	const heading = import_react.useRef(null);
	import_react.useEffect(() => {
		if (open) heading.current?.focus();
	}, [open]);
	function remember(v) {
		fail(!profile.remember(v));
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
		id: "pdf-tutor-panel",
		className: "pdf-tutor-panel tc",
		hidden: !open,
		"aria-labelledby": "pdf-tutor-title",
		ref: escapeRef(() => onClose()),
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("header", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "tc-brand",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(TutorBook, {})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "tc-title",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						ref: heading,
						tabIndex: -1,
						id: "pdf-tutor-title",
						children: "Tutor"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						title,
						onClick: () => locate(material.slice(0, 85)),
						children: ["Socrático · ", reference]
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("select", {
					className: "tc-provider",
					"aria-label": "Modo do Tutor",
					value: provider,
					onChange: (e) => switchTo(e.target.value),
					children: ["Guiado", historySlot].map((v) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: v,
						disabled: v !== "Guiado" && material.trim().length < 25,
						children: v === "Guiado" ? "Guiado" : "IA automática"
					}, v))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"aria-label": "Recolher Tutor",
					onClick: onClose,
					children: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, {})
				})
			] }),
			failed && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
				role: "alert",
				children: "Preferência não salva neste navegador."
			}),
			focus && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "tc-focus",
				onClick: () => focusOn(!focused),
				children: focused ? "Voltar à página inteira" : "Retomar grifo difícil"
			}),
			resume && last && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "tc-focus",
				onClick: () => resume(last.page, last.text, last.excerpt, last.pages),
				children: ["Retomar conversa · p. ", last.page]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(PdfAiTutor, {
				warmup: focused ? void 0 : warmup,
				guidedFallback: () => switchTo("Guiado"),
				checkpoint,
				active: open,
				storage,
				text: material,
				reference,
				provider,
				revisit: !!prior || difficult,
				remember,
				page,
				pdf: pdfId,
				title,
				locate,
				finish: onReset
			}, storage)
		]
	});
}
// components/estudapro/notebook-review.tsx
async function read(params, signal) {
	const response = await fetch("/api/notebooks?" + params, {
		cache: "no-store",
		signal
	});
	if (!response.ok) throw Error();
	return await response.json();
}
function NotebookReview(props) {
	const { state, userId } = useApp();
	const [cards] = import_react.useState(state.flashcards);
	const [queue, setQueue] = import_react.useState(null), [failed, fail] = import_react.useState(false), [retry, again] = import_react.useState(0);
	const [round, run] = import_react.useState();
	const [remote, setRemote] = import_react.useState();
	const ids = props.selected.join(",");
	const storage = "estudapro:practice:v2:" + JSON.stringify([
		userId,
		props.query,
		ids
	]);
	import_react.useEffect(() => {
		const controller = new AbortController(), signal = controller.signal;
		fail(false);
		(async () => {
			const sources = ids ? ids.split(",") : (await read(props.query + "&queue=1", signal)).ids;
			const queue = reviewQueue(sources, cards, props.hard);
			const scope = await scopeHash(JSON.stringify([props.query.split("&").filter((x) => !x.startsWith("ids=")).join("&"), ids]));
			let remote = {
				scope,
				revision: 0,
				offline: true
			};
			try {
				let result = await syncStudy(userId, {
					type: "review",
					scope
				});
				if (signal.aborted) return;
				const pending = localStorage.getItem(storage + ":dirty");
				if (pending !== null && Number(pending) === result.revision) {
					const saved = localStorage.getItem(storage);
					result = await syncStudy(userId, {
						type: "review",
						scope,
						revision: result.revision,
						value: JSON.parse(saved ?? "null")
					});
					if (signal.aborted) return;
					if (localStorage.getItem(storage) === saved && localStorage.getItem(storage + ":dirty") === pending) localStorage.removeItem(storage + ":dirty");
				} else if (result.revision && Number(pending ?? -1) !== result.revision) {
					if (pending !== null) localStorage.setItem(storage + ":backup", localStorage.getItem(storage) || "{}");
					if (result.value) localStorage.setItem(storage, JSON.stringify(result.value));
					else localStorage.removeItem(storage);
					localStorage.removeItem(storage + ":dirty");
				}
				remote = {
					scope,
					revision: result.revision
				};
			} catch {}
			if (!signal.aborted) {
				setRemote(remote);
				setQueue(queue);
			}
		})().catch(() => {
			if (!signal.aborted) fail(true);
		});
		return () => controller.abort();
	}, [
		ids,
		cards,
		props.query,
		props.hard,
		retry
	]);
	if (failed) return /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
		role: "alert",
		children: ["Não foi possível carregar as perguntas. ", /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			className: "paper-toggle",
			onClick: () => again((x) => x + 1),
			children: "Tentar novamente"
		})]
	});
	if (!queue || !remote) return /* @__PURE__ */ import_jsx_runtime.jsx(Loading, {
		area: "flashcards",
		label: "Preparando revisão"
	});
	if (!queue.length) return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "nb-empty",
		children: ["Nenhum grifo disponível para esta revisão. ", /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			className: "paper-toggle",
			onClick: props.exit,
			children: "Voltar aos grifos"
		})]
	});
	function start(list, opt, study = false) {
		run({
			list,
			opt,
			seed: Math.floor(Math.random() * 1e6),
			resume: false,
			study
		});
	}
	if (!round) {
		let saved = null;
		try {
			saved = JSON.parse(localStorage.getItem(storage) || "null");
		} catch {}
		const lookup = new Map(queue.map((i) => [i.key, i]));
		const available = saved?.list?.map((k) => lookup.get(k)).filter((i) => !!i) ?? queue;
		const resumed = available.some((i) => i.key === saved?.at && !saved?.answers?.[i.key]) ? available : available.filter((i) => !saved?.answers?.[i.key]);
		return /* @__PURE__ */ import_jsx_runtime.jsx(Setup, {
			items: queue,
			start,
			exit: props.exit,
			resume: saved && resumed.length ? () => run({
				list: resumed,
				opt: saved?.options || {
					...defaults$1,
					limit: 0
				},
				seed: saved?.seed ?? 0,
				resume: true
			}) : void 0
		});
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Session, {
		remote,
		...props,
		queue: round.list,
		storage,
		options: round.opt,
		seed: round.seed,
		resume: round.resume,
		study: !!round.study,
		startRound: start
	}, round.seed);
}
function Session({ options, seed, resume, study, startRound, remote, compact, copy, download, lockReview, patches, favorite, stars, queue, storage, exit, open, act, palette, selected }) {
	const { state, userId, mutate, busy, serverOffset } = useApp();
	const [saved] = import_react.useState(() => {
		if (!resume) return {};
		try {
			return JSON.parse(localStorage.getItem(storage) || "{}") ?? {};
		} catch {
			return {};
		}
	});
	const [index, go] = import_react.useState(() => resumeIndex(queue, saved.at));
	const [shown, show] = import_react.useState(false), [done, finish] = import_react.useState(false);
	const [answers, setAnswers] = import_react.useState(() => Object.fromEntries(queue.filter((q) => grades.some((g) => g.id === saved.answers?.[q.key])).map((q) => [q.key, saved.answers[q.key]])));
	const [last, setLast] = import_react.useState(null);
	const [problem, error] = import_react.useState(""), [retry, reload] = import_react.useState(0), [failed, fail] = import_react.useState(false);
	const [block, load] = import_react.useState(null);
	const [operation, renew] = import_react.useState(() => crypto.randomUUID());
	const [waiting, wait] = import_react.useState(false), lock = import_react.useRef(false);
	const [revision, snapshot] = import_react.useState(null);
	const panel = import_react.useRef(null);
	const start = Math.floor(index / 20) * 20, item = queue[index];
	const source = block?.start === start ? block.rows.find((r) => r.id === item.source) : void 0;
	const patch = patches[item.source];
	const row = source && patch && patch.revision > source.revision ? {
		...source,
		...patch
	} : source;
	const card = item.card ? state.flashcards.find((c) => c.id === item.card) : void 0;
	const rated = answers[item.key];
	const stale = !!item.card && (!card || revision !== null && card.revision !== revision && !rated);
	const disabled = busy || waiting;
	const [paused, pause] = import_react.useState(false);
	const clock = usePracticeTime(!done && !paused && !!row && !failed && !disabled, saved.seconds ?? 0);
	const expired = options.minutes > 0 && clock.seconds >= options.minutes * 60;
	import_react.useEffect(() => {
		if (expired && !disabled && !done) finish(true);
	}, [
		expired,
		disabled,
		done
	]);
	const memory = card?.memory ?? (!card ? state.learning?.marks[item.source] : void 0);
	const checkpoint = Math.floor(clock.seconds / 15);
	const elapsed = import_react.useRef(clock.seconds);
	elapsed.current = clock.seconds;
	import_react.useEffect(() => {
		const ctl = new AbortController();
		fail(false);
		read("practice=" + [...new Set(queue.slice(start, start + 20).map((x) => x.source))].join(","), ctl.signal).then((data) => {
			if (!ctl.signal.aborted) load({
				start,
				rows: data.rows
			});
		}).catch(() => {
			if (!ctl.signal.aborted) fail(true);
		});
		return () => ctl.abort();
	}, [
		start,
		queue,
		retry
	]);
	const [syncError, alertSync] = import_react.useState(remote.offline ? "Revisão local. Reabra ao conectar para sincronizar." : "");
	const saveNow = import_react.useRef(() => {});
	const chain = import_react.useRef(Promise.resolve()), lastSent = import_react.useRef(void 0);
	saveNow.current = () => {
		if (study) return;
		const value = done && Object.keys(answers).length === queue.length ? null : {
			at: done ? queue.find((q) => !answers[q.key])?.key : item.key,
			answers,
			options,
			seed,
			list: queue.map((q) => q.key),
			seconds: expired ? 0 : elapsed.current
		};
		const encoded = JSON.stringify(value);
		if (lastSent.current === encoded) return;
		const initial = lastSent.current === void 0;
		lastSent.current = encoded;
		try {
			if (initial && resume && remote.revision && !localStorage.getItem(storage + ":dirty")) return;
			if (value) localStorage.setItem(storage, encoded);
			else localStorage.removeItem(storage);
			localStorage.setItem(storage + ":dirty", String(remote.revision));
		} catch {}
		if (remote.offline) return;
		chain.current = chain.current.then(async () => {
			if (lastSent.current !== encoded) return;
			const result = await syncStudy(userId, {
				type: "review",
				scope: remote.scope,
				revision: remote.revision,
				value
			});
			remote.revision = result.revision;
			alertSync("");
			try {
				if (lastSent.current === encoded) localStorage.removeItem(storage + ":dirty");
				else localStorage.setItem(storage + ":dirty", String(result.revision));
			} catch {}
		}).catch((e) => alertSync(e.message));
	};
	import_react.useEffect(() => {
		saveNow.current();
	}, [
		storage,
		item.key,
		done,
		answers,
		queue,
		userId,
		remote,
		checkpoint,
		paused,
		study,
		options,
		seed,
		resume
	]);
	import_react.useEffect(() => {
		const flush = () => saveNow.current();
		const reconnect = () => {
			chain.current.then(() => {
				if (!live) return;
				try {
					if (localStorage.getItem(storage + ":dirty") !== String(remote.revision)) return;
					remote.offline = false;
					lastSent.current = void 0;
					flush();
				} catch {}
			});
		};
		let live = true;
		window.addEventListener("online", reconnect);
		window.addEventListener("pagehide", flush);
		return () => {
			live = false;
			window.removeEventListener("online", reconnect);
			window.removeEventListener("pagehide", flush);
			flush();
		};
	}, [storage, remote]);
	import_react.useEffect(() => {
		if (row && panel.current && panel.current.getBoundingClientRect().top < 0) panel.current.scrollIntoView({ block: "start" });
	}, [
		row?.id,
		index,
		done
	]);
	function move(to) {
		if (lock.current || busy) return;
		show(false);
		snapshot(null);
		error("");
		renew(crypto.randomUUID());
		finish(to === queue.length);
		go(Math.max(0, Math.min(queue.length - 1, to)));
	}
	function reveal() {
		if (!row || disabled || stale || study || paused) return;
		snapshot(card?.revision ?? row.revision);
		show(!shown);
	}
	async function rate(grade) {
		if (study || paused || expired || !row || rated || !shown || disabled || stale || lock.current || revision === null) return;
		lock.current = true;
		lockReview(true);
		wait(true);
		error("");
		const result = grade === "again" ? "forgot" : "remembered";
		try {
			if (!await mutate({
				action: card ? "reviewFlashcard" : "gradeHighlight",
				id: card?.id ?? row.id,
				data: {
					revision,
					operation_id: operation,
					result,
					grade
				}
			}, "")) {
				error("A avaliação não foi confirmada. Confira a conexão ou reabra a revisão.");
				return;
			}
			if (card) recordRetention(userId, card.last_reviewed_at, Date.now() + serverOffset, result, false, operation);
			setLast({
				index,
				operation,
				revision: revision + 1
			});
			setAnswers((prev) => ({
				...prev,
				[item.key]: grade
			}));
			lock.current = false;
			move(index + 1);
		} finally {
			lock.current = false;
			lockReview(false);
			wait(false);
		}
	}
	async function undo() {
		if (!last || lock.current || disabled) return;
		lock.current = true;
		lockReview(true);
		wait(true);
		error("");
		const target = queue[last.index];
		try {
			if (!await mutate({
				action: target.card ? "undoCardGrade" : "undoHighlight",
				id: target.card ?? target.source,
				data: {
					revision: last.revision,
					operation_id: last.operation
				}
			}, "")) {
				error("Não foi possível desfazer. Confira se o item foi alterado em outra sessão.");
				return;
			}
			if (target.card) removeRetention(userId, last.operation);
			setAnswers((prev) => {
				const copy = { ...prev };
				delete copy[target.key];
				return copy;
			});
			setLast(null);
			lock.current = false;
			move(last.index);
		} finally {
			lock.current = false;
			lockReview(false);
			wait(false);
		}
	}
	import_react.useEffect(() => {
		function keys(e) {
			if (compact && (!(e.target instanceof Element) || !panel.current?.contains(e.target))) return;
			if (e.repeat || e.defaultPrevented || disabled || document.querySelector("dialog[open]") || e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]")) return;
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && last) {
				e.preventDefault();
				undo();
				return;
			}
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (e.key === "Escape") {
				exit();
				return;
			}
			if (done || paused) return;
			if (e.code === "Space" && !(e.target instanceof Element && e.target.closest("button:not(.nb-modes button),summary"))) {
				e.preventDefault();
				reveal();
			}
			if (shown && /^[1-4]$/.test(e.key)) {
				e.preventDefault();
				rate(grades[Number(e.key) - 1].id);
			}
			if (e.key === "ArrowLeft" && index > 0) move(index - 1);
			if (e.key === "ArrowRight") move(index + 1);
		}
		window.addEventListener("keydown", keys);
		return () => window.removeEventListener("keydown", keys);
	});
	const question = row ? promptFor(options.format, index, row.quote, card, seed) : null;
	const retryList = (includeHard) => queue.filter((q) => answers[q.key] === "again" || includeHard && answers[q.key] === "hard");
	function continueRound() {
		clock.reset();
		move(queue.findIndex((x) => !answers[x.key]));
	}
	const count = Object.keys(answers).length;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: panel,
		className: "nb-practice",
		"data-conceal": compact && !shown && !done && !study,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "practice-head",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						"aria-live": "polite",
						children: done ? "Fim da sequência" : "Questão " + (index + 1) + " de " + queue.length
					}),
					!done && !study && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						disabled,
						onClick: () => pause(!paused),
						children: [
							duration(options.minutes ? Math.max(0, options.minutes * 60 - clock.seconds) : clock.seconds),
							" · ",
							paused ? "Retomar" : "Pausar"
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
						selected.length && !compact ? "Seleção · " : "",
						count,
						" de ",
						queue.length,
						" avaliadas"
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled,
						onClick: exit,
						"aria-label": "Sair da revisão",
						title: "Sair da revisão",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 19 })
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("progress", {
				"aria-label": "Questões avaliadas",
				value: count,
				max: queue.length
			}),
			syncError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: syncError
			}),
			problem && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: problem
			}),
			paused ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "primary",
				onClick: () => pause(false),
				children: "Retomar revisão"
			}) : done ? study ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "primary",
				onClick: exit,
				children: "Concluir reestudo"
			}) : /* @__PURE__ */ import_jsx_runtime.jsxs(Report, {
				expired,
				answers,
				total: queue.length,
				seconds: clock.seconds,
				exit,
				repeat: () => startRound(retryList(false), {
					...options,
					minutes: 0
				}),
				study: () => startRound(retryList(true), {
					...options,
					minutes: 0
				}, true),
				children: [count < queue.length && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: continueRound,
					children: [
						"Retomar não avaliadas (",
						queue.length - count,
						")"
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					disabled,
					onClick: () => startRound(queue, options),
					children: "Recomeçar"
				})]
			}) : failed ? /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
				role: "alert",
				children: ["Falha ao carregar. ", /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => reload((x) => x + 1),
					children: "Tentar novamente"
				})]
			}) : !row || !question ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: block?.start === start ? "Grifo não disponível. Avance ou reabra a revisão." : "Carregando trecho…"
			}) : study ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "practice-card",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
						row.title,
						" · p. ",
						row.page
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: row.quote }),
					card && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
						card.front,
						" · ",
						card.back
					] }),
					row.comment && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: row.comment }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: () => open(row),
						children: "Abrir no PDF"
					})
				]
			}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "practice-card",
				children: [
					(options.strategy === "smart" || options.strategy === "due") && !rated && /* @__PURE__ */ import_jsx_runtime.jsx(Reason, { memory }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
						question.kind,
						" · ",
						row.title,
						" · p. ",
						row.page
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						"aria-live": "polite",
						children: question.front
					}),
					stale ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						role: "alert",
						children: "O cartão mudou. Reabra a revisão."
					}) : /* @__PURE__ */ import_jsx_runtime.jsx(import_jsx_runtime.Fragment, { children: !shown ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "primary",
						disabled,
						onClick: reveal,
						children: "Mostrar resposta"
					}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "practice-answer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Resposta" }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: question.back })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(MemoryInfo, { m: memory }),
						rated ? /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: ["Avaliação salva: ", grades.find((g) => g.id === rated)?.label] }) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "practice-grades",
							children: grades.map((g, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled,
								onClick: () => void rate(g.id),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: g.label }), /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: preview(memory, g.id, state.learning?.retention, Date.now() + serverOffset) })]
							}, g.id))
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Grifo original e ações" }),
							/* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: row.quote }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled,
								onClick: () => open(row),
								children: [
									compact ? "Localizar no PDF" : "Abrir PDF",
									" ",
									/* @__PURE__ */ import_jsx_runtime.jsx(ExternalLink, { size: 15 })
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								disabled,
								onClick: () => act("card", row, row.quote),
								children: "Criar flashcard"
							}),
							!compact && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									disabled,
									onClick: () => copy(row),
									children: "Copiar grifo"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									disabled,
									onClick: () => download("doc", row),
									children: "Word"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									disabled,
									onClick: () => download("md", row),
									children: "Markdown"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									disabled,
									onClick: () => window.print(),
									children: "Imprimir / PDF"
								})
							] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								disabled,
								onClick: () => palette(row),
								children: "Alterar cor"
							}),
							!compact && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								disabled,
								onClick: () => favorite(row.id),
								children: stars.includes(row.id) ? "Retirar dos favoritos" : "Favoritar"
							})
						] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							disabled,
							onClick: reveal,
							children: "Ocultar resposta"
						})
					] }) })
				]
			}, item.key),
			!paused && /* @__PURE__ */ import_jsx_runtime.jsxs("nav", {
				"aria-label": "Navegação da revisão",
				children: [
					!done && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						disabled: !index || disabled,
						onClick: () => move(index - 1),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { size: 16 }), "Anterior"]
					}),
					last && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						disabled,
						onClick: () => void undo(),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { size: 16 }), "Desfazer"]
					}),
					!done && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						disabled,
						onClick: () => move(index + 1),
						children: [rated || study ? "Próxima" : "Pular", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 16 })]
					})
				]
			})
		]
	});
}
export { selectionMenu as C, paletteTracks as S, defaults as _, Editorial as a, floatingPanel as b, exportPassages as c, parseLinks as d, passageHeading as f, cue as g, categories as h, QuickTutor as i, markdownNotes as l, passageText as m, PdfTutor as n, ReadingOptions as o, passagePages as p, NotebookNotes as r, composePassages as s, NotebookReview as t, notebookSummary as u, uniqueRows as v, BookWindow as w, paletteEdge as x, useSelectionMenu as y };
