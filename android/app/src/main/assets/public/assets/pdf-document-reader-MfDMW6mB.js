import { $ as Minimize2, Bt as sendPosition, Dt as Type, Ft as focusEditor, G as Layers, H as Highlighter, Ht as trackPosition, It as motionTime, J as Link2, Kt as syncStudy, L as Files, Lt as PositionConflict, M as Ellipsis, Mt as Ellipsis$1, N as Eraser, Nt as createLucideIcon, Ot as Underline, Pt as escapeRef, Rt as discardPosition, T as CheckCircle2, Tt as Trash2, Ut as useFavorites, Vt as stagePosition, Wt as require_jsx_runtime, Xt as __toESM, Y as List, Yt as require_react, Z as Maximize2, _ as ArrowLeftRight, _t as Search, a as Field, at as Palette, c as Modal, ct as PenLine, d as Button, dt as Plus, et as Minus, f as useApp, g as ArrowLeft, gt as RotateCw, h as AlignJustify, it as NotebookPen, j as Download, jt as X, kt as Undo2, m as AlertCircle, mt as RefreshCw, nt as MoreVertical, p as BrandMark, pt as Redo2, rt as MousePointer2, s as Loading, st as Pause, t as __vitePreload, ut as Play, v as ArrowRight, w as Check, wt as Timer, x as BookOpen, zt as pendingPosition } from "./index-B3mWQTZy.js";
import { _ as mixColor, a as clampPoint, c as mergeTextRects, d as pdfColorSchema, f as pdfColorStyle, g as rotateRect, h as rotatePoint, i as annotationsInReadingOrder, l as pageAtOffset, n as annotationInput, o as fitRect, p as pdfLayout, r as annotationPayload, s as inkPathsOf, t as DEFAULT_PDF_FAVORITES, v as tones } from "./pdf-annotations-2VarKZUE.js";
import { C as selectionMenu, S as paletteTracks, _ as defaults$1, b as floatingPanel, g as cue, i as QuickTutor, m as passageText, n as PdfTutor, o as ReadingOptions, s as composePassages, t as NotebookReview, w as BookWindow, x as paletteEdge, y as useSelectionMenu } from "./notebook-review-CXYjj8We.js";
import { n as useTutorProfile, s as weak, t as useInvitation } from "./tutor-profile-DDH03AVd.js";
import { FlashcardEditor } from "./flashcards-Dg8pBmH6.js";
import { t as usePdfReaderPreferences } from "./use-pdf-reader-preferences-C7H3kYDA.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MoveDiagonal2 = createLucideIcon("move-diagonal-2", [
	["path", {
		d: "M19 13v6h-6",
		key: "1hxl6d"
	}],
	["path", {
		d: "M5 11V5h6",
		key: "12e2xe"
	}],
	["path", {
		d: "m5 5 14 14",
		key: "11anup"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Move = createLucideIcon("move", [
	["path", {
		d: "M12 2v20",
		key: "t6zp3m"
	}],
	["path", {
		d: "m15 19-3 3-3-3",
		key: "11eu04"
	}],
	["path", {
		d: "m19 9 3 3-3 3",
		key: "1mg7y2"
	}],
	["path", {
		d: "M2 12h20",
		key: "9i4pu4"
	}],
	["path", {
		d: "m5 9-3 3 3 3",
		key: "j64kie"
	}],
	["path", {
		d: "m9 5 3-3 3 3",
		key: "l8vdw6"
	}]
]);
// lib/pdf-side.ts
function sideKey(user, pdf) {
	return "estudapro:side:v1:" + JSON.stringify([user, pdf]);
}
function settings(key) {
	try {
		return JSON.parse(localStorage.getItem(key) || "{}") ?? {};
	} catch {
		return {};
	}
}
function remember(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {}
}
function touchedHighlight(items, page, rotation, x, y) {
	const pt = rotatePoint({
		x,
		y
	}, -rotation);
	let nearest = "", distance = 1e400;
	for (const m of items) {
		if (m.page !== page || m.kind !== "highlight") continue;
		for (const r of m.rects) {
			if (pt.x < r.x || pt.x > r.x + r.width || pt.y < r.y || pt.y > r.y + r.height) continue;
			const d = Math.abs(pt.y - r.y - r.height / 2);
			if (d < distance) {
				distance = d;
				nearest = m.id;
			}
		}
	}
	return nearest;
}
function closestMark(items, page, rotation, y) {
	let best = "", dist = 1e400;
	for (const m of items) {
		if (m.page !== page || m.kind !== "highlight") continue;
		for (const r of m.rects) {
			const delta = Math.abs(rotateRect(r, rotation).y - y);
			if (delta < dist) {
				best = m.id;
				dist = delta;
			}
		}
	}
	return best;
}
// components/estudapro/pdf-account-settings.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var pending = /* @__PURE__ */ new Map();
function send(key, id, patch) {
	const job = (pending.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => {
		if (!(await fetch("/api/pdfs/" + id + "/reader", {
			method: "PATCH",
			keepalive: true,
			signal: AbortSignal.timeout(8e3),
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(patch)
		})).ok) throw Error();
	});
	pending.set(key, job);
	const clear = () => {
		if (pending.get(key) === job) pending.delete(key);
	};
	job.then(clear, clear);
	return job;
}
function useAccountSettings(user, id) {
	const key = sideKey(user, id);
	const [ready, done] = import_react.useState(null);
	import_react.useEffect(() => {
		let live = true;
		let native = [];
		async function read() {
			try {
				await pending.get(key);
				const r = await fetch("/api/pdfs/" + id + "/reader", {
					cache: "no-store",
					signal: AbortSignal.timeout(3500)
				});
				if (!r.ok) throw Error();
				const data = await r.json();
				if (!live) return;
				native = data.native ?? [];
				for (const mode of ["width", "height"]) {
					const ratio = data[mode];
					if (ratio) remember("estudapro:dock:" + encodeURIComponent(key) + ":" + mode + ":book", ratio);
				}
				if (data.layout) remember(key, data.layout);
				const prior = settings(key + ":panel");
				remember(key + ":panel", {
					...prior,
					...data.paper ? { prefs: data.paper } : {},
					...data.mode && prior.mode !== "Revisão" ? { mode: data.mode } : {}
				});
			} catch {} finally {
				if (live) done(native);
			}
		}
		read();
		return () => {
			live = false;
		};
	}, [id, key]);
	return ready;
}
function useSyncSettings(key, id, patch) {
	const encoded = JSON.stringify(patch);
	const [failed, fail] = import_react.useState(false);
	const latest = import_react.useRef(encoded), last = import_react.useRef("");
	import_react.useEffect(() => {
		latest.current = encoded;
		const timer = setTimeout(flush, 600);
		function flush() {
			if (last.current === latest.current) return;
			const value = latest.current;
			last.current = value;
			send(key, id, JSON.parse(value)).then(() => fail(false), () => {
				if (last.current === value) {
					last.current = "";
					fail(true);
				}
			});
		}
		window.addEventListener("online", flush);
		return () => {
			clearTimeout(timer);
			window.removeEventListener("online", flush);
		};
	}, [
		key,
		id,
		encoded
	]);
	import_react.useEffect(() => {
		const flush = () => {
			if (last.current === latest.current) return;
			last.current = latest.current;
			send(key, id, JSON.parse(latest.current)).catch(() => {
				last.current = "";
			});
		};
		window.addEventListener("pagehide", flush);
		return () => {
			window.removeEventListener("pagehide", flush);
			flush();
		};
	}, [key, id]);
	return failed;
}
// lib/pdf-resources.ts
/** Budgets cover canvas backing stores, not the whole WebView/PDF worker. */
var PDF_CANVAS_BUDGET = 8e6;
function canvasPixelLimit(mountedPages) {
	return Math.min(4e6, Math.floor(PDF_CANVAS_BUDGET / Math.max(1, mountedPages)));
}
function canvasRatio(width, height, dpr, pixels) {
	return Math.min(dpr || 1, 2, Math.sqrt(pixels / (width * height)), 16e3 / width, 16e3 / height);
}
/** One queue per document. Cancelled queued pages never start expensive work. */
function createRenderQueue(limit = 2) {
	let running = 0;
	const waiting = [];
	return { acquire(signal) {
		if (signal.aborted) return Promise.resolve(null);
		return new Promise((resolve) => {
			const abort = () => {
				const index = waiting.indexOf(start);
				if (index >= 0) waiting.splice(index, 1);
				resolve(null);
			};
			const start = () => {
				signal.removeEventListener("abort", abort);
				if (signal.aborted) {
					resolve(null);
					return;
				}
				running++;
				let released = false;
				resolve(() => {
					if (released) return;
					released = true;
					running--;
					waiting.shift()?.();
				});
			};
			if (running < limit) start();
			else {
				waiting.push(start);
				signal.addEventListener("abort", abort, { once: true });
			}
		});
	} };
}
// components/estudapro/use-pdf-document.ts
function usePdfDocument(documentId, openingPage, onReady, native) {
	const [engine, setEngine] = import_react.useState(null), [pdf, setPdf] = import_react.useState(null);
	const [error, setError] = import_react.useState(""), [progress, setProgress] = import_react.useState(0);
	const [passwordPrompt, setPasswordPrompt] = import_react.useState(null);
	import_react.useEffect(() => {
		let alive = true, task;
		(async () => {
			try {
				const library = await __vitePreload(() => import("./pdf-DUSP6y3l.js"), []);
				if (!alive) return;
				library.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs?compat=1&v=" + library.version;
				task = library.getDocument({
					url: `/api/pdfs/${documentId}/content`,
					withCredentials: true,
					enableXfa: false,
					cMapUrl: "/pdfjs/cmaps/",
					cMapPacked: true,
					standardFontDataUrl: "/pdfjs/standard_fonts/",
					wasmUrl: "/pdfjs/wasm/",
					iccUrl: "/pdfjs/iccs/",
					canvasMaxAreaInBytes: 16777216,
					disableAutoFetch: true,
					disableStream: true
				});
				task.onProgress = ({ loaded, total }) => {
					if (alive) setProgress(total ? Math.min(100, Math.round(loaded / total * 100)) : 0);
				};
				task.onPassword = (update, reason) => {
					if (alive) setPasswordPrompt({
						update,
						incorrect: reason === 2
					});
				};
				const loaded = await task.promise;
				if (!alive) return;
				const start = Math.max(1, Math.min(openingPage, loaded.numPages));
				for (const ref of native ?? []) loaded.annotationStorage.setValue(ref, { noView: true });
				setEngine(library);
				setPdf(loaded);
				onReady(start);
				setPasswordPrompt(null);
				setProgress(100);
			} catch (error) {
				if (alive) setError(error instanceof Error && error.name === "InvalidPDFException" ? "Não foi possível interpretar este PDF. O arquivo pode estar incompleto ou corrompido." : "Não foi possível abrir o PDF. Volte à lista e tente novamente.");
			}
		})();
		return () => {
			alive = false;
			task?.destroy().catch(() => {});
		};
	}, [
		documentId,
		openingPage,
		onReady,
		native
	]);
	return {
		engine,
		pdf,
		error,
		progress,
		passwordPrompt,
		submitPassword: (value) => {
			passwordPrompt?.update(value);
			setPasswordPrompt(null);
		}
	};
}
// components/estudapro/pdf-consult.tsx
var import_jsx_runtime = require_jsx_runtime();
function PdfConsult({ file, replace, back }) {
	const [page, go] = import_react.useState(file.current_page || 1);
	const [failure, fail] = import_react.useState(false), [loading, wait] = import_react.useState(true);
	const { pdf, error, progress, passwordPrompt, submitPassword } = usePdfDocument(file.id, file.current_page || 1, go);
	const out = import_react.useRef(null);
	import_react.useEffect(() => {
		if (!pdf || !out.current) return;
		const node = out.current;
		let live = true, task, source;
		const canvas = document.createElement("canvas");
		wait(true);
		fail(false);
		async function paint() {
			try {
				const item = await pdf.getPage(page);
				source = item;
				if (!live) {
					item.cleanup();
					return;
				}
				const base = item.getViewport({ scale: 1 });
				const view = item.getViewport({ scale: canvasRatio(base.width, base.height, 2, 145e4) });
				canvas.width = Math.max(1, Math.ceil(view.width));
				canvas.height = Math.max(1, Math.ceil(view.height));
				canvas.setAttribute("aria-label", "Página " + page + " de " + file.title);
				task = item.render({
					canvas,
					canvasContext: canvas.getContext("2d"),
					viewport: view
				});
				await task.promise;
				if (live) {
					node.replaceChildren(canvas);
					node.scrollTop = 0;
					wait(false);
				}
			} catch {
				if (live) {
					fail(true);
					wait(false);
				}
			} finally {
				source?.cleanup();
			}
		}
		paint();
		return () => {
			live = false;
			task?.cancel();
			canvas.remove();
			canvas.width = canvas.height = 0;
			source?.cleanup();
		};
	}, [
		pdf,
		page,
		file.title
	]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "sb-consult",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			onClick: back,
			children: "‹ Biblioteca"
		}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			onClick: replace,
			children: "Abrir no leitor"
		})] }), error ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
			role: "alert",
			children: error
		}) : passwordPrompt ? /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: (e) => {
				e.preventDefault();
				submitPassword(String(new FormData(e.currentTarget).get("password")));
			},
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [passwordPrompt.incorrect ? "Senha incorreta" : "Senha do PDF", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
				required: true,
				name: "password",
				type: "password"
			})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", { children: "Continuar" })]
		}) : !pdf ? /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
			role: "status",
			children: [
				"Abrindo… ",
				progress,
				"%"
			]
		}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: (e) => {
					e.preventDefault();
					const n = Number(new FormData(e.currentTarget).get("page"));
					if (Number.isInteger(n) && n >= 1 && n <= pdf.numPages) go(n);
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						"aria-label": "Página anterior",
						disabled: page <= 1,
						onClick: () => go(page - 1),
						children: "‹"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						"aria-label": "Número da página",
						name: "page",
						type: "number",
						required: true,
						min: 1,
						max: pdf.numPages,
						defaultValue: page
					}),
					" / ",
					pdf.numPages,
					/* @__PURE__ */ import_jsx_runtime.jsx("button", { children: "Ir" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						"aria-label": "Próxima página",
						disabled: page >= pdf.numPages,
						onClick: () => go(page + 1),
						children: "›"
					})
				]
			}, page),
			failure ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: "Não foi possível renderizar esta página."
			}) : loading && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
				role: "status",
				children: "Preparando página…"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "sb-preview",
				ref: out
			})
		] })]
	});
}
// components/estudapro/pdf-notebook.tsx
async function read(params, signal) {
	const res = await fetch("/api/notebooks" + params, {
		signal,
		cache: "no-store"
	});
	if (!res.ok) throw Error();
	return res.json();
}
function PdfNotebook({ minimize, reverse, flip, focus, documents, origin, consult, storage, target, follow, sync, pdf, page, book, choose, annotations: a, ordered, colors, open, close, full, card }) {
	const [books, list] = import_react.useState([]), [links, setLinks] = import_react.useState();
	const [retry, reload] = import_react.useState(0), [failed, fail] = import_react.useState(false);
	const [prior] = import_react.useState(() => settings(storage));
	const [mode, setMode] = import_react.useState(prior.mode === "Resumo" || prior.mode === "Revisão" && prior.book === book && prior.session?.length ? prior.mode : "Grifos");
	const [q, search] = import_react.useState(typeof prior.q === "string" ? prior.q : "");
	const [prefs, appearance] = import_react.useState(() => ({
		...defaults$1,
		justify: prior.justify === true,
		...prior.prefs
	}));
	const syncFailed = useSyncSettings(storage.slice(0, -6), pdf.id, {
		paper: prefs,
		...mode === "Revisão" ? {} : { mode }
	});
	const [sheet, turn] = import_react.useState(Number.isInteger(prior.sheet) ? Math.max(0, prior.sheet) : 0);
	const [dialog, show] = import_react.useState(""), [name, rename] = import_react.useState(""), [problem, error] = import_react.useState(""), [working, wait] = import_react.useState(false);
	const [note, edit] = import_react.useState(), [draft, write] = import_react.useState("");
	const [fileQuery, filterFiles] = import_react.useState(""), [preview, viewFile] = import_react.useState();
	const related = documents.filter((d) => d.id !== pdf.id).sort((a, b) => Number(b.subject_id === pdf.subject_id) - Number(a.subject_id === pdf.subject_id));
	const matches = related.filter((d) => d.title.toLocaleLowerCase("pt-BR").includes(fileQuery.trim().toLocaleLowerCase("pt-BR")));
	const original = related.find((d) => d.id === origin);
	function dismiss() {
		if (working) return;
		if (note && draft !== (note.comment || "") && !window.confirm("Descartar as alterações da nota?")) return;
		show("");
		edit(void 0);
		error("");
		viewFile(void 0);
		filterFiles("");
	}
	function annotate(r) {
		edit(r);
		write(r.comment || "");
		error("");
		show("note");
	}
	async function saveNote() {
		if (!note || working) return;
		const mark = ordered.find((m) => m.id === note.id);
		if (!mark || mark.kind !== "highlight" || mark.revision !== note.revision || a.operations[note.id]) {
			error("O grifo mudou. Reabra a nota para editar.");
			return;
		}
		const value = annotationPayload(mark);
		if (value.kind !== "highlight") return;
		if (draft.trim()) value.comment = draft.trim();
		else delete value.comment;
		if (!a.apply([value])) {
			error("Não foi possível aplicar a nota. Verifique o tamanho.");
			return;
		}
		edit(void 0);
		show("");
	}
	async function create() {
		if (!name.trim() || working) return;
		wait(true);
		error("");
		try {
			const response = await fetch("/api/notebooks", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					op: "create",
					subject: pdf.subject_id,
					name: name.trim()
				})
			});
			const data = await response.json();
			if (!response.ok || !data.id) throw Error(data.error || "Não foi possível criar o caderno.");
			list((old) => [...old, {
				id: data.id,
				subject_id: pdf.subject_id,
				name: name.trim()
			}]);
			choose(data.id);
			setMode("Grifos");
			search("");
			rename("");
			show("");
		} catch (e) {
			error(e instanceof Error ? e.message : "Falha ao criar caderno.");
		} finally {
			wait(false);
		}
	}
	const [active, activate] = import_react.useState("");
	const edge = import_react.useRef(null);
	const handled = import_react.useRef(void 0), pending = import_react.useRef(""), restored = import_react.useRef(false);
	const initialLimit = Number.isInteger(prior.limit) ? Math.min(2e3, Math.max(40, prior.limit)) : 40;
	const [palette, pick] = import_react.useState(""), [limit, more] = import_react.useState(initialLimit), [locked, lock] = import_react.useState(false);
	const [session, start] = import_react.useState(() => Array.isArray(prior.session) ? prior.session.filter((x) => typeof x === "string") : []);
	import_react.useEffect(() => remember(storage, {
		book,
		mode,
		prefs,
		sheet,
		q,
		limit,
		session: mode === "Revisão" ? session : []
	}), [
		storage,
		book,
		mode,
		prefs,
		sheet,
		q,
		limit,
		session
	]);
	const body = import_react.useRef(null);
	import_react.useEffect(() => {
		const ctl = new AbortController(), signal = ctl.signal;
		fail(false);
		read("", signal).then((data) => {
			if (signal.aborted) return;
			const valid = data.books.filter((b) => b.subject_id === pdf.subject_id);
			list(valid);
			if (book && !valid.some((b) => b.id === book)) choose("");
		}).catch(() => {
			if (!signal.aborted) fail(true);
		});
		return () => ctl.abort();
	}, [
		pdf.subject_id,
		retry,
		book,
		choose
	]);
	import_react.useEffect(() => {
		if (!book) return;
		const ctl = new AbortController(), signal = ctl.signal;
		read("?dock=" + pdf.id + "&book=" + book, signal).then((data) => {
			if (!signal.aborted) setLinks({
				book,
				map: new Map(data.links.map((x) => [x.id, x.section]))
			});
		}).catch(() => {
			if (!signal.aborted) fail(true);
		});
		return () => ctl.abort();
	}, [
		pdf.id,
		book,
		retry
	]);
	const current = follow ? page : 0;
	const rows = import_react.useMemo(() => {
		const items = [], term = q.trim().toLocaleLowerCase("pt-BR");
		for (const m of ordered) {
			if (m.kind !== "highlight" || current && m.page !== current) continue;
			const extra = (a.operations[m.id]?.restore ?? a.linked[m.id])?.find((x) => x.book === book);
			const section = (book && links?.book === book ? links.map.get(m.id) : void 0) ?? extra?.section;
			if (book && section === void 0 && a.operations[m.id]?.book !== book) continue;
			if (term && !(m.quote + " " + (section || "") + " " + (m.comment || "")).toLocaleLowerCase("pt-BR").includes(term)) continue;
			items.push({
				comment: m.comment,
				id: m.id,
				quote: m.quote,
				color: m.color,
				revision: m.revision,
				page: m.page,
				section: section || null,
				pdf_id: pdf.id,
				title: pdf.title
			});
		}
		return items;
	}, [
		ordered,
		links,
		book,
		current,
		q,
		pdf,
		a.linked,
		a.operations
	]);
	const reviewing = mode === "Revisão", ready = a.loaded && (!book || links?.book === book);
	const paged = mode === "Resumo" && prefs.paged;
	const paragraphs = import_react.useMemo(() => mode === "Resumo" ? composePassages(paged ? rows : rows.slice(0, limit)) : [], [
		rows,
		mode,
		paged,
		limit
	]);
	const pages = Math.max(1, Math.ceil(paragraphs.length / 3)), here = Math.min(sheet, pages - 1);
	const shown = paged ? paragraphs.slice(here * 3, here * 3 + 3) : paragraphs;
	const byId = import_react.useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
	function goSheet(index) {
		turn(index);
		if (body.current) {
			body.current.scrollTop = 0;
			if (body.current.parentElement) body.current.parentElement.scrollTop = 0;
		}
	}
	const scope = JSON.stringify([
		book,
		q,
		mode,
		current
	]);
	const prev = import_react.useRef(scope);
	import_react.useLayoutEffect(() => {
		if (prev.current === scope) return;
		prev.current = scope;
		turn(0);
		more(40);
		pick("");
		activate("");
		if (body.current) {
			body.current.scrollTop = 0;
			if (body.current.parentElement) body.current.parentElement.scrollTop = 0;
		}
	}, [scope]);
	import_react.useLayoutEffect(() => {
		const node = body.current, outer = node?.parentElement;
		if (!ready || !node || !outer || reviewing) return;
		const scroll = getComputedStyle(node).overflowY === "visible" ? outer : node;
		if (!restored.current) {
			restored.current = true;
			const saved = settings(storage + ":scroll");
			if (saved.scope === scope && Number.isFinite(saved.top)) scroll.scrollTop = saved.top;
		}
		let timer = 0;
		const save = () => {
			if (scroll.clientHeight) remember(storage + ":scroll", {
				scope,
				top: scroll.scrollTop
			});
		};
		const change = () => {
			clearTimeout(timer);
			timer = window.setTimeout(save, 180);
		};
		scroll.addEventListener("scroll", change);
		window.addEventListener("pagehide", save);
		return () => {
			clearTimeout(timer);
			save();
			scroll.removeEventListener("scroll", change);
			window.removeEventListener("pagehide", save);
		};
	}, [
		storage,
		scope,
		ready,
		reviewing
	]);
	import_react.useEffect(() => {
		const end = edge.current;
		if (paged || !end || !ready || reviewing || limit >= rows.length || typeof IntersectionObserver === "undefined") return;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((e) => e.isIntersecting)) {
				observer.disconnect();
				more((n) => Math.min(n + 40, 2e3));
			}
		}, { rootMargin: "0px 0px 240px 0px" });
		observer.observe(end);
		return () => observer.disconnect();
	}, [
		paged,
		ready,
		reviewing,
		limit,
		rows.length,
		scope
	]);
	import_react.useLayoutEffect(() => {
		if (!target || target === handled.current || !ready || locked || dialog) return;
		if (!target.tap && (reviewing || !follow)) {
			handled.current = target;
			return;
		}
		if (target.tap && (reviewing || q)) {
			setMode("Grifos");
			search("");
			return;
		}
		if (target.tap && current && ordered.some((m) => m.id === target.id && m.page !== current)) {
			sync(false);
			return;
		}
		const at = rows.findIndex((r) => r.id === target.id);
		if (at < 0 && !target.tap) {
			handled.current = target;
			return;
		}
		if (paged && at >= 0) turn(Math.floor(paragraphs.findIndex((p) => p.sources.some((r) => r.id === target.id)) / 3));
		if (!paged && at >= limit) {
			more(40 * Math.ceil((at + 1) / 40));
			return;
		}
		handled.current = target;
		activate(target.id);
		pending.current = target.id;
	}, [
		target,
		ready,
		locked,
		reviewing,
		follow,
		current,
		ordered,
		rows,
		limit,
		q,
		sync,
		paged,
		paragraphs,
		dialog
	]);
	import_react.useLayoutEffect(() => {
		if (!pending.current || pending.current !== active || !body.current) return;
		const row = body.current.querySelector("[data-active=\"true\"]");
		if (!row) return;
		pending.current = "";
		const node = body.current, scroll = getComputedStyle(node).overflowY === "visible" ? node.parentElement : node;
		const box = row.getBoundingClientRect(), view = scroll.getBoundingClientRect();
		if (box.top < view.top || box.bottom > view.bottom) scroll.scrollTop += box.top - view.top - Math.max(0, (view.height - box.height) / 2);
	});
	const outside = active && book && !rows.some((r) => r.id === active) ? ordered.find((m) => m.id === active) : null;
	const chosen = palette ? ordered.find((m) => m.id === palette) : void 0;
	function paint(color) {
		if (chosen && chosen.kind === "highlight" && !a.operations[chosen.id] && color !== chosen.color) a.save({
			...annotationPayload(chosen),
			color
		});
		pick("");
	}
	const visible = rows.slice(0, limit);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "side-book",
		"aria-label": "Caderno deste PDF",
		ref: escapeRef((node) => {
			if (dialog || locked || node.closest("[data-double=true]")) return false;
			if (palette) pick("");
			else if (reviewing) setMode("Grifos");
			else close();
		}),
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sb-head",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
						disabled: reviewing,
						value: book,
						"aria-label": "Caderno de destino dos novos grifos",
						onChange: (e) => choose(e.target.value),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "",
							children: "Todos os grifos deste PDF"
						}), books.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: b.id,
							children: b.name
						}, b.id))]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: locked,
						title: "Opções do caderno",
						"aria-label": "Opções do caderno",
						onClick: () => show("more"),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Ellipsis, { size: 19 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: locked,
						title: "Minimizar caderno",
						"aria-label": "Minimizar caderno",
						onClick: minimize,
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Minus, { size: 18 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: locked,
						"aria-label": "Fechar caderno",
						onClick: close,
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 18 })
					})
				]
			}),
			original && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "sb-return",
				disabled: locked,
				onClick: () => consult(original.id),
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { size: 16 }),
					"Voltar a ",
					original.title
				]
			}),
			dialog === "more" && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Opções do caderno",
				onClose: dismiss,
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "sb-actions",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => show("create"),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 18 }), "Novo caderno"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => show("others"),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(NotebookPen, { size: 18 }), "Grifos de outros PDFs"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => show("files"),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Files, { size: 18 }), "Consultar outro PDF"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => {
								dismiss();
								flip();
							},
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeftRight, { size: 18 }), reverse ? "Restaurar ordem dos painéis" : "Inverter painéis"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => {
								dismiss();
								focus();
							},
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Maximize2, { size: 18 }), "Modo imersivo duplo"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => show("appearance"),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Type, { size: 18 }), "Aparência do resumo"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							onClick: () => {
								dismiss();
								full();
							},
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 18 }), "Abrir Cadernos em página inteira"]
						})
					]
				})
			}),
			dialog === "others" && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Grifos de outros PDFs",
				description: books.find((b) => b.id === book)?.name || "Da mesma disciplina",
				onClose: dismiss,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(OtherMarks, {
					pdf,
					book,
					select: (r) => {
						dismiss();
						consult(r.pdf_id, r);
					}
				})
			}),
			dialog === "files" && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: preview?.title || "Consultar outro PDF",
				wide: !!preview,
				onClose: dismiss,
				children: preview ? /* @__PURE__ */ import_jsx_runtime.jsx(PdfConsult, {
					file: preview,
					back: () => viewFile(void 0),
					replace: () => {
						dismiss();
						consult(preview.id);
					}
				}, preview.id) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "sb-actions",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						"aria-label": "Buscar na biblioteca",
						type: "search",
						placeholder: "Buscar em todos os PDFs",
						value: fileQuery,
						onChange: (e) => filterFiles(e.target.value)
					}), matches.length ? matches.map((d) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						onClick: () => viewFile(d),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 17 }),
							d.title,
							" · p. ",
							d.current_page
						]
					}, d.id)) : /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Nenhum outro PDF encontrado." })]
				})
			}),
			dialog === "appearance" && /* @__PURE__ */ import_jsx_runtime.jsx(ReadingOptions, {
				value: prefs,
				set: appearance,
				close: dismiss
			}),
			dialog === "create" && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Novo caderno",
				description: "Será criado na mesma disciplina do PDF e selecionado para os próximos grifos.",
				onClose: dismiss,
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					className: "sb-form",
					onSubmit: (e) => {
						e.preventDefault();
						create();
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Nome do caderno", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							"data-dialog-focus": true,
							required: true,
							maxLength: 100,
							value: name,
							disabled: working,
							onChange: (e) => rename(e.target.value)
						})] }),
						problem && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							children: problem
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							disabled: working || !name.trim(),
							children: working ? "Criando…" : "Criar e selecionar"
						})
					]
				})
			}),
			dialog === "note" && note && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Minha nota",
				description: "A nota acompanha este grifo nos cadernos. Apague o texto e salve para removê-la.",
				onClose: dismiss,
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					className: "sb-form",
					onSubmit: (e) => {
						e.preventDefault();
						saveNote();
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: note.quote }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Nota após o grifo", /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							"data-dialog-focus": true,
							rows: 6,
							maxLength: 2500,
							value: draft,
							onChange: (e) => write(e.target.value)
						})] }),
						problem && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							children: problem
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							disabled: draft.trim() === (note.comment || ""),
							children: draft.trim() ? "Salvar nota" : "Remover nota"
						})
					]
				})
			}),
			book && !reviewing && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Novos grifos serão salvos neste caderno." }),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "sb-modes",
				children: [
					"Grifos",
					"Resumo",
					"Revisão"
				].map((m) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"aria-pressed": m === mode,
					disabled: locked || m === "Revisão" && (!ready || !rows.length || rows.some((r) => a.operations[r.id])),
					onClick: () => {
						if (m === "Revisão" && !reviewing) start(rows.map((r) => r.id));
						setMode(m);
					},
					children: m
				}, m))
			}),
			!reviewing && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sb-search",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, { size: 16 }), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "search",
						"aria-label": "Buscar nos grifos",
						placeholder: "Buscar grifos",
						value: q,
						onChange: (e) => search(e.target.value)
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						title: "Mostrar apenas a página atual",
						"aria-pressed": follow,
						onClick: () => sync(!follow),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Link2, { size: 16 }), follow ? "P. " + page : "Seguir"]
					}),
					mode === "Resumo" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						title: "Aparência do resumo",
						"aria-label": "Aparência do resumo",
						onClick: () => show("appearance"),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Type, { size: 17 })
					}),
					mode === "Resumo" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						"aria-pressed": prefs.justify,
						title: "Justificar texto",
						"aria-label": "Justificar texto",
						onClick: () => appearance({
							...prefs,
							justify: !prefs.justify
						}),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(AlignJustify, { size: 17 })
					})
				]
			}),
			syncFailed && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
				role: "status",
				children: "Aparência salva apenas neste dispositivo."
			}),
			failed && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
				role: "alert",
				children: ["Falha ao consultar cadernos. ", /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => reload((x) => x + 1),
					children: "Tentar de novo"
				})]
			}),
			chosen?.kind === "highlight" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sb-colors",
				children: [
					[.../* @__PURE__ */ new Set([
						...colors,
						...DEFAULT_PDF_FAVORITES,
						chosen.color
					])].map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: !!a.operations[chosen.id],
						"aria-label": pdfColorStyle(c).label,
						"aria-pressed": chosen.color === c,
						onClick: () => paint(c),
						children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { style: { background: pdfColorStyle(c).fill } })
					}, c)),
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "color",
						"aria-label": "Cor personalizada",
						defaultValue: pdfColorStyle(chosen.color).fill
					}, chosen.id),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: (e) => {
							const c = e.currentTarget.parentElement?.querySelector("input")?.value;
							if (c) paint(c);
						},
						children: "Aplicar"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						"aria-label": "Fechar cores",
						onClick: () => pick(""),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 16 })
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				ref: body,
				className: "sb-body",
				children: [
					!reviewing && outside?.kind === "highlight" && /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
						className: "sb-row",
						"data-active": "true",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							className: "sb-mark",
							onClick: () => open(outside.id),
							style: { borderInlineStartColor: pdfColorStyle(outside.color).fill },
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
								"Página ",
								outside.page,
								" · Fora deste caderno"
							] }), outside.quote]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							onClick: () => activate(""),
							"aria-label": "Fechar trecho",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 16 })
						})]
					}),
					reviewing ? /* @__PURE__ */ import_jsx_runtime.jsx(NotebookReview, {
						compact: true,
						query: "reader:" + pdf.id + ":" + book,
						selected: session,
						hard: false,
						lockReview: lock,
						patches: Object.fromEntries(ordered.map((r) => [r.id, r])),
						exit: () => setMode("Grifos"),
						open: (r) => open(r.id),
						act: (_, r) => card(r.id),
						palette: (r) => pick(r.id)
					}) : !ready ? a.loadError ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						role: "alert",
						children: a.loadError
					}) : !failed ? /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { label: "Carregando grifos" }) : null : !rows.length ? /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: q ? "Nenhum trecho encontrado." : follow ? "Nenhum grifo nesta página." : book ? "Grife um trecho do PDF para começar este caderno." : "Os grifos deste PDF aparecerão aqui." }) : mode === "Resumo" ? /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
						className: "sb-summary",
						"data-paper": prefs.theme,
						style: {
							maxWidth: prefs.width,
							marginInline: "auto"
						},
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: pdf.title }),
							/* @__PURE__ */ import_jsx_runtime.jsx(BookWindow, {
								items: shown,
								active: (p) => p.sources.some((r) => r.id === active),
								estimate: 245,
								render: (p, i) => {
									const first = p.sources[0], prev = shown[i - 1]?.sources[0];
									return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										"data-active": p.sources.some((r) => r.id === active),
										children: [
											first.section && first.section !== prev?.section && /* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: first.section }),
											/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												lang: "pt-BR",
												style: {
													fontFamily: prefs.font,
													fontSize: prefs.size,
													lineHeight: prefs.line,
													textAlign: prefs.justify ? "justify" : "left"
												},
												children: p.parts.map((part, j) => {
													const row = byId.get(p.sources[j].id), key = cue(part.text).key || part.text.split(" ").slice(0, 4).join(" "), at = part.text.indexOf(key);
													return /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
														j ? " " : "",
														/* @__PURE__ */ import_jsx_runtime.jsx("em", { children: part.connector }),
														prefs.colors && at >= 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
															part.text.slice(0, at),
															/* @__PURE__ */ import_jsx_runtime.jsx("mark", {
																style: {
																	color: "inherit",
																	background: "color-mix(in srgb," + pdfColorStyle(row.color).fill + " 30%, transparent)"
																},
																children: key
															}),
															part.text.slice(at + key.length)
														] }) : part.text
													] }, j);
												})
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Originais · ", p.sources.length] }), p.sources.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												onClick: () => open(r.id),
												children: [
													r.quote,
													" · p. ",
													r.page
												]
											}, r.id))] }),
											p.sources.map((r) => byId.get(r.id)).filter((r) => r.comment).map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												className: "sb-comment",
												onClick: () => annotate(r),
												children: ["Minha nota · ", r.comment]
											}, r.id))
										]
									}, first.id);
								}
							}),
							prefs.margin && shown.some((p) => cue(passageText(p)).key) && /* @__PURE__ */ import_jsx_runtime.jsxs("aside", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: "Para lembrar" }), shown.filter((p) => cue(passageText(p)).key).slice(0, 6).map((p) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								onClick: () => open(p.sources[0].id),
								children: [
									cue(passageText(p)).key,
									" · p. ",
									p.sources[0].page
								]
							}, p.sources[0].id))] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: "Fontes" }),
							[...new Map(shown.flatMap((p) => p.sources.map((r) => [r.page, r]))).values()].map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								onClick: () => {
									activate(r.id);
									open(r.id);
								},
								children: ["P. ", r.page]
							}, r.id)),
							paged && pages > 1 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "sb-pages",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										disabled: !here,
										onClick: () => goSheet(here - 1),
										children: "Anterior"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
										here + 1,
										" / ",
										pages
									] }),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										disabled: here + 1 === pages,
										onClick: () => goSheet(here + 1),
										children: "Próxima"
									})
								]
							})
						]
					}) : /* @__PURE__ */ import_jsx_runtime.jsx(BookWindow, {
						items: visible,
						active: (r) => r.id === active,
						render: (r) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
							className: "sb-row",
							"data-active": r.id === active,
							"data-current": r.page === page,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									className: "sb-mark",
									onClick: () => {
										activate(r.id);
										open(r.id);
									},
									style: { borderInlineStartColor: pdfColorStyle(r.color).fill },
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
										"Página ",
										r.page,
										r.section ? " · " + r.section : "",
										a.operations[r.id] ? a.operations[r.id].error ? " · Não salvo" : " · Salvando…" : ""
									] }), r.quote]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "sb-item-actions",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										disabled: !!a.operations[r.id],
										"aria-label": r.comment ? "Editar nota" : "Adicionar nota",
										title: "Minha nota",
										onClick: () => annotate(r),
										children: /* @__PURE__ */ import_jsx_runtime.jsx(NotebookPen, { size: 17 })
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										title: "Alterar cor",
										"aria-label": "Alterar cor do grifo da página " + r.page,
										disabled: !!a.operations[r.id],
										"aria-pressed": palette === r.id,
										onClick: () => pick(palette === r.id ? "" : r.id),
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Palette, { size: 17 })
									})]
								}),
								r.comment && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									className: "sb-comment",
									disabled: !!a.operations[r.id],
									onClick: () => annotate(r),
									children: ["Minha nota · ", r.comment]
								})
							]
						}, r.id)
					}),
					!paged && !reviewing && ready && rows.length > limit && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						ref: edge,
						className: "sb-edge",
						children: typeof IntersectionObserver === "undefined" ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							onClick: () => more(limit + 40),
							children: "Mostrar mais"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Carregando grifos…" })
					})
				]
			})
		]
	});
}
function OtherMarks({ pdf, book, select }) {
	const [term, search] = import_react.useState(""), [offset, move] = import_react.useState(0);
	const [data, show] = import_react.useState(), [failed, fail] = import_react.useState(false);
	import_react.useEffect(() => {
		const ctl = new AbortController();
		show(void 0);
		fail(false);
		const timer = setTimeout(() => {
			read("?" + new URLSearchParams({
				subject: pdf.subject_id || "",
				book,
				exclude: pdf.id,
				q: term,
				offset: String(offset)
			}), ctl.signal).then((d) => {
				if (!ctl.signal.aborted) show(d);
			}).catch(() => {
				if (!ctl.signal.aborted) fail(true);
			});
		}, 180);
		return () => {
			clearTimeout(timer);
			ctl.abort();
		};
	}, [
		pdf.id,
		pdf.subject_id,
		book,
		term,
		offset
	]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "sb-actions",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("input", {
				type: "search",
				maxLength: 200,
				placeholder: "Trecho, PDF, nota ou seção",
				"aria-label": "Buscar grifos de outros PDFs",
				value: term,
				onChange: (e) => {
					search(e.target.value);
					move(0);
				}
			}),
			failed ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: "Não foi possível consultar os grifos."
			}) : !data ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: "Buscando…"
			}) : !data.rows.length ? /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Nenhum outro grifo encontrado." }) : data.rows.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
				style: {
					borderInlineStart: "3px solid " + pdfColorStyle(r.color).fill,
					paddingInlineStart: 12,
					overflowWrap: "anywhere"
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [
						r.title,
						" · p. ",
						r.page
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: r.quote }),
					r.comment && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: r.comment }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: () => select(r),
						children: "Abrir no trecho ↗"
					})
				]
			}, r.id)),
			offset > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: () => move(offset - 30),
				children: "Anteriores"
			}),
			data?.more && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: () => move(offset + 30),
				children: "Próximos"
			})
		]
	});
}
// components/estudapro/dock-divider.tsx
function DockDivider({ userId, book = false, reverse = false, onRatio }) {
	const ref = import_react.useRef(null);
	import_react.useLayoutEffect(() => {
		const handle = ref.current, dock = handle.parentElement, area = dock.parentElement;
		let drag;
		let mode = "", size = 0, min = 0, max = 0, total = 0, vertical = false, lastTap = 0;
		const key = () => "estudapro:dock:" + encodeURIComponent(userId) + ":" + mode + (book ? ":book" : "");
		function set(value) {
			size = Math.max(min, Math.min(max, Math.round(value)));
			dock.style.setProperty("--dock-" + mode, size + "px");
			handle.setAttribute("aria-valuenow", String(size));
			handle.setAttribute("aria-valuetext", Math.round(size / total * 100) + "%");
		}
		function save() {
			if (book && (mode === "height" || mode === "width")) onRatio?.(mode, size / total);
			try {
				localStorage.setItem(key(), String(size / total));
			} catch {}
		}
		const initial = () => vertical ? total * .45 : book ? total * (total < 1280 ? .35 : .4) : 350;
		function reset() {
			set(initial());
			save();
		}
		function measure() {
			const next = getComputedStyle(dock).getPropertyValue("--dock-mode").trim() || "width";
			vertical = next === "height";
			const length = vertical ? area.clientHeight : area.clientWidth;
			if (!length || next === mode && length === total) return;
			mode = next;
			total = length;
			drag = void 0;
			max = Math.floor(total * (mode === "width" ? .5 : .65));
			min = Math.min(max, vertical ? Math.ceil(Math.min(180, total * .32)) : 300);
			handle.setAttribute("aria-orientation", vertical ? "horizontal" : "vertical");
			handle.setAttribute("aria-valuemin", String(Math.ceil(min)));
			handle.setAttribute("aria-valuemax", String(max));
			let ratio = 0;
			try {
				ratio = Number(localStorage.getItem(key()));
			} catch {}
			set(ratio > 0 && ratio <= max / total + .001 ? ratio * total : initial());
		}
		const pos = (e) => vertical ? e.clientY : e.clientX;
		handle.onpointerdown = (e) => {
			if (e.button !== 0 || drag) return;
			handle.setPointerCapture(e.pointerId);
			drag = {
				id: e.pointerId,
				start: pos(e),
				size
			};
		};
		handle.onpointermove = (e) => {
			if (!drag || drag.id !== e.pointerId) return;
			const delta = (drag.start - pos(e)) * (reverse ? -1 : 1);
			if (Math.abs(delta) < 3 && size === drag.size) return;
			const value = drag.size + delta;
			const snap = [
				.25,
				1 / 3,
				.4,
				.5
			].find((r) => Math.abs(value - total * r) < 9);
			set(snap ? total * snap : value);
		};
		handle.onpointerup = (e) => {
			if (!drag || drag.id !== e.pointerId) return;
			if (Math.abs(pos(e) - drag.start) < 5 && size === drag.size) {
				if (lastTap && e.timeStamp - lastTap < 380) {
					reset();
					lastTap = 0;
				} else lastTap = e.timeStamp;
			} else {
				save();
				lastTap = 0;
			}
			drag = void 0;
		};
		handle.onlostpointercapture = () => {
			if (drag) set(drag.size);
			drag = void 0;
		};
		handle.onkeydown = (e) => {
			if (e.key === "Enter") reset();
			else if (e.key === "Home") set(min);
			else if (e.key === "End") set(max);
			else if (e.key === (vertical ? "ArrowUp" : "ArrowLeft")) set(size + (reverse ? -16 : 16));
			else if (e.key === (vertical ? "ArrowDown" : "ArrowRight")) set(size + (reverse ? 16 : -16));
			else return;
			e.preventDefault();
			e.stopPropagation();
			save();
		};
		const observer = new ResizeObserver(measure);
		observer.observe(area);
		observer.observe(dock);
		window.addEventListener("resize", measure);
		measure();
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, [
		userId,
		book,
		reverse,
		onRatio
	]);
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		ref,
		className: "dock-divider",
		role: "separator",
		"aria-keyshortcuts": "Home End Enter ArrowUp ArrowDown ArrowLeft ArrowRight",
		tabIndex: 0,
		"aria-label": "Redimensionar painel de estudo",
		title: "Arraste para ajustar · Toque duas vezes para restaurar"
	});
}
// components/estudapro/pdf-quick-actions.tsx
function QuickActions({ subject, read, act }) {
	const { enabled: tutorEnabled } = useTutorProfile("", 0);
	const [more, expand] = import_react.useState(false);
	const [books, setBooks] = import_react.useState();
	const [error, fail] = import_react.useState(false);
	import_react.useEffect(() => {
		if (!more) return;
		const controller = new AbortController();
		fetch("/api/notebooks", { signal: controller.signal }).then(async (r) => {
			if (!r.ok) throw Error();
			const data = await r.json();
			setBooks(data.books.filter((b) => b.subject_id === subject));
		}).catch(() => {
			if (!controller.signal.aborted) fail(true);
		});
		return () => controller.abort();
	}, [more, subject]);
	const items = read();
	const menu = useSelectionMenu(items.length > 0);
	if (!items.length) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "pdf-quick",
		role: "group",
		"aria-label": "Ações da seleção",
		ref: menu,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => act(read(), "mark"),
				children: "Grifar"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => act(read(), "line"),
				children: "Sublinhar"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => act(read(), "card"),
				children: "Flashcard"
			}),
			tutorEnabled && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => act(read(), "tutor"),
				children: "Tutor"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onMouseDown: (e) => e.preventDefault(),
				"aria-label": "Mais ações",
				"aria-expanded": more,
				onClick: () => expand(!more),
				children: "•••"
			}),
			more && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => act(read(), "copy"),
					children: "Copiar"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => act(read(), "note"),
					children: "Nota"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "Enviar ao caderno" }),
				books?.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => act(read(), "book", b.id),
					children: b.name
				}, b.id)),
				/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: error ? "Falha ao consultar cadernos." : !books ? "Buscando…" : !books.length ? "Crie um caderno desta disciplina em Cadernos." : "" })
			] })
		]
	});
}
// components/estudapro/use-tool-defaults.ts
var defaults = {
	highlight: "yellow",
	line: "purple",
	ink: "blue",
	text: "yellow",
	lineWidth: 2,
	inkWidth: 2,
	font: 16,
	eraser: 24
};
function useToolDefaults(user) {
	const key = "estudapro:tools:v1:" + user;
	const [values, set] = import_react.useState(() => {
		const initial = { ...defaults };
		try {
			const raw = JSON.parse(localStorage.getItem(key) || "{}");
			for (const k of [
				"highlight",
				"line",
				"ink",
				"text"
			]) {
				const color = pdfColorSchema.safeParse(raw[k]);
				if (color.success) initial[k] = color.data;
			}
			for (const k of ["inkWidth", "lineWidth"]) if (Number.isInteger(raw[k]) && raw[k] >= 1 && raw[k] <= 8) initial[k] = raw[k];
			if (Number.isInteger(raw.font) && raw.font >= 10 && raw.font <= 32) initial.font = raw.font;
			if ([
				12,
				24,
				40,
				64
			].includes(raw.eraser)) initial.eraser = raw.eraser;
		} catch {}
		return initial;
	});
	import_react.useEffect(() => {
		try {
			localStorage.setItem(key, JSON.stringify(values));
		} catch {}
	}, [values, key]);
	return {
		values,
		patch: (delta) => set((current) => ({
			...current,
			...delta
		}))
	};
}
// components/estudapro/use-pdf-palette.ts
var home = {
	x: .5,
	y: 0,
	vertical: false
};
var clamp = (n, max) => Math.max(0, Math.min(max, n));
function usePdfPalette(userId, close) {
	const key = "estudapro:palette:v1:" + userId;
	const bar = import_react.useRef(null), popup = import_react.useRef(null);
	const [place, set] = import_react.useState(() => {
		try {
			const p = JSON.parse(localStorage.getItem(key) || "null");
			if (Number.isFinite(p?.x) && Number.isFinite(p.y) && typeof p.vertical === "boolean") return p;
		} catch {}
		return home;
	});
	const drag = import_react.useRef(null);
	const suppress = import_react.useRef(false);
	function save(p) {
		set(p);
		close();
		try {
			localStorage.setItem(key, JSON.stringify(p));
		} catch {}
	}
	import_react.useLayoutEffect(() => {
		const el = bar.current, parent = el?.parentElement, menu = popup.current;
		if (!el || !parent) return;
		function align() {
			if (!el || !parent || !el.offsetWidth || drag.current?.moving) return;
			const w = parent.clientWidth, h = parent.clientHeight;
			const tracks = String(paletteTracks(place.vertical ? h : w));
			if (el.style.getPropertyValue("--tracks") !== tracks) el.style.setProperty("--tracks", tracks);
			if (el.dataset.single !== String(tracks === "9")) el.dataset.single = String(tracks === "9");
			const bw = el.offsetWidth, bh = el.offsetHeight;
			if (el.style.getPropertyValue("--reader-height") !== h + "px") el.style.setProperty("--reader-height", h + "px");
			const x = 6 + clamp(place.x * w - bw / 2 - 6, w - bw - 12), y = 6 + clamp(place.y * h - bh / 2 - 6, h - bh - 12);
			el.style.left = x + "px";
			el.style.top = y + "px";
			if (!menu) return;
			const content = menu.firstElementChild;
			if (!content) return;
			const mw = Math.min(w - 12, content.classList.contains("palette-quick") ? 330 : 336), mh = content.offsetHeight;
			const box = floatingPanel(w, h, x, y, bw, bh, mw, mh, place.vertical);
			menu.style.maxWidth = box.maxWidth + "px";
			menu.style.maxHeight = box.maxHeight + "px";
			menu.style.setProperty("--panel-width", box.maxWidth + "px");
			menu.style.left = box.left + "px";
			menu.style.top = box.top + "px";
		}
		align();
		const obs = new ResizeObserver(align);
		obs.observe(parent);
		obs.observe(el);
		if (menu?.firstElementChild) obs.observe(menu.firstElementChild);
		return () => obs.disconnect();
	});
	function finish(e) {
		const d = drag.current;
		if (!d || d.id !== e.pointerId) return;
		drag.current = null;
		if (!d.moving) return;
		const el = e.currentTarget, r = el.parentElement.getBoundingClientRect();
		delete el.dataset.dragging;
		delete el.dataset.edge;
		if (e.type !== "pointerup") {
			set({ ...place });
			return;
		}
		const w = el.offsetWidth, h = el.offsetHeight;
		const left = clamp(e.clientX - r.left - d.dx, r.width - w), top = clamp(e.clientY - r.top - d.dy, r.height - h);
		const center = {
			x: (left + w / 2) / r.width,
			y: (top + h / 2) / r.height
		};
		const dx = e.clientX - d.x, dy = e.clientY - d.y;
		const edge = paletteEdge(left, top, r.width - w, r.height - h, dx, dy);
		if (edge === "left" || edge === "right") save({
			vertical: true,
			x: edge === "left" ? 0 : 1,
			y: center.y
		});
		else if (edge) save({
			vertical: false,
			x: center.x,
			y: edge === "top" ? 0 : 1
		});
		else save({
			...center,
			vertical: place.vertical
		});
	}
	return {
		popup,
		vertical: place.vertical,
		reset: () => save(home),
		rotate: () => save({
			...place,
			vertical: !place.vertical
		}),
		handlers: {
			ref: bar,
			onPointerDown(e) {
				if (!e.isPrimary || e.button !== 0) return;
				suppress.current = false;
				(e.target.closest("button") ?? e.currentTarget).setPointerCapture(e.pointerId);
				const r = e.currentTarget.getBoundingClientRect();
				drag.current = {
					id: e.pointerId,
					x: e.clientX,
					y: e.clientY,
					dx: e.clientX - r.left,
					dy: e.clientY - r.top,
					moving: false
				};
			},
			onPointerMove(e) {
				const d = drag.current, el = e.currentTarget;
				if (!d || d.id !== e.pointerId || !e.buttons && e.pointerType === "mouse") return;
				if (!d.moving) {
					if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
					el.setPointerCapture(d.id);
					d.moving = true;
					suppress.current = true;
					el.dataset.dragging = "true";
					close();
				}
				const r = el.parentElement.getBoundingClientRect();
				const freeX = r.width - el.offsetWidth, freeY = r.height - el.offsetHeight;
				const left = clamp(e.clientX - r.left - d.dx, freeX), top = clamp(e.clientY - r.top - d.dy, freeY);
				const edge = paletteEdge(left, top, freeX, freeY, e.clientX - d.x, e.clientY - d.y);
				if (edge !== el.dataset.edge) {
					if (edge) el.dataset.edge = edge;
					else delete el.dataset.edge;
				}
				el.style.left = left + "px";
				el.style.top = top + "px";
			},
			onPointerUp: finish,
			onPointerCancel: finish,
			onLostPointerCapture(e) {
				if (e.target === e.currentTarget) finish(e);
			},
			onClickCapture(e) {
				if (suppress.current && e.detail) {
					e.preventDefault();
					e.stopPropagation();
					suppress.current = false;
				}
			},
			onKeyDown(e) {
				if (!e.altKey || !e.key.startsWith("Arrow")) return;
				e.preventDefault();
				if (e.key === "ArrowLeft" || e.key === "ArrowRight") save({
					vertical: true,
					x: e.key === "ArrowLeft" ? 0 : 1,
					y: .5
				});
				else save({
					vertical: false,
					x: .5,
					y: e.key === "ArrowUp" ? 0 : 1
				});
			}
		}
	};
}
// components/estudapro/pdf-outline.tsx
function PdfOutline({ pdf, onGo }) {
	const [items, S] = import_react.useState([]), [loading, L] = import_react.useState(true), [error, E] = import_react.useState(""), [retry, R] = import_react.useState(0);
	import_react.useEffect(() => {
		let live = true;
		L(true);
		E("");
		pdf.getOutline().then((items) => {
			if (live) S(items);
		}).catch(() => {
			if (live) E("Não foi possível carregar o sumário.");
		}).finally(() => {
			if (live) L(false);
		});
		return () => {
			live = false;
		};
	}, [pdf, retry]);
	async function go(item) {
		try {
			E("");
			const dest = typeof item.dest === "string" ? await pdf.getDestination(item.dest) : item.dest;
			if (!dest) {
				E("Este tópico não aponta para uma página interna.");
				return;
			}
			const ref = dest[0];
			const index = typeof ref === "number" ? ref : await pdf.getPageIndex(ref);
			if (index < 0 || index >= pdf.numPages) throw Error();
			onGo(index + 1);
		} catch {
			E("Não foi possível localizar a página deste tópico.");
		}
	}
	function tree(nodes) {
		return /* @__PURE__ */ import_jsx_runtime.jsx("ul", { children: nodes.map((item, i) => /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: item.items?.length ? /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: item.title }),
			item.dest && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "text-action",
				onClick: () => void go(item),
				children: ["Abrir início de ", item.title]
			}),
			tree(item.items)
		] }) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			className: "text-action",
			onClick: () => void go(item),
			children: item.title || "Sem título"
		}) }, i)) });
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "pdf-outline",
		children: [loading ? /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { label: "Carregando sumário" }) : items?.length ? tree(items) : /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Este PDF não possui sumário interno. Use a busca ou o número da página para navegar." }), error && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
			role: "alert",
			children: [
				error,
				" ",
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => R((n) => n + 1),
					children: "Tentar novamente"
				})
			]
		})]
	});
}
// lib/pdf-ink.ts
var EPS = 1e-9;
var interpolate = (a, b, t) => ({
	x: a.x + (b.x - a.x) * t,
	y: a.y + (b.y - a.y) * t
});
var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var rounded = (p) => ({
	x: Math.max(0, Math.min(1, Number(p.x.toFixed(6)))),
	y: Math.max(0, Math.min(1, Number(p.y.toFixed(6))))
});
function inkGesture(points, mode) {
	return (mode === "line" ? [points[0], points[points.length - 1]] : points).map(rounded);
}
function union(intervals) {
	const result = [];
	for (const interval of intervals.filter(([a, b]) => b - a > EPS).sort((a, b) => a[0] - b[0])) {
		const last = result[result.length - 1];
		if (last && interval[0] <= last[1] + EPS) last[1] = Math.max(last[1], interval[1]);
		else result.push([...interval]);
	}
	return result;
}
function circle(a, b, c, r) {
	const x = b.x - a.x, y = b.y - a.y, u = a.x - c.x, v = a.y - c.y, A = x * x + y * y;
	if (A < EPS) return u * u + v * v <= r * r ? [[0, 1]] : [];
	const B = 2 * (u * x + v * y), C = u * u + v * v - r * r, discriminant = B * B - 4 * A * C;
	if (discriminant < 0) return [];
	const root = Math.sqrt(Math.max(0, discriminant));
	return [[Math.max(0, (-B - root) / (2 * A)), Math.min(1, (-B + root) / (2 * A))]];
}
function capsule(a, b, c, d, r) {
	const length = distance(c, d), result = [...circle(a, b, c, r), ...circle(a, b, d, r)];
	if (length < EPS) return union(result);
	const ux = (d.x - c.x) / length, uy = (d.y - c.y) / length;
	const local = (p) => ({
		x: (p.x - c.x) * ux + (p.y - c.y) * uy,
		y: -(p.x - c.x) * uy + (p.y - c.y) * ux
	});
	const p = local(a), q = local(b);
	let low = 0, high = 1;
	for (const [start, delta, min, max] of [[
		p.x,
		q.x - p.x,
		0,
		length
	], [
		p.y,
		q.y - p.y,
		-r,
		r
	]]) {
		if (Math.abs(delta) < EPS) {
			if (start < min || start > max) return union(result);
			continue;
		}
		const first = (min - start) / delta, last = (max - start) / delta;
		low = Math.max(low, Math.min(first, last));
		high = Math.min(high, Math.max(first, last));
		if (high < low) return union(result);
	}
	result.push([low, high]);
	return union(result);
}
function screen(p, metric) {
	const rotated = rotatePoint(p, metric.rotation);
	return {
		x: rotated.x * metric.width,
		y: rotated.y * metric.height
	};
}
function eraseInk(ink, from, to, radius, mode, metric) {
	const c = screen(from, metric), d = screen(to, metric), r = radius + ink.width / 2, output = [];
	let touched = false;
	for (const path of inkPathsOf(ink)) {
		let current = [];
		const flush = () => {
			if (current.length >= 2) output.push(current);
			current = [];
		};
		for (let i = 1; i < path.length; i++) {
			const a = path[i - 1], b = path[i], sa = screen(a, metric), sb = screen(b, metric);
			const removed = Math.max(sa.x, sb.x) >= Math.min(c.x, d.x) - r && Math.min(sa.x, sb.x) <= Math.max(c.x, d.x) + r && Math.max(sa.y, sb.y) >= Math.min(c.y, d.y) - r && Math.min(sa.y, sb.y) <= Math.max(c.y, d.y) + r ? capsule(sa, sb, c, d, r) : [];
			if (removed.length) {
				touched = true;
				if (mode === "stroke") return null;
			}
			let start = 0;
			const keep = (low, high) => {
				if (high - low < EPS) return;
				const first = rounded(interpolate(a, b, low)), last = rounded(interpolate(a, b, high));
				if (distance(first, last) < 1e-7) return;
				if (current.length && distance(current[current.length - 1], first) > 1e-6) flush();
				if (!current.length) current.push(first);
				current.push(last);
			};
			for (const [low, high] of removed) {
				keep(start, low);
				flush();
				start = high;
			}
			keep(start, 1);
		}
		flush();
	}
	if (!touched) return ink;
	if (!output.length) return null;
	return {
		...ink,
		points: output[0],
		paths: output
	};
}
function hitsHighlight(rect, a, b, r, metric) {
	const box = rotateRect(rect, metric.rotation);
	const x = box.x * metric.width, y = box.y * metric.height;
	const right = x + box.width * metric.width, bottom = y + box.height * metric.height;
	if (Math.max(a.x, b.x) < x - r || Math.min(a.x, b.x) > right + r || Math.max(a.y, b.y) < y - r || Math.min(a.y, b.y) > bottom + r) return false;
	if (a.x >= x && a.x <= right && a.y >= y && a.y <= bottom) return true;
	const corners = [
		{
			x,
			y
		},
		{
			x: right,
			y
		},
		{
			x: right,
			y: bottom
		},
		{
			x,
			y: bottom
		}
	];
	return corners.some((corner, i) => capsule(corner, corners[(i + 1) % 4], a, b, r).length > 0);
}
function eraseInkSet(items, from, to, radius, mode, metric) {
	const inputs = [], removed = [];
	const start = screen(from, metric), end = screen(to, metric);
	for (const item of items) {
		if (item.kind === "highlight") {
			if (item.rects.some((rect) => hitsHighlight(rect, start, end, radius, metric))) removed.push(item.id);
			continue;
		}
		if (item.kind !== "ink") continue;
		const original = annotationPayload(item), next = eraseInk(original, from, to, radius, mode, metric);
		if (next === original) continue;
		if (next) inputs.push(next);
		else removed.push(item.id);
	}
	return {
		inputs,
		removed
	};
}
// lib/pdf-input.ts
/** Touch is navigation by default. Mouse remains available on computers. */
function canAnnotate(pointerType, mode) {
	return pointerType === "pen" || pointerType === "mouse" || pointerType === "touch" && mode === "all";
}
/** Explicit pan for annotation surfaces (touch-action:none before pointerdown).
* No promise of palm rejection: contacts before pen-down are indistinguishable.
* Any contact held while the pen writes is discarded until it is lifted.
*/
var PdfTouchPan = class {
	constructor() {
		this.contacts = /* @__PURE__ */ new Map();
		this.pen = null;
	}
	reset() {
		this.contacts.clear();
		this.pen = null;
	}
	penDown(id) {
		this.pen = id;
		this.contacts.clear();
	}
	penUp(id) {
		if (this.pen === id) this.pen = null;
	}
	down(event) {
		if (this.pen === null) this.contacts.set(event.pointerId, {
			x: event.clientX,
			y: event.clientY
		});
	}
	move(event) {
		const old = this.contacts.get(event.pointerId);
		if (!old || this.pen !== null) return null;
		this.contacts.set(event.pointerId, {
			x: event.clientX,
			y: event.clientY
		});
		if (this.contacts.size !== 1) return null;
		return {
			x: old.x - event.clientX,
			y: old.y - event.clientY
		};
	}
	up(id) {
		this.contacts.delete(id);
	}
};
function penShortcut(e) {
	if (e.pointerType !== "pen" || e.type === "pointercancel" || e.type === "pointerup") return "off";
	const barrel = (e.buttons & 2) !== 0, eraser = (e.buttons & 32) !== 0;
	if (!barrel && !eraser && !(e.type === "pointerdown" && (e.button === 2 || e.button === 5))) return "off";
	return (e.buttons & 1) !== 0 || e.pressure > 0 || eraser ? "erase" : "hover";
}
// components/estudapro/pdf-search-highlights.tsx
function PdfSearchHighlights({ root, focus, page, scale, rotation }) {
	const [rects, setRects] = import_react.useState([]), active = import_react.useRef(null);
	import_react.useEffect(() => {
		const host = root.current, layer = host?.querySelector(".textLayer");
		if (!host || !layer) return;
		const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT), positions = [];
		let text = "", node, previousParent = null;
		while (node = walker.nextNode()) {
			if (previousParent && previousParent !== node.parentNode && text && !text.endsWith(" ")) {
				text += " ";
				positions.push({
					node,
					offset: 0
				});
			}
			const value = node.textContent ?? "";
			for (let i = 0; i < value.length; i++) {
				const c = /\s/.test(value[i]) ? " " : value[i];
				if (c === " " && text.endsWith(" ")) continue;
				text += c;
				positions.push({
					node,
					offset: i
				});
			}
			previousParent = node.parentNode;
		}
		const needle = focus.query.trim().replace(/\s+/g, " ").toLowerCase(), lower = text.toLowerCase(), bounds = host.getBoundingClientRect(), found = [];
		if (!needle) {
			setRects([]);
			return;
		}
		let offset = 0, index, count = 0;
		while (count < 1e3 && (index = lower.indexOf(needle, offset)) >= 0) {
			const start = positions[index], end = positions[index + needle.length - 1];
			if (start && end) {
				const range = document.createRange();
				range.setStart(start.node, start.offset);
				range.setEnd(end.node, end.offset + 1);
				for (const rect of range.getClientRects()) if (rect.width > .5 && rect.height > .5) found.push({
					left: rect.left - bounds.left,
					top: rect.top - bounds.top,
					width: rect.width,
					height: rect.height,
					active: page === focus.page && count === focus.occurrence
				});
			}
			count++;
			offset = index + needle.length;
		}
		setRects(found);
	}, [
		root,
		focus,
		page,
		scale,
		rotation
	]);
	import_react.useEffect(() => {
		active.current?.scrollIntoView({
			block: "nearest",
			inline: "nearest",
			behavior: "instant"
		});
	}, [rects]);
	let first = true;
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "pdf-search-highlights",
		"aria-hidden": "true",
		children: rects.map((rect, i) => {
			const target = rect.active && first;
			if (target) first = false;
			return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				ref: target ? active : void 0,
				className: rect.active ? "current" : "",
				style: {
					left: rect.left,
					top: rect.top,
					width: rect.width,
					height: rect.height
				}
			}, i);
		})
	});
}
// components/estudapro/pdf-page.tsx
function PdfPage({ spotlight, searchFocus, pdf, engine, number, layout, rotation, tool, color, inkWidth, inkMode, eraserMode, eraserSize, inputMode, pixelLimit, renderQueue, annotations, pending, enabled, onSize, onRendered, onCreate, onEdit, onApply, onGesture, onPenEraser }) {
	const root = import_react.useRef(null), output = import_react.useRef(null), drawing = import_react.useRef(null), tap = import_react.useRef(null);
	const [ready, setReady] = import_react.useState(false), [error, setError] = import_react.useState(""), [attempt, setAttempt] = import_react.useState(0), [stroke, setStroke] = import_react.useState([]);
	const [preview, setPreview] = import_react.useState(null), [cursor, setCursor] = import_react.useState(null);
	const shortcut = import_react.useRef(null);
	const resetShortcut = import_react.useCallback(() => {
		if (shortcut.current !== null) {
			shortcut.current = null;
			onPenEraser(false);
			setCursor(null);
		}
	}, [onPenEraser]);
	import_react.useEffect(() => {
		const blur = () => {
			const id = shortcut.current;
			if (id === null) return;
			resetShortcut();
			cancelGesture();
			if (root.current?.hasPointerCapture(id)) root.current.releasePointerCapture(id);
		};
		window.addEventListener("blur", blur);
		return () => {
			window.removeEventListener("blur", blur);
			resetShortcut();
		};
	}, [resetShortcut, onGesture]);
	const cancelGesture = import_react.useCallback(() => {
		if (drawing.current) {
			drawing.current = null;
			onGesture(false);
		}
		tap.current = null;
		setStroke([]);
		setPreview(null);
		setCursor(null);
	}, [onGesture]);
	import_react.useEffect(() => {
		const controller = new AbortController();
		const host = output.current;
		let cancelled = false, renderTask, textLayer, canvas;
		setReady(false);
		setError("");
		onRendered(number, null);
		(async () => {
			const release = await renderQueue.acquire(controller.signal);
			if (!release) return;
			let page;
			try {
				page = await pdf.getPage(number);
				if (cancelled) return;
				const base = page.getViewport({ scale: 1 });
				onSize(number, {
					width: base.width,
					height: base.height
				});
				const viewport = page.getViewport({
					scale: layout.scale,
					rotation: (page.rotate + rotation) % 360
				});
				const ratio = canvasRatio(viewport.width, viewport.height, window.devicePixelRatio, pixelLimit);
				canvas = document.createElement("canvas");
				canvas.width = Math.max(1, Math.floor(viewport.width * ratio));
				canvas.height = Math.max(1, Math.floor(viewport.height * ratio));
				canvas.style.width = viewport.width + "px";
				canvas.style.height = viewport.height + "px";
				canvas.setAttribute("aria-hidden", "true");
				const layer = document.createElement("div");
				layer.className = "textLayer";
				layer.setAttribute("aria-hidden", "true");
				layer.style.setProperty("--total-scale-factor", String(viewport.scale * page.userUnit));
				layer.style.setProperty("--scale-round-x", "1px");
				layer.style.setProperty("--scale-round-y", "1px");
				renderTask = page.render({
					canvas,
					viewport,
					annotationMode: pdf.annotationStorage.size ? engine.AnnotationMode.ENABLE_STORAGE : engine.AnnotationMode.ENABLE,
					transform: ratio !== 1 ? [
						ratio,
						0,
						0,
						ratio,
						0,
						0
					] : void 0
				});
				const rendered = renderTask.promise;
				rendered.catch(() => {});
				const content = await page.getTextContent();
				if (cancelled) return;
				textLayer = new engine.TextLayer({
					textContentSource: content,
					container: layer,
					viewport
				});
				await Promise.all([rendered, textLayer.render()]);
				if (cancelled) return;
				host?.replaceChildren(canvas, layer);
				setReady(true);
				onRendered(number, content.items.map((item) => "str" in item ? item.str + ("hasEOL" in item && item.hasEOL ? "\n" : " ") : "").join(""));
			} catch (error) {
				if (!cancelled && !(error instanceof Error && error.name === "RenderingCancelledException")) setError("Não foi possível exibir esta página.");
			} finally {
				if (renderTask) await renderTask.promise.catch(() => {});
				try {
					page?.cleanup();
				} finally {
					if (cancelled && canvas) {
						canvas.width = 0;
						canvas.height = 0;
					}
					release();
				}
			}
		})();
		return () => {
			cancelled = true;
			controller.abort();
			renderTask?.cancel();
			textLayer?.cancel();
			host?.replaceChildren();
			if (canvas) {
				canvas.width = 0;
				canvas.height = 0;
			}
			onRendered(number, null);
		};
	}, [
		pdf,
		engine,
		number,
		layout.scale,
		rotation,
		pixelLimit,
		renderQueue,
		onSize,
		onRendered,
		attempt
	]);
	import_react.useEffect(() => {
		cancelGesture();
		return cancelGesture;
	}, [
		tool,
		rotation,
		layout.scale,
		inkMode,
		eraserMode,
		eraserSize,
		inputMode,
		cancelGesture
	]);
	function point(event) {
		const rect = root.current.getBoundingClientRect(), p = rotatePoint(clampPoint({
			x: (event.clientX - rect.left) / rect.width,
			y: (event.clientY - rect.top) / rect.height
		}), -rotation);
		return {
			x: Number(p.x.toFixed(6)),
			y: Number(p.y.toFixed(6))
		};
	}
	function erase(from, to) {
		const current = drawing.current;
		if (current?.kind !== "erase" || !current.working) return;
		const result = eraseInkSet(current.working.filter((item) => !pending[item.id]), from, to, eraserSize / 2, eraserMode, {
			width: layout.width,
			height: layout.height,
			rotation
		});
		const updated = new Map(result.inputs.map((input) => [input.id, input])), deleted = new Set(result.removed);
		current.working = current.working.filter((item) => !deleted.has(item.id)).map((item) => updated.has(item.id) ? {
			...item,
			...updated.get(item.id)
		} : item);
		setPreview(current.working);
	}
	function down(event) {
		if (!enabled || !ready || event.button !== 0 || !event.isPrimary || !canAnnotate(event.pointerType, inputMode) || drawing.current) return;
		if (tool === "text") {
			tap.current = {
				x: event.clientX,
				y: event.clientY,
				id: event.pointerId
			};
			return;
		}
		if (tool !== "ink" && tool !== "erase") return;
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		onGesture(true);
		const points = [point(event)];
		drawing.current = {
			kind: tool,
			id: event.pointerId,
			points,
			...tool === "erase" ? {
				original: annotations,
				working: annotations
			} : {}
		};
		if (tool === "erase") {
			setCursor(points[0]);
			erase(points[0], points[0]);
		} else setStroke(points);
	}
	function move(event) {
		if (!canAnnotate(event.pointerType, inputMode)) return;
		const next = point(event);
		if (tool === "erase") setCursor(next);
		const current = drawing.current;
		if (!current || current.id !== event.pointerId) return;
		const last = current.points[current.points.length - 1];
		if (current.kind === "erase") {
			erase(last, next);
			current.points = [next];
			return;
		}
		if (inkMode === "line") {
			current.points = [current.points[0], next];
			setStroke(current.points);
			return;
		}
		if (Math.hypot(next.x - last.x, next.y - last.y) < 8e-4) return;
		if (current.points.length >= 798) current.points = current.points.filter((_, i) => i % 2 === 0);
		current.points.push(next);
		setStroke([...current.points]);
	}
	function up(event) {
		if (tool === "text" && tap.current?.id === event.pointerId && enabled && ready) {
			const start = tap.current;
			tap.current = null;
			if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) {
				const p = point(event);
				onEdit({
					id: crypto.randomUUID(),
					kind: "text",
					page: number,
					color,
					text: "",
					font_size: 16,
					rect: fitRect({
						...p,
						width: .36,
						height: .13
					})
				});
			}
			return;
		}
		const current = drawing.current;
		if (!current || current.id !== event.pointerId) return;
		if (current.kind === "erase") erase(current.points[current.points.length - 1], point(event));
		finish(current, point(event));
		if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
	}
	function finish(current, last = current.points[current.points.length - 1]) {
		if (current.kind === "erase") {
			const next = new Map(current.working.map((item) => [item.id, item])), inputs = [], removed = [];
			for (const old of current.original) {
				const item = next.get(old.id);
				if (!item) removed.push(old.id);
				else if (item !== old) inputs.push(annotationPayload(item));
			}
			if (inputs.length || removed.length) onApply(inputs, removed);
		} else {
			const points = inkGesture([...current.points, last], inkMode);
			if (points.some((p) => Math.hypot(p.x - points[0].x, p.y - points[0].y) > .003)) onCreate({
				id: crypto.randomUUID(),
				kind: "ink",
				page: number,
				color,
				width: inkWidth,
				points
			});
		}
		drawing.current = null;
		setStroke([]);
		setPreview(null);
		onGesture(false);
	}
	function barrel(event) {
		if (!enabled || !ready || event.pointerType !== "pen" || !event.isPrimary) return;
		const state = penShortcut(event), id = event.pointerId, current = drawing.current;
		if (state === "off" && shortcut.current !== id) return;
		if (current && current.id !== id) return;
		if (state === "off" && event.type === "pointerdown" && !current) {
			resetShortcut();
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		if (event.type === "pointercancel") {
			cancelGesture();
			resetShortcut();
			return;
		}
		if (state === "off" || state === "hover") {
			if (current?.kind === "erase" && shortcut.current === id) {
				if (event.type === "pointerup") erase(current.points[current.points.length - 1], point(event));
				finish(current);
			}
			if (state === "off") {
				resetShortcut();
				if (event.currentTarget.hasPointerCapture(id)) event.currentTarget.releasePointerCapture(id);
				return;
			}
		}
		if (shortcut.current === null) {
			shortcut.current = id;
			onPenEraser(true);
			tap.current = null;
			if (current?.kind === "ink") finish(current);
			if (tool === "select" || tool === "highlight") window.getSelection()?.removeAllRanges();
		}
		const next = point(event);
		setCursor(next);
		if (state === "hover") return;
		if (!event.currentTarget.hasPointerCapture(id)) event.currentTarget.setPointerCapture(id);
		if (!drawing.current) {
			drawing.current = {
				kind: "erase",
				id,
				points: [next],
				original: annotations,
				working: annotations
			};
			onGesture(true);
		}
		const gesture = drawing.current;
		erase(gesture.points[gesture.points.length - 1], next);
		gesture.points = [next];
	}
	const visible = preview ?? annotations;
	const path = (points) => points.map((p) => {
		const v = rotatePoint(p, rotation);
		return `${v.x},${v.y}`;
	}).join(" ");
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: root,
		onPointerDownCapture: barrel,
		onPointerMoveCapture: barrel,
		onPointerUpCapture: barrel,
		onPointerCancelCapture: barrel,
		onPointerLeave: (e) => {
			if (shortcut.current === e.pointerId && !drawing.current) resetShortcut();
		},
		onLostPointerCapture: (e) => {
			if (e.target === e.currentTarget && shortcut.current === e.pointerId) {
				cancelGesture();
				resetShortcut();
			}
		},
		onContextMenuCapture: (e) => {
			if (shortcut.current !== null || e.nativeEvent.pointerType === "pen") e.preventDefault();
		},
		className: "pdf-page pdf-continuous-page " + (!ready ? "pdf-page-pending" : ""),
		"data-pdf-page": number,
		role: "group",
		"aria-label": "Página " + number,
		"aria-busy": !ready && !error,
		style: {
			top: layout.top,
			width: layout.width,
			height: layout.height
		},
		children: [
			ready && searchFocus && /* @__PURE__ */ import_jsx_runtime.jsx(PdfSearchHighlights, {
				root,
				focus: searchFocus,
				page: number,
				scale: layout.scale,
				rotation
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				ref: output,
				className: "pdf-page-render"
			}),
			ready && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
				className: "pdf-annotation-layer " + (enabled && (tool === "ink" || tool === "text" || tool === "erase") ? "pdf-tool-" + tool : ""),
				viewBox: "0 0 1 1",
				preserveAspectRatio: "none",
				"aria-hidden": "true",
				onPointerDown: down,
				onPointerMove: move,
				onPointerUp: up,
				onPointerCancel: (event) => {
					if (drawing.current?.id === event.pointerId || tap.current?.id === event.pointerId) cancelGesture();
				},
				onLostPointerCapture: (event) => {
					if (drawing.current?.id === event.pointerId && shortcut.current !== event.pointerId) cancelGesture();
				},
				onPointerLeave: () => {
					if (!drawing.current) setCursor(null);
				},
				children: [
					visible.map((annotation) => annotation.kind === "highlight" ? /* @__PURE__ */ import_jsx_runtime.jsx("g", {
						className: spotlight === annotation.id ? "mark-spotlight" : void 0,
						fill: pdfColorStyle(annotation.color).fill,
						opacity: .4,
						children: annotation.rects.map((rect, i) => /* @__PURE__ */ import_jsx_runtime.jsx("rect", { ...rotateRect(rect, rotation) }, i))
					}, annotation.id) : annotation.kind === "ink" ? /* @__PURE__ */ import_jsx_runtime.jsx("g", { children: inkPathsOf(annotation).map((points, i) => /* @__PURE__ */ import_jsx_runtime.jsx("polyline", {
						points: path(points),
						fill: "none",
						stroke: pdfColorStyle(annotation.color).ink,
						strokeWidth: annotation.width,
						strokeLinecap: "round",
						strokeLinejoin: "round",
						vectorEffect: "non-scaling-stroke"
					}, i)) }, annotation.id) : null),
					!!stroke.length && /* @__PURE__ */ import_jsx_runtime.jsx("polyline", {
						points: path(stroke),
						fill: "none",
						stroke: pdfColorStyle(color).ink,
						strokeWidth: inkWidth,
						strokeLinecap: "round",
						strokeLinejoin: "round",
						vectorEffect: "non-scaling-stroke"
					}),
					(tool === "erase" || shortcut.current !== null) && cursor && /* @__PURE__ */ import_jsx_runtime.jsx("ellipse", {
						cx: rotatePoint(cursor, rotation).x,
						cy: rotatePoint(cursor, rotation).y,
						rx: eraserSize / 2 / layout.width,
						ry: eraserSize / 2 / layout.height,
						fill: "#ffffff40",
						stroke: "#334155",
						strokeWidth: 1,
						vectorEffect: "non-scaling-stroke"
					})
				]
			}), annotations.map((annotation) => {
				if (annotation.kind !== "text") return null;
				const rect = rotateRect(annotation.rect, rotation), palette = pdfColorStyle(annotation.color);
				return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"data-text-id": annotation.id,
					className: "pdf-text-box",
					style: {
						left: rect.x * 100 + "%",
						top: rect.y * 100 + "%",
						width: rect.width * 100 + "%",
						height: rect.height * 100 + "%",
						fontSize: annotation.font_size * (rotation % 180 ? layout.height : layout.width) / 612,
						color: palette.ink,
						background: palette.paper,
						borderColor: palette.ink
					},
					disabled: !!pending[annotation.id] || !enabled,
					"aria-label": "Editar caixa de texto: " + annotation.text,
					onClick: () => onEdit(annotationPayload(annotation)),
					children: annotation.text
				}, annotation.id);
			})] }),
			!ready && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "pdf-page-placeholder",
				role: error ? "alert" : void 0,
				children: error ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: error }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					className: "text-action",
					onClick: () => setAttempt((n) => n + 1),
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(RefreshCw, { size: 16 }), "Tentar novamente"]
				})] }) : /* @__PURE__ */ import_jsx_runtime.jsx(Loading, {
					area: "page",
					label: `Preparando página ${number}`
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "pdf-page-number",
				"aria-hidden": "true",
				children: number
			})
		]
	});
}
// components/estudapro/use-pdf-input.ts
function usePdfInput(tool, mode) {
	const pan = import_react.useRef(new PdfTouchPan());
	const manual = mode === "pen" && [
		"ink",
		"erase",
		"text"
	].includes(tool);
	import_react.useEffect(() => {
		pan.current.reset();
		return () => pan.current.reset();
	}, [tool, mode]);
	function consume(event) {
		if (!manual || event.pointerType !== "touch") return false;
		event.preventDefault();
		event.stopPropagation();
		return true;
	}
	return {
		onPointerDownCapture(event) {
			if (event.pointerType === "pen") pan.current.penDown(event.pointerId);
			if (!consume(event)) return;
			pan.current.down(event);
			event.currentTarget.setPointerCapture(event.pointerId);
		},
		onPointerMoveCapture(event) {
			if (!consume(event)) return;
			const delta = pan.current.move(event);
			if (delta) event.currentTarget.scrollBy({
				left: delta.x,
				top: delta.y,
				behavior: "instant"
			});
		},
		onPointerUpCapture(event) {
			if (event.pointerType === "pen") pan.current.penUp(event.pointerId);
			if (!consume(event)) return;
			pan.current.up(event.pointerId);
			if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
		},
		onPointerCancelCapture(event) {
			pan.current.penUp(event.pointerId);
			pan.current.up(event.pointerId);
			consume(event);
		},
		onLostPointerCapture(event) {
			pan.current.penUp(event.pointerId);
			pan.current.up(event.pointerId);
		}
	};
}
// lib/pdf-text-selection.ts
/** UTF-16 offsets must never split accents or surrogate pairs. */
function characterStops(text) {
	const segmenter = new Intl.Segmenter("pt-BR", { granularity: "grapheme" });
	return [.../* @__PURE__ */ new Set([
		0,
		...Array.from(segmenter.segment(text), (s) => s.index),
		text.length
	])];
}
function wordBounds(text, offset) {
	const at = Math.max(0, Math.min(text.length - 1, offset));
	for (const m of text.matchAll(/[\p{L}\p{M}\p{N}]+(?:[-‐‑][\p{L}\p{M}\p{N}]+)+/gu)) if (at >= m.index && at < m.index + m[0].length) return [m.index, m.index + m[0].length];
	for (const part of new Intl.Segmenter("pt-BR", { granularity: "word" }).segment(text)) if (at >= part.index && at < part.index + part.segment.length) return [part.index, part.index + part.segment.length];
	return [0, 0];
}
/** Keep small vertical tremors on the current line, without delaying horizontal movement. */
function steadySelectionY(y, top, bottom, limit = 4) {
	const height = bottom - top;
	if (height <= 0) return y;
	const tolerance = Math.min(limit, height * .18);
	return y >= top - tolerance && y <= bottom + tolerance ? (top + bottom) / 2 : y;
}
function textPointAt(layer, x, y, previous) {
	if (previous && layer.contains(previous.node) && previous.node.isConnected) {
		const r = layer.ownerDocument.createRange(), stops = characterStops(previous.node.data);
		const start = [...stops].reverse().find((n) => n < previous.offset) ?? 0;
		const end = stops.find((n) => n > start) ?? previous.node.length;
		r.setStart(previous.node, start);
		r.setEnd(previous.node, end);
		const box = r.getBoundingClientRect();
		y = steadySelectionY(y, box.top, box.bottom);
	}
	const doc = layer.ownerDocument;
	const caret = doc.caretPositionFromPoint?.(x, y), range = !caret ? doc.caretRangeFromPoint?.(x, y) : null;
	const node = caret?.offsetNode ?? range?.startContainer, offset = caret?.offset ?? range?.startOffset;
	if (node?.nodeType === 3 && layer.contains(node) && offset !== void 0) return {
		node,
		offset
	};
	let nearest = null, best = 1e400;
	const walker = doc.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) {
		const n = walker.currentNode;
		if (!n.data.trim()) continue;
		const r = doc.createRange();
		r.selectNodeContents(n);
		const b = r.getBoundingClientRect();
		const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom), distance = dx * dx + dy * dy * 4;
		if (distance < best) {
			best = distance;
			nearest = n;
		}
	}
	if (!nearest || best > 2304) return null;
	const stops = characterStops(nearest.data), r = doc.createRange();
	let answer = 0;
	best = 1e400;
	for (let i = 0; i < stops.length - 1; i++) {
		r.setStart(nearest, stops[i]);
		r.setEnd(nearest, stops[i + 1]);
		const b = r.getBoundingClientRect();
		for (const [position, px] of [[stops[i], b.left], [stops[i + 1], b.right]]) {
			const d = (x - px) ** 2 + Math.max(b.top - y, 0, y - b.bottom) ** 2 * 4;
			if (d < best) {
				best = d;
				answer = position;
			}
		}
	}
	return {
		node: nearest,
		offset: answer
	};
}
function orderedRange(a, b) {
	const first = document.createRange(), last = document.createRange();
	first.setStart(a.node, a.offset);
	first.collapse(true);
	last.setStart(b.node, b.offset);
	last.collapse(true);
	const range = document.createRange(), forward = first.compareBoundaryPoints(Range.START_TO_START, last) <= 0;
	const start = forward ? a : b, end = forward ? b : a;
	range.setStart(start.node, start.offset);
	range.setEnd(end.node, end.offset);
	return range;
}
/** Intersect the native range with a text node, including element-node endpoints. */
function selectedNodeRange(selection, node) {
	const part = document.createRange();
	part.selectNodeContents(node);
	if (selection.compareBoundaryPoints(Range.END_TO_START, part) >= 0 || selection.compareBoundaryPoints(Range.START_TO_END, part) <= 0) return null;
	if (selection.compareBoundaryPoints(Range.START_TO_START, part) > 0) part.setStart(selection.startContainer, selection.startOffset);
	if (selection.compareBoundaryPoints(Range.END_TO_END, part) < 0) part.setEnd(selection.endContainer, selection.endOffset);
	return part.collapsed ? null : part;
}
function penRunAt(runs, x, y, previous) {
	if (previous) y = steadySelectionY(y, previous.top, previous.bottom, 8);
	let best = null, distance = 1e400;
	for (const run of runs) {
		if (y < run.top || y > run.bottom) continue;
		const dx = Math.max(0, run.left - x, x - run.right);
		if (dx > Math.min(6, (run.bottom - run.top) * .35)) continue;
		const score = dx + Math.abs(y - (run.top + run.bottom) / 2);
		if (score < distance) {
			distance = score;
			best = run;
		}
	}
	return best;
}
function penSelection(layer, viewport, rotation) {
	const angle = (rotation % 360 + 360) % 360;
	const local = (x, y, page) => {
		if (angle === 90) return [y - page.top, page.right - x];
		if (angle === 180) return [page.right - x, page.bottom - y];
		if (angle === 270) return [page.bottom - y, x - page.left];
		return [x - page.left, y - page.top];
	};
	const doc = layer.ownerDocument, range = doc.createRange(), walker = doc.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
	const page = layer.getBoundingClientRect();
	const runs = [];
	let previous;
	while (walker.nextNode()) {
		const node = walker.currentNode, text = node.data;
		if (!text.trim()) continue;
		const start = text.length - text.trimStart().length, end = text.trimEnd().length;
		range.setStart(node, start);
		range.setEnd(node, end);
		const b = range.getBoundingClientRect();
		if (!b.width || !b.height) continue;
		const [x1, y1] = local(b.left, b.top, page), [x2, y2] = local(b.right, b.bottom, page);
		runs.push({
			node,
			start,
			end,
			left: Math.min(x1, x2),
			right: Math.max(x1, x2),
			top: Math.min(y1, y2),
			bottom: Math.max(y1, y2)
		});
	}
	return (clientX, clientY) => {
		const bounds = layer.getBoundingClientRect();
		if (!layer.isConnected || bounds.width !== page.width || bounds.height !== page.height) return null;
		for (const b of [bounds, viewport.getBoundingClientRect()]) if (clientX < b.left || clientX > b.right || clientY < b.top || clientY > b.bottom) return null;
		const [x, y] = local(clientX, clientY, bounds);
		const run = penRunAt(runs, x, y, previous);
		if (!run || !layer.contains(run.node)) return null;
		previous = run;
		const stops = run.stops ??= characterStops(run.node.data.slice(run.start, run.end)).map((n) => n + run.start);
		const centers = run.centers ??= stops.slice(1).map((offset, i) => {
			range.setStart(run.node, stops[i]);
			range.setEnd(run.node, offset);
			const b = range.getBoundingClientRect();
			return local((b.left + b.right) / 2, (b.top + b.bottom) / 2, bounds)[0];
		});
		const reverse = centers[0] > centers[centers.length - 1];
		const index = centers.findIndex((center) => reverse ? x > center : x < center);
		return {
			node: run.node,
			offset: index < 0 ? run.end : stops[index]
		};
	};
}
function selectedWords(text) {
	return text.matchAll(/[^\s\u200b\u200e\u200f\u2060]+/gu);
}
function selectionGeometry(layer, selection, bounds, rotation) {
	const rects = [], text = [];
	const doc = layer.ownerDocument, word = doc.createRange(), walker = doc.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
	if (!selection.intersectsNode(layer) || !bounds.width || !bounds.height) return {
		quote: "",
		rects
	};
	while (walker.nextNode()) {
		const node = walker.currentNode;
		if (!selection.intersectsNode(node)) continue;
		const part = selectedNodeRange(selection, node);
		if (!part) continue;
		const value = part.toString();
		text.push(value);
		for (const match of selectedWords(value)) {
			const start = part.startOffset + match.index;
			word.setStart(node, start);
			word.setEnd(node, start + match[0].length);
			for (const rect of word.getClientRects()) {
				const left = Math.max(bounds.left, rect.left), right = Math.min(bounds.right, rect.right);
				const top = Math.max(bounds.top, rect.top), bottom = Math.min(bounds.bottom, rect.bottom);
				if (right - left < .5 || bottom - top < .5) continue;
				rects.push(rotateRect({
					x: (left - bounds.left) / bounds.width,
					y: (top - bounds.top) / bounds.height,
					width: (right - left) / bounds.width,
					height: (bottom - top) / bounds.height
				}, -rotation));
			}
		}
	}
	const aspect = rotation % 180 ? bounds.width / bounds.height : bounds.height / bounds.width;
	return {
		quote: text.join(" ").replace(/\s+/g, " ").trim(),
		rects: mergeTextRects(rects, aspect)
	};
}
// components/estudapro/pdf-selection-handles.tsx
function PdfSelectionHandles({ stage, active, layoutKey, rotation = 0 }) {
	const [grips, setGrips] = import_react.useState(null);
	const held = import_react.useRef(null), drag = import_react.useRef(null);
	import_react.useEffect(() => {
		const root = stage.current;
		if (!root || !active) {
			setGrips(null);
			held.current = null;
			return;
		}
		const lens = document.createElement("canvas");
		lens.width = 300;
		lens.height = 108;
		lens.className = "paper-lens";
		lens.setAttribute("aria-hidden", "true");
		function magnify(layer, x, y) {
			const source = layer.parentElement?.querySelector("canvas"), ctx = lens.getContext("2d");
			if (!source?.width || !ctx) return;
			const b = source.getBoundingClientRect(), stageBox = root.getBoundingClientRect();
			if (!b.width || !b.height) return;
			const scaleX = source.width / b.width, scaleY = source.height / b.height;
			ctx.fillStyle = "#fff";
			ctx.fillRect(0, 0, 300, 108);
			ctx.drawImage(source, (x - b.left - 42) * scaleX, (y - b.top - 15) * scaleY, 84 * scaleX, 30 * scaleY, 0, 0, 300, 108);
			ctx.fillStyle = "#2456e8";
			ctx.fillRect(149, 22, 2, 64);
			lens.style.left = Math.max(0, Math.min(stageBox.width - 150, x - stageBox.left - 75)) + root.scrollLeft + "px";
			lens.style.top = (y - stageBox.top < 90 ? y + 28 : y - 86) - stageBox.top + root.scrollTop + "px";
			if (!lens.isConnected) root.appendChild(lens);
		}
		let lastPointer = "", timer, pen = null;
		let mouse = null;
		let press = null, frame = 0;
		const clearTimer = () => {
			clearTimeout(timer);
			timer = void 0;
			press = null;
		};
		const update = () => {
			const selection = window.getSelection();
			if (!selection?.rangeCount || selection.isCollapsed) {
				if (!drag.current) {
					held.current = null;
					setGrips(null);
				}
				return;
			}
			const range = selection.getRangeAt(0);
			const layer = range.startContainer.parentElement?.closest(".textLayer");
			if (!layer || !root.contains(layer) || !root.contains(range.endContainer)) {
				held.current = null;
				setGrips(null);
				return;
			}
			held.current = range.cloneRange();
			const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
			if (!rects.length) {
				setGrips(null);
				return;
			}
			const box = root.getBoundingClientRect(), a = rects[0], b = rects[rects.length - 1];
			if (root.classList.contains("pdf-pen-preview") && layer.contains(range.endContainer)) {
				const bounds = (layer.closest("[data-pdf-page]") ?? layer).getBoundingClientRect();
				const { rects: marks } = selectionGeometry(layer, range, bounds, rotation);
				const gaps = marks.map((mark) => {
					const r = rotateRect(mark, rotation);
					return {
						left: bounds.left - box.left + root.scrollLeft + r.x * bounds.width,
						top: bounds.top - box.top + root.scrollTop + r.y * bounds.height,
						width: r.width * bounds.width,
						height: r.height * bounds.height
					};
				});
				const first = gaps[0], last = gaps[gaps.length - 1];
				if (!first) {
					setGrips(null);
					return;
				}
				setGrips({
					gaps,
					start: {
						x: first.left,
						y: first.top + first.height
					},
					end: {
						x: last.left + last.width,
						y: last.top + last.height
					}
				});
				return;
			}
			const gaps = [];
			const vertical = rotation % 180 !== 0;
			for (let i = 1; i < rects.length; i++) {
				const prev = rects[i - 1], next = rects[i];
				const [first, second] = (vertical ? prev.top <= next.top : prev.left <= next.left) ? [prev, next] : [next, prev];
				const gap = vertical ? second.top - first.bottom : second.left - first.right;
				const size = vertical ? Math.min(first.width, second.width) : Math.min(first.height, second.height);
				const overlap = vertical ? Math.min(first.right, second.right) - Math.max(first.left, second.left) : Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
				if (gap <= 0 || gap > size * .65 || overlap < size * .8) continue;
				gaps.push({
					left: (vertical ? Math.max(first.left, second.left) : first.right) - box.left + root.scrollLeft,
					top: (vertical ? first.bottom : Math.max(first.top, second.top)) - box.top + root.scrollTop,
					width: vertical ? overlap : gap,
					height: vertical ? gap : overlap
				});
			}
			setGrips({
				gaps,
				start: {
					x: a.left - box.left + root.scrollLeft,
					y: a.bottom - box.top + root.scrollTop
				},
				end: {
					x: b.right - box.left + root.scrollLeft,
					y: b.bottom - box.top + root.scrollTop
				}
			});
		};
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(update);
		};
		const show = (range) => {
			const s = window.getSelection();
			s?.removeAllRanges();
			s?.addRange(range);
			schedule();
		};
		const hover = (e) => {
			if (!pen) root.classList.toggle("pdf-pen-selecting", e.pointerType === "pen");
		};
		const down = (e) => {
			if (e.target.closest(".pdf-selection-grip") || !e.isPrimary || e.button !== 0) return;
			lastPointer = e.pointerType;
			if (pen && e.pointerType === "touch") return;
			clearTimer();
			const layer = e.target.closest(".textLayer");
			if (!layer) return;
			if (e.pointerType !== "pen" && !pen && root.classList.contains("pdf-pen-preview")) {
				root.classList.remove("pdf-pen-preview");
				schedule();
			}
			if (e.pointerType === "mouse" && !e.shiftKey && e.detail < 2) {
				const hit = penSelection(layer, root, rotation), point = hit(e.clientX, e.clientY);
				if (!point) {
					e.preventDefault();
					window.getSelection()?.removeAllRanges();
					return;
				}
				e.preventDefault();
				mouse = {
					id: e.pointerId,
					anchor: point,
					hit,
					layer
				};
				root.setPointerCapture(e.pointerId);
				show(orderedRange(point, point));
			} else if (e.pointerType === "pen") {
				e.preventDefault();
				const hit = penSelection(layer, root, rotation), point = hit(e.clientX, e.clientY);
				if (!point) return;
				root.classList.add("pdf-pen-preview");
				pen = {
					id: e.pointerId,
					anchor: point,
					layer,
					hit
				};
				layer.setPointerCapture(e.pointerId);
				show(orderedRange(point, point));
			} else if (e.pointerType === "touch") {
				press = {
					id: e.pointerId,
					x: e.clientX,
					y: e.clientY,
					layer
				};
				timer = setTimeout(() => {
					if (!press) return;
					const point = penSelection(layer, root, rotation)(press.x, press.y);
					if (!point) return;
					const [start, end] = wordBounds(point.node.data, point.offset);
					show(orderedRange({
						node: point.node,
						offset: start
					}, {
						node: point.node,
						offset: end
					}));
					press = null;
				}, 450);
			}
		};
		const move = (e) => {
			if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) clearTimer();
			if (mouse?.id === e.pointerId) {
				e.preventDefault();
				const box = root.getBoundingClientRect();
				if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return;
				const layer = Array.from(root.querySelectorAll(".textLayer")).find((layer) => {
					const r = layer.getBoundingClientRect();
					return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
				});
				if (!layer) return;
				if (layer !== mouse.layer) {
					mouse.layer = layer;
					mouse.hit = penSelection(layer, root, rotation);
				}
				const point = mouse.hit(e.clientX, e.clientY);
				if (point) show(orderedRange(mouse.anchor, point));
			}
			if (pen?.id === e.pointerId) {
				e.preventDefault();
				const point = pen.hit(e.clientX, e.clientY);
				if (point && pen.anchor.node.isConnected) {
					show(orderedRange(pen.anchor, point));
					magnify(pen.layer, e.clientX, e.clientY);
				} else lens.remove();
			}
		};
		const end = (e) => {
			clearTimer();
			if (mouse?.id === e.pointerId) {
				mouse = null;
				if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId);
			}
			if (pen?.id === e.pointerId) {
				const owner = pen.layer;
				lens.remove();
				pen = null;
				if (owner.hasPointerCapture(e.pointerId)) owner.releasePointerCapture(e.pointerId);
			}
		};
		const context = (e) => {
			if (lastPointer !== "mouse" && held.current && e.target.closest(".textLayer")) e.preventDefault();
		};
		const scroll = () => {
			clearTimer();
			schedule();
		};
		root.addEventListener("pointerover", hover);
		root.addEventListener("pointerdown", down);
		root.addEventListener("pointermove", move);
		root.addEventListener("pointerup", end);
		root.addEventListener("pointercancel", end);
		root.addEventListener("lostpointercapture", end);
		root.addEventListener("contextmenu", context);
		root.addEventListener("scroll", scroll);
		document.addEventListener("selectionchange", schedule);
		update();
		return () => {
			lens.remove();
			clearTimer();
			if (pen && pen.layer.hasPointerCapture(pen.id)) pen.layer.releasePointerCapture(pen.id);
			pen = null;
			if (mouse && root.hasPointerCapture(mouse.id)) root.releasePointerCapture(mouse.id);
			mouse = null;
			cancelAnimationFrame(frame);
			const selection = window.getSelection();
			if (selection?.anchorNode && root.contains(selection.anchorNode)) selection.removeAllRanges();
			root.classList.remove("pdf-pen-selecting", "pdf-pen-preview");
			root.removeEventListener("pointerover", hover);
			root.removeEventListener("pointerdown", down);
			root.removeEventListener("pointermove", move);
			root.removeEventListener("pointerup", end);
			root.removeEventListener("pointercancel", end);
			root.removeEventListener("lostpointercapture", end);
			root.removeEventListener("contextmenu", context);
			root.removeEventListener("scroll", scroll);
			document.removeEventListener("selectionchange", schedule);
			drag.current = null;
			held.current = null;
		};
	}, [
		active,
		stage,
		layoutKey,
		rotation
	]);
	function fixedPoint(end) {
		const r = held.current;
		if (!r) return null;
		const node = end === "start" ? r.endContainer : r.startContainer;
		return node.nodeType === 3 ? {
			node,
			offset: end === "start" ? r.endOffset : r.startOffset
		} : null;
	}
	function apply(point, fixed) {
		if (!point.node.isConnected || !fixed.node.isConnected) return;
		const range = orderedRange(point, fixed);
		if (range.collapsed) return;
		held.current = range;
		const s = window.getSelection();
		s?.removeAllRanges();
		s?.addRange(range);
	}
	if (!active || !grips) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [grips.gaps.map((gap, i) => /* @__PURE__ */ import_jsx_runtime.jsx("span", {
		"aria-hidden": "true",
		style: {
			...gap,
			position: "absolute",
			pointerEvents: "none",
			zIndex: 3,
			background: "rgb(45 101 223 / .35)"
		}
	}, i)), ["start", "end"].map((end) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
		type: "button",
		className: "pdf-selection-grip pdf-selection-" + end,
		style: {
			left: grips[end].x,
			top: grips[end].y
		},
		"aria-label": end === "start" ? "Ajustar início da seleção" : "Ajustar fim da seleção",
		title: "Arraste para ajustar; use as setas para mover um caractere",
		onPointerDown: (e) => {
			e.preventDefault();
			e.stopPropagation();
			const fixed = fixedPoint(end), r = held.current;
			if (!fixed || !r) return;
			const layer = (end === "start" ? r.startContainer : r.endContainer).parentElement?.closest(".textLayer");
			if (!layer) return;
			const box = e.currentTarget.getBoundingClientRect();
			if (e.pointerType === "pen") stage.current?.classList.add("pdf-pen-preview");
			drag.current = {
				id: e.pointerId,
				fixed,
				layer,
				hit: stage.current ? penSelection(layer, stage.current, rotation) : void 0,
				dx: e.clientX - (box.left + box.width / 2),
				dy: e.clientY - box.top + 4
			};
			e.currentTarget.setPointerCapture(e.pointerId);
		},
		onPointerMove: (e) => {
			const d = drag.current;
			if (!d || d.id !== e.pointerId) return;
			e.preventDefault();
			e.stopPropagation();
			const p = d.hit ? d.hit(e.clientX - d.dx, e.clientY - d.dy) : textPointAt(d.layer, e.clientX - d.dx, e.clientY - d.dy);
			if (p) apply(p, d.fixed);
		},
		onPointerUp: (e) => {
			if (drag.current?.id === e.pointerId) {
				drag.current = null;
				e.currentTarget.releasePointerCapture(e.pointerId);
			}
		},
		onPointerCancel: () => {
			drag.current = null;
		},
		onLostPointerCapture: () => {
			drag.current = null;
		},
		onKeyDown: (e) => {
			if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
			e.preventDefault();
			e.stopPropagation();
			const r = held.current, fixed = fixedPoint(end);
			if (!r || !fixed) return;
			const node = end === "start" ? r.startContainer : r.endContainer;
			if (node.nodeType !== 3) return;
			const offset = end === "start" ? r.startOffset : r.endOffset, stops = characterStops(node.data);
			const next = e.key === "ArrowLeft" ? [...stops].reverse().find((x) => x < offset) : stops.find((x) => x > offset);
			if (next !== void 0) apply({
				node,
				offset: next
			}, fixed);
		},
		children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { "aria-hidden": "true" })
	}, end))] });
}
// components/estudapro/pdf-continuous.tsx
function selectedText(root, rotation, color) {
	const selection = window.getSelection();
	if (!selection?.rangeCount || selection.isCollapsed) return [];
	const range = selection.getRangeAt(0), result = [];
	for (const page of root.querySelectorAll("[data-pdf-page]")) {
		const layer = page.querySelector(".textLayer");
		if (!layer) continue;
		const { quote, rects: merged } = selectionGeometry(layer, range, page.getBoundingClientRect(), rotation);
		if (merged.length && quote) {
			if (merged.length > 200 || quote.length > 4e3) throw new Error("Selecione um trecho menor para marcar (até 4.000 caracteres por página).");
			result.push({
				id: crypto.randomUUID(),
				kind: "highlight",
				page: Number(page.dataset.pdfPage),
				color,
				quote,
				rects: merged
			});
		}
	}
	return result;
}
var PdfContinuous = import_react.forwardRef(function PdfContinuous({ positionKey, resume, spotlight, searchFocus, pdf, engine, initialPage, initialY, zoom, rotation, tool, color, inkWidth, inkMode, eraserMode, eraserSize, inputMode, annotations, pending, enabled, onPage, onSelection, onCreate, onEdit, onError, onApply, onGesture, onPenEraser }, ref) {
	const renderQueue = import_react.useMemo(() => createRenderQueue(2), [pdf]);
	const inputHandlers = usePdfInput(tool, inputMode);
	const stage = import_react.useRef(null), selection = import_react.useRef([]), initialized = import_react.useRef(false), frame = import_react.useRef(0);
	const [sizes, setSizes] = import_react.useState({}), [fallback, setFallback] = import_react.useState({
		width: 612,
		height: 792
	});
	const [view, setView] = import_react.useState({
		top: 0,
		height: 700,
		width: 800
	}), [texts, setTexts] = import_react.useState({});
	const layout = import_react.useMemo(() => pdfLayout(pdf.numPages, sizes, fallback, view.width, zoom, rotation), [
		pdf.numPages,
		sizes,
		fallback,
		view.width,
		zoom,
		rotation
	]);
	const [saved] = import_react.useState(() => resume ? settings(positionKey) : {});
	const previous = import_react.useRef(null), layoutRef = import_react.useRef(layout);
	layoutRef.current = layout;
	const measure = import_react.useCallback(() => {
		const element = stage.current;
		if (!element) return;
		const css = getComputedStyle(element);
		setView({
			top: element.scrollTop,
			height: element.clientHeight,
			width: Math.max(160, element.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight))
		});
	}, []);
	import_react.useEffect(() => {
		const element = stage.current;
		if (!element) return;
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		measure();
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame.current);
		};
	}, [measure]);
	import_react.useEffect(() => {
		let alive = true;
		pdf.getPage(initialPage).then((page) => {
			if (!alive) return;
			const base = page.getViewport({ scale: 1 });
			const size = {
				width: base.width,
				height: base.height
			};
			setFallback(size);
			setSizes((all) => ({
				...all,
				[initialPage]: size
			}));
		}).catch(() => onError("Não foi possível preparar a página inicial."));
		return () => {
			alive = false;
		};
	}, [
		pdf,
		initialPage,
		onError
	]);
	import_react.useLayoutEffect(() => {
		const element = stage.current;
		if (!element) return;
		const old = previous.current;
		if (!initialized.current) {
			const start = layout.pages[Math.max(0, initialPage - 1)];
			if (start && saved.page === initialPage && Number.isFinite(saved.offset) && Math.abs(saved.offset) <= 1) {
				element.scrollTop = start.top + start.height * saved.offset;
				if (Number.isFinite(saved.left)) element.scrollLeft = element.scrollWidth * saved.left;
			} else element.scrollTop = start ? start.top + Math.max(0, (initialY ?? 0) * start.height - element.clientHeight * .35) : 0;
			initialized.current = true;
		} else if (old && old !== layout) {
			const index = pageAtOffset(old.pages, element.scrollTop), fraction = (element.scrollTop - old.pages[index].top) / old.pages[index].height;
			element.scrollTop = layout.pages[index].top + fraction * layout.pages[index].height;
		}
		previous.current = layout;
		measure();
	}, [
		layout,
		initialPage,
		initialY,
		measure
	]);
	const onSize = import_react.useCallback((page, size) => setSizes((all) => all[page]?.width === size.width && all[page]?.height === size.height ? all : {
		...all,
		[page]: size
	}), []);
	const onRendered = import_react.useCallback((page, text) => setTexts((all) => {
		if (text === null) {
			if (!(page in all)) return all;
			const next = { ...all };
			delete next[page];
			return next;
		}
		return all[page] === text ? all : {
			...all,
			[page]: text
		};
	}), []);
	const centeredImport = import_react.useRef(false);
	import_react.useLayoutEffect(() => {
		const element = stage.current, start = layout.pages[initialPage - 1];
		if (initialY === void 0 || centeredImport.current || !element || !start || texts[initialPage] === void 0) return;
		centeredImport.current = true;
		element.scrollTop = start.top + Math.max(0, initialY * start.height - element.clientHeight * .35);
		measure();
	}, [
		texts,
		layout,
		initialPage,
		initialY,
		measure
	]);
	const active = view.top > 0 && view.top + view.height >= layout.height - 2 ? pdf.numPages : pageAtOffset(layout.pages, view.top + Math.min(view.height * .2, 140)) + 1;
	import_react.useEffect(() => {
		if (texts[active] !== void 0) onPage(active, texts[active]);
	}, [
		active,
		texts,
		onPage
	]);
	import_react.useLayoutEffect(() => {
		const el = stage.current;
		if (!el) return;
		let timer = 0;
		function save() {
			if (!el) return;
			const current = layoutRef.current, top = el.scrollTop;
			const page = top > 0 && top + el.clientHeight >= current.height - 2 ? pdf.numPages : pageAtOffset(current.pages, top + Math.min(el.clientHeight * .2, 140)) + 1;
			const box = current.pages[page - 1];
			if (box && box.height && el.scrollWidth) remember(positionKey, {
				page,
				offset: (top - box.top) / box.height,
				left: el.scrollLeft / el.scrollWidth
			});
		}
		const schedule = () => {
			clearTimeout(timer);
			timer = window.setTimeout(save, 240);
		};
		el.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("pagehide", save);
		return () => {
			clearTimeout(timer);
			save();
			el.removeEventListener("scroll", schedule);
			window.removeEventListener("pagehide", save);
		};
	}, [positionKey, pdf]);
	const go = import_react.useCallback((page, mark) => {
		const index = Math.max(0, Math.min(pdf.numPages - 1, page - 1));
		const el = stage.current, box = layoutRef.current.pages[index];
		if (el) el.scrollTo({
			top: box.top + (mark ? Math.max(0, box.height * mark.y - el.clientHeight * .23) : 0),
			left: mark && el.scrollWidth > el.clientWidth ? box.width * mark.x - el.clientWidth * .16 : el.scrollLeft
		});
		measure();
	}, [pdf.numPages, measure]);
	const capture = import_react.useCallback(() => {
		try {
			selection.current = stage.current ? selectedText(stage.current, rotation, color) : [];
			onSelection(selection.current.length > 0);
		} catch (error) {
			selection.current = [];
			onSelection(false);
			onError(error instanceof Error ? error.message : "Não foi possível selecionar o texto.");
		}
	}, [
		rotation,
		color,
		onSelection,
		onError
	]);
	import_react.useEffect(() => {
		let pending = 0;
		const changed = () => {
			cancelAnimationFrame(pending);
			pending = requestAnimationFrame(capture);
		};
		document.addEventListener("selectionchange", changed);
		return () => {
			cancelAnimationFrame(pending);
			document.removeEventListener("selectionchange", changed);
		};
	}, [capture]);
	import_react.useImperativeHandle(ref, () => ({
		go,
		read: () => selection.current
	}), [go]);
	const start = pageAtOffset(layout.pages, Math.max(0, view.top - 200)), end = Math.min(start + 11, pageAtOffset(layout.pages, view.top + view.height + 200));
	const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i + 1);
	const byPage = import_react.useMemo(() => {
		const map = /* @__PURE__ */ new Map();
		for (const item of annotations) map.set(item.page, [...map.get(item.page) ?? [], item]);
		return map;
	}, [annotations]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: stage,
		...inputHandlers,
		onCopy: (event) => {
			const current = window.getSelection();
			if (!current?.rangeCount || current.isCollapsed || !event.currentTarget.contains(current.getRangeAt(0).commonAncestorContainer)) return;
			try {
				const quote = selectedText(event.currentTarget, rotation, color).map((item) => item.kind === "highlight" ? item.quote : "").join("\n");
				if (quote) {
					event.clipboardData.setData("text/plain", quote);
					event.preventDefault();
				}
			} catch {}
		},
		className: "pdf-stage pdf-continuous pdf-input-" + inputMode + " pdf-active-" + tool,
		role: "region",
		tabIndex: 0,
		"aria-keyshortcuts": "PageUp PageDown ArrowLeft ArrowRight",
		"aria-label": "Leitura com rolagem vertical. Use Page Down e Page Up para rolar; setas esquerda e direita para trocar de página.",
		onScroll: () => {
			cancelAnimationFrame(frame.current);
			frame.current = requestAnimationFrame(measure);
		},
		onKeyDown: (event) => {
			if (event.target !== event.currentTarget || window.getSelection()?.toString()) return;
			if (event.key === "ArrowRight") {
				event.preventDefault();
				go(active + 1);
			} else if (event.key === "ArrowLeft") {
				event.preventDefault();
				go(active - 1);
			}
		},
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "pdf-pages",
			style: {
				width: layout.width,
				height: layout.height
			},
			children: pages.map((page) => /* @__PURE__ */ import_jsx_runtime.jsx(PdfPage, {
				spotlight,
				searchFocus,
				renderQueue,
				pixelLimit: canvasPixelLimit(pages.length),
				inputMode,
				pdf,
				engine,
				number: page,
				layout: layout.pages[page - 1],
				rotation,
				tool,
				color,
				inkWidth,
				inkMode,
				eraserMode,
				eraserSize,
				onApply,
				onGesture,
				onPenEraser,
				annotations: byPage.get(page) ?? [],
				pending,
				enabled,
				onSize,
				onRendered,
				onCreate,
				onEdit
			}, page))
		}), /* @__PURE__ */ import_jsx_runtime.jsx(PdfSelectionHandles, {
			rotation,
			stage,
			active: tool === "select" || tool === "highlight",
			layoutKey: zoom + ":" + rotation + ":" + view.width
		})]
	});
});
// lib/pdf-search.ts
var MAX_SEARCH_HITS = 1e3;
function searchPage(text, query, page, limit = MAX_SEARCH_HITS) {
	const source = text.replace(/\s+/g, " "), needle = query.trim().replace(/\s+/g, " ").toLowerCase();
	if (!needle) return [];
	const lower = source.toLowerCase(), hits = [];
	let offset = 0, index;
	while (hits.length < limit && (index = lower.indexOf(needle, offset)) !== -1) {
		hits.push({
			page,
			before: (index > 55 ? "…" : "") + source.slice(Math.max(0, index - 55), index),
			match: source.slice(index, index + needle.length),
			after: source.slice(index + needle.length, index + needle.length + 75) + (index + needle.length + 75 < source.length ? "…" : "")
		});
		offset = index + needle.length;
	}
	return hits;
}
async function searchPdf(pdf, query, signal, onProgress) {
	const hits = [];
	let failed = 0, scanned = 0;
	for (let number = 1; number <= pdf.numPages; number++) {
		signal.throwIfAborted();
		let page;
		try {
			page = await pdf.getPage(number);
			signal.throwIfAborted();
			const content = await page.getTextContent();
			signal.throwIfAborted();
			const text = content.items.map((item) => item && typeof item === "object" && "str" in item && typeof item.str === "string" ? item.str : "").join(" ");
			hits.push(...searchPage(text, query, number, MAX_SEARCH_HITS - hits.length));
		} catch (error) {
			if (signal.aborted) throw error;
			failed++;
		} finally {
			page?.cleanup();
		}
		scanned = number;
		onProgress(number);
		if (hits.length >= 1e3) break;
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
	return {
		hits,
		failed,
		scanned,
		limited: hits.length >= MAX_SEARCH_HITS
	};
}
// components/estudapro/pdf-search.tsx
function PdfSearch({ pdf, onGo, onClose, onFocus }) {
	const [query, setQuery] = import_react.useState(""), [hits, setHits] = import_react.useState([]), [index, setIndex] = import_react.useState(0), [busy, setBusy] = import_react.useState(false), [progress, setProgress] = import_react.useState(0), [message, setMessage] = import_react.useState("Digite um termo para pesquisar no texto do PDF.");
	const controller = import_react.useRef(null), input = import_react.useRef(null);
	import_react.useEffect(() => {
		input.current?.focus();
		return () => controller.current?.abort();
	}, []);
	function reset() {
		onFocus(null);
		controller.current?.abort();
		setBusy(false);
		setHits([]);
		setIndex(0);
		setMessage("Digite um termo para pesquisar no texto do PDF.");
	}
	async function search() {
		controller.current?.abort();
		const run = new AbortController();
		controller.current = run;
		onFocus(null);
		setHits([]);
		setIndex(0);
		setBusy(true);
		setProgress(0);
		setMessage("");
		try {
			const result = await searchPdf(pdf, query, run.signal, (n) => {
				if (!run.signal.aborted) setProgress(n);
			});
			if (run.signal.aborted) return;
			setHits(result.hits);
			setMessage((result.limited ? "Limite de 1.000 resultados atingido. Refine o termo. " : result.hits.length ? "" : "Nenhum resultado encontrado. ") + (result.failed ? `${result.failed} página(s) não puderam ser pesquisadas. ` : "") + "Páginas em imagem sem texto exigem OCR.");
			if (result.hits.length) {
				onFocus({
					query,
					page: result.hits[0].page,
					occurrence: 0
				});
				onGo(result.hits[0].page);
			}
		} catch {
			if (!run.signal.aborted) setMessage("Não foi possível concluir a busca. Tente novamente.");
		} finally {
			if (!run.signal.aborted) setBusy(false);
		}
	}
	function move(delta) {
		const next = (index + delta + hits.length) % hits.length;
		setIndex(next);
		onFocus({
			query,
			page: hits[next].page,
			occurrence: hits.slice(0, next).filter((hit) => hit.page === hits[next].page).length
		});
		onGo(hits[next].page);
	}
	const hit = hits[index];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "pdf-search-panel",
		id: "pdf-search-panel",
		"aria-label": "Busca no documento",
		ref: escapeRef(() => onClose()),
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: (event) => {
					event.preventDefault();
					if (query.trim()) search();
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						ref: input,
						type: "search",
						"aria-label": "Texto para buscar no PDF",
						placeholder: "Buscar neste PDF…",
						maxLength: 200,
						value: query,
						onChange: (event) => {
							reset();
							setQuery(event.target.value);
						}
					}),
					hit && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "pdf-search-count",
						"aria-label": `${index + 1} de ${hits.length} resultados`,
						children: [
							index + 1,
							" / ",
							hits.length
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "icon-button",
						type: "submit",
						disabled: !query.trim() || busy,
						"aria-label": "Buscar no documento",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Search, { size: 20 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "icon-button",
						type: "button",
						disabled: !hits.length,
						onClick: () => move(-1),
						"aria-label": "Resultado anterior",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { size: 20 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "icon-button",
						type: "button",
						disabled: !hits.length,
						onClick: () => move(1),
						"aria-label": "Próximo resultado",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 20 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "icon-button",
						type: "button",
						onClick: onClose,
						"aria-label": "Fechar busca",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 20 })
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: hit || message === "Digite um termo para pesquisar no texto do PDF." ? "pdf-search-instruction" : void 0,
				"aria-live": "polite",
				role: "status",
				children: busy ? `Pesquisando página ${progress} de ${pdf.numPages}…` : hit ? `${index + 1} de ${hits.length} resultados · página ${hit.page}` : message
			}),
			busy && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				className: "text-action",
				onClick: () => {
					controller.current?.abort();
					setBusy(false);
					setMessage("Busca cancelada.");
				},
				children: "Cancelar busca"
			}),
			hit && /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
				className: "pdf-search-details",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Trecho · página ", hit.page] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						className: "pdf-search-excerpt",
						children: [
							hit.before,
							/* @__PURE__ */ import_jsx_runtime.jsx("mark", { children: hit.match }),
							hit.after
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: message })
				]
			})
		]
	});
}
// lib/pdf-reading-timer.ts
/** Idle grace counts; time after the deadline never does. */
var READING_LIMIT = 432e5;
function newReadingClock(id) {
	return {
		id,
		elapsed: 0,
		started: null,
		ended: null,
		anchor: null,
		activity: 0,
		status: "manual"
	};
}
function tickReading(clock, now, idleMs) {
	if (clock.status !== "running" || clock.anchor === null) return clock;
	const deadline = idleMs > 0 ? clock.activity + idleMs : 1e400;
	const end = Math.max(clock.anchor, Math.min(now, deadline));
	const added = Math.min(READING_LIMIT - clock.elapsed, end - clock.anchor);
	const elapsed = clock.elapsed + added;
	const status = elapsed >= 432e5 ? "limit" : now >= deadline ? "idle" : "running";
	return {
		...clock,
		elapsed,
		ended: added > 0 ? clock.anchor + added : clock.ended,
		anchor: status === "running" ? end : null,
		status
	};
}
function pauseReading(clock, now, idleMs, status) {
	const next = tickReading(clock, now, idleMs);
	return {
		...next,
		anchor: null,
		status: next.elapsed >= 432e5 ? "limit" : status
	};
}
function resumeReading(clock, now) {
	if (clock.elapsed >= 432e5) return {
		...clock,
		status: "limit",
		anchor: null
	};
	const start = Math.max(now, clock.ended ?? now);
	return {
		...clock,
		started: clock.started ?? start,
		anchor: start,
		activity: start,
		status: "running"
	};
}
function readingActivity(clock, now, idleMs) {
	const next = tickReading(clock, now, idleMs);
	return [
		"running",
		"idle",
		"background"
	].includes(next.status) ? resumeReading(next, now) : next;
}
function restoreReading(value) {
	if (!value) return null;
	try {
		const c = JSON.parse(value);
		if (typeof c.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(c.id) || !Number.isSafeInteger(c.elapsed) || c.elapsed < 0 || c.elapsed > 432e5) return null;
		if ([c.started, c.ended].some((n) => n !== null && (!Number.isSafeInteger(n) || Number(n) < 0 || Number(n) > 864e13))) return null;
		if (c.elapsed > 0 && (!Number.isFinite(c.started) || !Number.isFinite(c.ended) || c.started === null || c.ended === null || c.ended - c.started < c.elapsed)) return null;
		return {
			...newReadingClock(c.id),
			elapsed: c.elapsed,
			started: c.started,
			ended: c.ended
		};
	} catch {
		return null;
	}
}
function readingTime(ms) {
	const s = Math.floor(ms / 1e3);
	return [
		Math.floor(s / 3600),
		Math.floor(s / 60) % 60,
		s % 60
	].map((n) => String(n).padStart(2, "0")).join(":");
}
function readingKey(user, pdf) {
	return `estudapro:pdf-reading:${user}:${pdf}`;
}
function readingSnapshot(previous, clock) {
	return {
		version: 2,
		total: previous + clock.elapsed,
		manual: clock.status === "manual"
	};
}
function readDocumentTime(value) {
	const empty = {
		total: 0,
		manual: false
	};
	if (!value) return empty;
	try {
		const data = JSON.parse(value);
		if (data.version === 2 && Number.isSafeInteger(data.total) && data.total >= 0) return {
			total: Number(data.total),
			manual: data.manual === true
		};
		const legacy = restoreReading(value);
		if (legacy) return {
			total: legacy.elapsed,
			manual: data.status === "manual" && legacy.elapsed > 0
		};
	} catch {}
	return empty;
}
/** Inspection pauses active time without recording a manual stop on disk. */
function inspectClock(clock, now, idleMs) {
	const current = tickReading(clock, now, idleMs);
	return current.status === "running" ? pauseReading(current, now, idleMs, "background") : current;
}
// components/estudapro/pdf-reading-timer.tsx
var labels = {
	running: "Contando leitura",
	idle: "Pausado por inatividade",
	background: "Pausado fora do PDF",
	manual: "Pausado",
	blocked: "Outra sessão de estudo está ativa",
	limit: "Limite de 12 horas nesta sessão. Reabra o PDF para continuar."
};
function PdfReadingTimer({ pdf, ready, shell }) {
	const app = useApp();
	const [clock, setClock] = import_react.useState(() => newReadingClock(""));
	const [minutes, setMinutes] = import_react.useState(5), [owner, setOwner] = import_react.useState(false), [warning, setWarning] = import_react.useState("");
	const [open, setOpen] = import_react.useState(false), [discard, setDiscard] = import_react.useState(false);
	const controls = import_react.useRef(null);
	import_react.useEffect(() => {
		setOwner(false);
		const storageKey = readingKey(app.userId, pdf.id);
		try {
			const saved = readDocumentTime(localStorage.getItem(storageKey));
			setClock({
				...newReadingClock(""),
				elapsed: saved.total + (JSON.parse(localStorage.getItem(storageKey) || "{}")?.remote ?? 0)
			});
		} catch {
			setClock(newReadingClock(""));
		}
		if (!ready) return;
		const element = shell.current;
		if (!element) return;
		let disposed = false, held = false, requesting = false, release;
		let c = newReadingClock(crypto.randomUUID()), idleMs = 3e5, lastWrite = 0;
		const epoch = Date.now() + (Number.isFinite(app.serverOffset) ? app.serverOffset : 0), mono = performance.now();
		const now = () => Math.floor(epoch + performance.now() - mono);
		const key = storageKey;
		let previous = 0, remote = 0, lastSync = 0;
		let device = crypto.randomUUID(), epochId = null, resetId;
		let version = 0;
		async function sync() {
			lastSync = now();
			const ticket = ++version;
			try {
				const result = await syncStudy(app.userId, {
					type: "time",
					pdf: pdf.id,
					device,
					epoch: epochId,
					reset: resetId,
					ms: previous + c.elapsed
				});
				if (disposed || ticket !== version) return;
				if (result.epoch !== (resetId ?? epochId)) {
					previous = result.local;
					c = {
						...c,
						elapsed: 0
					};
				} else previous = Math.max(previous, result.local - c.elapsed);
				epochId = result.epoch;
				resetId = void 0;
				remote = result.total - result.local;
				setWarning((old) => old.startsWith("Tempo salvo") ? "" : old);
				publish(false, true);
			} catch {
				if (!disposed && ticket === version) setWarning("Tempo salvo localmente. Tentando sincronizar novamente.");
			}
		}
		const preference = `estudapro:pdf-reading-idle:${app.userId}`;
		function publish(force = false, saveOnly = false) {
			if (!held || disposed) return;
			setClock({
				...c,
				elapsed: remote + previous + c.elapsed
			});
			if (saveOnly || force || now() - lastWrite >= 5e3) try {
				localStorage.setItem(key, JSON.stringify({
					...readingSnapshot(previous, c),
					device,
					epochId,
					resetId,
					remote
				}));
				lastWrite = now();
			} catch {
				setWarning("Não foi possível guardar o rascunho neste navegador. O tempo pode ser perdido ao fechar o leitor.");
			}
			if (!saveOnly && (force || now() - lastSync >= 15e3)) sync();
		}
		function pause() {
			if (!held) return;
			c = pauseReading(c, now(), idleMs, "manual");
			publish(true);
		}
		function resume() {
			if (!held || document.visibilityState !== "visible") return;
			c = resumeReading(c, now());
			publish(true);
		}
		function reset() {
			if (!held) return;
			previous = remote = 0;
			resetId = crypto.randomUUID();
			c = newReadingClock(crypto.randomUUID());
			publish(true);
		}
		controls.current = {
			pause,
			resume,
			reset,
			inspect() {
				if (!held) return;
				c = inspectClock(c, now(), idleMs);
				publish(true);
			},
			dismiss() {
				if (c.status === "background") resume();
			},
			configure(value) {
				if (!held || ![
					0,
					2,
					5,
					10
				].includes(value)) return;
				c = tickReading(c, now(), idleMs);
				idleMs = value * 6e4;
				setMinutes(value);
				try {
					localStorage.setItem(preference, String(value));
				} catch {
					setWarning("A preferência não pôde ser salva neste navegador.");
				}
				publish(true);
			}
		};
		async function acquire() {
			if (disposed || held || requesting) return;
			if (!navigator.locks) {
				setWarning("Este navegador não oferece a proteção entre abas necessária ao cronômetro. Atualize o navegador para usar a contagem.");
				return;
			}
			requesting = true;
			try {
				await navigator.locks.request(`estudapro:pdf-reading-owner:${app.userId}`, { ifAvailable: true }, async (lock) => {
					if (!lock || disposed) return;
					held = true;
					setOwner(true);
					setWarning("");
					let manual = false;
					try {
						const saved = readDocumentTime(localStorage.getItem(key));
						previous = saved.total;
						manual = saved.manual;
						const meta = JSON.parse(localStorage.getItem(key) || "{}");
						device = meta.device ?? device;
						epochId = meta.epochId ?? null;
						resetId = meta.resetId;
						remote = meta.remote ?? 0;
						const value = localStorage.getItem(preference);
						const setting = value === null ? 5 : Number(value);
						idleMs = ([
							0,
							2,
							5,
							10
						].includes(setting) ? setting : 5) * 6e4;
						setMinutes(idleMs / 6e4);
					} catch {
						setWarning("O rascunho ficará apenas nesta aba. O tempo pode ser perdido ao sair.");
					}
					c = newReadingClock(crypto.randomUUID());
					if (!manual) c = {
						...c,
						status: "background"
					};
					if (!manual && document.visibilityState === "visible" && !document.querySelector("dialog[open]")) c = resumeReading(c, now());
					publish(true);
					await new Promise((resolve) => {
						release = resolve;
						if (disposed) resolve();
					});
					held = false;
				});
			} catch {
				if (!disposed) setWarning("Não foi possível proteger a contagem entre abas. Reabra o leitor para tentar novamente.");
			} finally {
				requesting = false;
			}
		}
		const activity = (event) => {
			if (!held || document.visibilityState !== "visible" || document.querySelector("dialog[open]")) return;
			const target = event.target;
			if (!(target instanceof Element) || !target.closest(".pdf-continuous,.pdf-controls")) return;
			if (event instanceof PointerEvent && event.type === "pointermove" && event.buttons === 0) return;
			if (event instanceof KeyboardEvent && (![
				"ArrowUp",
				"ArrowDown",
				"ArrowLeft",
				"ArrowRight",
				"PageUp",
				"PageDown",
				"Home",
				"End",
				" "
			].includes(event.key) || target.closest("input,select,textarea"))) return;
			c = readingActivity(c, now(), idleMs);
		};
		const hide = () => {
			if (!held) return;
			if (c.status === "running") c = pauseReading(c, now(), idleMs, "background");
			publish(true);
		};
		const visibility = () => {
			if (document.visibilityState !== "visible") hide();
			else if (held && c.status === "background" && !document.querySelector("dialog[open]")) resume();
		};
		const events = [
			"scroll",
			"pointerdown",
			"pointermove",
			"keydown",
			"change"
		];
		for (const name of events) element.addEventListener(name, activity, {
			capture: true,
			passive: true
		});
		document.addEventListener("visibilitychange", visibility);
		window.addEventListener("pagehide", hide);
		window.addEventListener("pageshow", visibility);
		acquire();
		const heartbeat = window.setInterval(() => {
			if (!held) {
				acquire();
				return;
			}
			if (c.status === "blocked") c = {
				...c,
				status: "manual"
			};
			else c = tickReading(c, now(), idleMs);
			publish();
		}, 1e3);
		return () => {
			hide();
			disposed = true;
			controls.current = null;
			release?.();
			clearInterval(heartbeat);
			for (const name of events) element.removeEventListener(name, activity, true);
			document.removeEventListener("visibilitychange", visibility);
			window.removeEventListener("pagehide", hide);
			window.removeEventListener("pageshow", visibility);
		};
	}, [
		ready,
		app.userId,
		pdf.id,
		shell
	]);
	const close = () => {
		controls.current?.dismiss();
		setOpen(false);
		setDiscard(false);
	};
	const inspect = () => {
		controls.current?.inspect();
		setOpen(true);
	};
	const status = !ready ? "Aguardando PDF" : !owner ? "Cronômetro indisponível nesta aba" : labels[clock.status];
	const shortStatus = !ready ? "Carregando" : !owner ? "Indisponível" : {
		running: "Em leitura",
		idle: "Inativo",
		background: "Em espera",
		manual: "Pausado",
		blocked: "Outra sessão",
		limit: "Limite atingido"
	}[clock.status];
	const running = ready && owner && clock.status === "running";
	const canPause = owner && ready && clock.status === "background";
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "pdf-reading-timer",
		"data-state": !ready || !owner ? "unavailable" : clock.status,
		"data-running": running,
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
			type: "button",
			className: "pdf-reading-clock",
			"aria-haspopup": "dialog",
			onClick: inspect,
			"aria-label": `Tempo de leitura ${readingTime(clock.elapsed)}. ${status}. Abrir cronômetro`,
			title: status + " · Configurar cronômetro",
			children: [running || !ready || !owner ? /* @__PURE__ */ import_jsx_runtime.jsx(Timer, {
				size: 17,
				"aria-hidden": "true"
			}) : /* @__PURE__ */ import_jsx_runtime.jsx(Pause, {
				size: 17,
				"aria-hidden": "true"
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: readingTime(clock.elapsed) }), /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: shortStatus })] })]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			className: "icon-button",
			disabled: !owner || !ready || clock.status === "limit",
			"aria-label": clock.status === "running" ? "Pausar leitura" : "Retomar leitura",
			title: clock.status === "running" ? "Pausar leitura" : "Retomar leitura",
			onClick: () => clock.status === "running" ? controls.current?.pause() : controls.current?.resume(),
			children: clock.status === "running" ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 17 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 17 })
		})]
	}), open && /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
		tone: "study",
		title: "Tempo de leitura",
		description: pdf.title,
		onClose: close,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "pdf-reading-summary",
				"data-state": clock.status,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: readingTime(clock.elapsed) }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					role: "status",
					children: canPause ? "Pausa durante a configuração" : status
				})]
			}),
			warning && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				role: "alert",
				children: warning
			}),
			!owner && ready && !warning && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-note",
				children: "Há um leitor aberto em outra aba. Feche-o para liberar este cronômetro. A leitura do PDF continua disponível."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
				label: "Pausa por inatividade",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
					value: minutes,
					disabled: !owner,
					onChange: (event) => controls.current?.configure(Number(event.target.value)),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: 2,
							children: "2 minutos"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: 5,
							children: "5 minutos (padrão)"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: 10,
							children: "10 minutos"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: 0,
							children: "Não pausar"
						})
					]
				})
			}),
			owner && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-note",
				children: canPause ? "Ao fechar, a contagem será retomada." : clock.status === "manual" ? "Use Retomar leitura para voltar a contar." : clock.status === "idle" ? "Interaja com o PDF para retomar a contagem." : null
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
				className: "pdf-reading-help",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Como a contagem funciona" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "form-note",
						children: "Rolagem, troca de página, zoom e anotações renovam o prazo. Uma interação retoma a pausa automática; a pausa manual exige Retomar."
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "form-note",
						children: "O prazo de inatividade também é contado. A aba oculta pausa o relógio. Este tempo é uma estimativa de leitura."
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "form-note",
						children: "O tempo é acumulado por PDF e sincronizado com a sua conta a cada 15 segundos e ao sair. Ao reabrir, a contagem continua, salvo se você pausou manualmente."
					})
				]
			}),
			discard ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "form-warning pdf-reading-discard",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Zerar o tempo de leitura deste PDF em todos os dispositivos?" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "button-row",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						onClick: () => setDiscard(false),
						children: "Manter"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "destructive",
						onClick: () => {
							controls.current?.reset();
							setDiscard(false);
						},
						children: "Descartar tempo"
					})]
				})]
			}) : clock.elapsed > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "text-action destructive-action",
				disabled: !owner,
				onClick: () => setDiscard(true),
				children: "Zerar tempo deste PDF"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "form-footer",
				children: [canPause && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "outline",
					onClick: () => {
						controls.current?.pause();
						close();
					},
					children: "Pausar leitura"
				}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					disabled: !ready || !owner || clock.status === "limit",
					onClick: () => {
						controls.current?.resume();
						close();
					},
					children: "Retomar leitura"
				})]
			})
		]
	})] });
}
// lib/pdf-annotation-history.ts
var emptyHistory = () => ({
	past: [],
	future: []
});
var sameAnnotation = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function pushHistory(history, changes) {
	const useful = changes.filter((change) => change.before && change.after ? !sameAnnotation(change.before, change.after) : !!(change.before || change.after));
	if (!useful.length) return history;
	const past = [...history.past, useful].slice(-50);
	while (past.length > 1 && JSON.stringify(past).length > 2e6) past.shift();
	return {
		past,
		future: []
	};
}
function historyStep(history, direction, current, newId) {
	const stack = direction === "undo" ? history.past : history.future, entry = stack[stack.length - 1];
	if (!entry) return null;
	const ids = new Set(current.map((item) => item.id)), mapping = /* @__PURE__ */ new Map();
	for (const change of entry) {
		const target = direction === "undo" ? change.before : change.after;
		if (target && !ids.has(target.id)) mapping.set(target.id, newId());
	}
	const remap = (input) => input && mapping.has(input.id) ? {
		...input,
		id: mapping.get(input.id)
	} : input;
	const mapEntry = (changes) => changes.map((change) => ({
		before: remap(change.before),
		after: remap(change.after)
	}));
	const past = history.past.map(mapEntry), future = history.future.map(mapEntry), moved = mapEntry(entry);
	const inputs = [], removed = [];
	for (const change of entry) {
		const target = direction === "undo" ? change.before : change.after, source = direction === "undo" ? change.after : change.before;
		if (target) inputs.push(remap(target));
		else if (source && ids.has(source.id)) removed.push(source.id);
	}
	return {
		history: direction === "undo" ? {
			past: past.slice(0, -1),
			future: [...future, moved]
		} : {
			past: [...past, moved],
			future: future.slice(0, -1)
		},
		inputs,
		removed,
		mapping
	};
}
function reconcileHistory(history, changed) {
	if (!changed.size) return history;
	function keep(stack) {
		const blocked = new Set(changed), out = [];
		for (let i = stack.length - 1; i >= 0; i--) {
			const ids = stack[i].flatMap((c) => [c.before?.id, c.after?.id].filter((id) => !!id));
			if (ids.some((id) => blocked.has(id))) ids.forEach((id) => blocked.add(id));
			else out.push(stack[i]);
		}
		return out.reverse();
	}
	return {
		past: keep(history.past),
		future: keep(history.future)
	};
}
// components/estudapro/use-pdf-annotations.ts
function usePdfAnnotations(pdfId, refresh) {
	const { restored } = useFavorites("mark", false);
	const [linked, setLinked] = import_react.useState({});
	const [items, setItems] = import_react.useState([]), [loaded, setLoaded] = import_react.useState(false), [loadError, setLoadError] = import_react.useState(""), [notice, setNotice] = import_react.useState("");
	const [history, setHistory] = import_react.useState(emptyHistory), historyRef = import_react.useRef(emptyHistory());
	const changeHistory = import_react.useCallback((next) => {
		historyRef.current = next;
		setHistory(next);
	}, []);
	const [operations, setOperations] = import_react.useState({});
	const rows = import_react.useRef(items), pending = import_react.useRef(operations), requests = import_react.useRef(/* @__PURE__ */ new Map()), alive = import_react.useRef(true);
	const activeRequests = import_react.useRef(0), waitingRequests = import_react.useRef([]);
	const changeRows = import_react.useCallback((fn) => {
		rows.current = fn(rows.current);
		if (alive.current) setItems(rows.current);
	}, []);
	const changePending = import_react.useCallback((fn) => {
		pending.current = fn(pending.current);
		if (alive.current) setOperations(pending.current);
	}, []);
	const refreshId = import_react.useRef(0), loading = import_react.useRef(false);
	const load = import_react.useCallback(async () => {
		if (Object.keys(pending.current).length) return;
		const request = ++refreshId.current;
		loading.current = true;
		setLoaded(false);
		setLoadError("");
		try {
			const result = [];
			let after = null;
			do {
				const response = await fetch(`/api/pdfs/${pdfId}/annotations${after ? "?after=" + after : ""}`, {
					cache: "no-store",
					signal: AbortSignal.timeout(15e3)
				});
				const data = await response.json();
				if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar suas anotações.");
				result.push(...data.annotations);
				after = data.next;
			} while (after && alive.current);
			if (!alive.current || request !== refreshId.current) return;
			const old = historyRef.current;
			if (old.past.length || old.future.length) {
				const prior = new Map(rows.current.map((row) => [row.id, row.revision]));
				const changed = /* @__PURE__ */ new Set();
				for (const row of result) {
					if (prior.get(row.id) !== row.revision) changed.add(row.id);
					prior.delete(row.id);
				}
				prior.forEach((_, id) => changed.add(id));
				const next = reconcileHistory(old, changed);
				changeHistory(next);
				setNotice(next.past.length + next.future.length < old.past.length + old.future.length ? "Grifos atualizados. As ações em conflito foram removidas do histórico de desfazer e refazer." : "");
			} else setNotice("");
			changeRows(() => result);
			setLoaded(true);
		} catch (error) {
			if (alive.current && request === refreshId.current) setLoadError(error instanceof Error ? error.message : "Não foi possível carregar as anotações.");
		} finally {
			if (request === refreshId.current) loading.current = false;
		}
	}, [
		pdfId,
		changeRows,
		changeHistory
	]);
	import_react.useEffect(() => {
		alive.current = true;
		load();
		return () => {
			alive.current = false;
		};
	}, [load]);
	import_react.useEffect(() => {
		const unload = (event) => {
			if (Object.keys(pending.current).length) {
				event.preventDefault();
				event.returnValue = "";
			}
		};
		const navigate = (event) => {
			if (Object.keys(pending.current).length) {
				event.preventDefault();
				setNotice("Há anotações não salvas. Aguarde o envio ou tente salvar novamente antes de sair.");
			}
		};
		window.addEventListener("beforeunload", unload);
		window.addEventListener("estudapro:before-navigate", navigate);
		return () => {
			window.removeEventListener("beforeunload", unload);
			window.removeEventListener("estudapro:before-navigate", navigate);
		};
	}, []);
	const send = import_react.useCallback((id) => {
		const operation = pending.current[id];
		if (!operation || requests.current.has(id)) return Promise.resolve();
		changePending((all) => ({
			...all,
			[id]: {
				...operation,
				running: true,
				error: void 0
			}
		}));
		const work = (async () => {
			await new Promise((resolve) => {
				if (activeRequests.current < 4) {
					activeRequests.current++;
					resolve();
				} else waitingRequests.current.push(resolve);
			});
			try {
				const body = operation.method === "POST" ? operation.restore && !operation.previousId ? {
					annotation: operation.input,
					links: operation.restore
				} : operation.input : operation.method === "PATCH" ? {
					annotation: operation.input,
					revision: operation.previous.revision
				} : { revision: operation.previous.revision };
				const response = await fetch(`/api/pdfs/${pdfId}/annotations${operation.method === "POST" ? operation.previousId ? "?undo=" + operation.previousId : operation.restore ? "?restore=1" : operation.book ? "?book=" + encodeURIComponent(operation.book) : "" : "/" + id}`, {
					method: operation.method,
					signal: AbortSignal.timeout(15e3),
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body)
				});
				const data = await response.json();
				if (!response.ok) throw new Error(data.error ?? "Não foi possível salvar a anotação.");
				if (operation.previousId) restored(operation.previousId, id);
				if (data.refresh) refresh().catch(() => {
					if (alive.current) setNotice("Grifo restaurado. Atualize para rever os cartões.");
				});
				const links = data.links ?? (operation.book ? [{
					book: operation.book,
					section: ""
				}] : void 0);
				if (links && alive.current) setLinked((old) => ({
					...old,
					[id]: links
				}));
				changeRows((all) => operation.method === "DELETE" ? all.filter((item) => item.id !== id) : all.map((item) => item.id === id ? data.annotation : item));
				changePending((all) => {
					const next = { ...all };
					delete next[id];
					return next;
				});
				if (alive.current) setNotice(operation.restore && links && links.length < operation.restore.length ? "Grifo restaurado. Um caderno foi removido ou mudou de disciplina." : "");
			} catch (error) {
				changePending((all) => ({
					...all,
					[id]: {
						...operation,
						running: false,
						error: error instanceof Error ? error.message : "Falha ao salvar. Tente novamente."
					}
				}));
			} finally {
				requests.current.delete(id);
				activeRequests.current--;
				const next = waitingRequests.current.shift();
				if (next) {
					activeRequests.current++;
					next();
				}
			}
		})();
		requests.current.set(id, work);
		return work;
	}, [
		pdfId,
		changePending,
		changeRows,
		refresh,
		restored
	]);
	const apply = import_react.useCallback((inputs, removed = [], recordHistory = true, book, originals) => {
		if (!loaded || loading.current) return false;
		const ids = [...inputs.map((input) => input.id), ...removed];
		if (new Set(ids).size !== ids.length || ids.some((id) => pending.current[id])) {
			setNotice("Aguarde o salvamento destes traços antes de alterá-los novamente.");
			return false;
		}
		const normalized = [];
		for (const input of inputs) {
			const parsed = annotationInput.safeParse(input);
			if (!parsed.success) {
				setNotice(parsed.error.issues[0]?.message ?? "Anotação inválida.");
				return false;
			}
			if (new TextEncoder().encode(JSON.stringify(parsed.data)).byteLength > 6e4) {
				setNotice("O traço ficou muito fragmentado. Desfaça o último recorte ou apague o traço inteiro.");
				return false;
			}
			normalized.push(parsed.data);
		}
		const before = new Map(rows.current.map((row) => [row.id, row])), changes = [], nextPending = {};
		for (const input of normalized) {
			const previous = before.get(input.id), old = previous ? annotationPayload(previous) : void 0;
			if (old && sameAnnotation(old, input)) continue;
			changes.push({
				before: old,
				after: input
			});
			nextPending[input.id] = {
				previousId: input.kind === "highlight" ? originals?.get(input.id) : void 0,
				book: !previous && input.kind === "highlight" && typeof book === "string" ? book : void 0,
				restore: book instanceof Map ? book.get(input.id) : void 0,
				method: previous ? "PATCH" : "POST",
				input,
				previous,
				running: false
			};
		}
		for (const id of removed) {
			const previous = before.get(id);
			if (previous) {
				changes.push({ before: annotationPayload(previous) });
				nextPending[id] = {
					method: "DELETE",
					previous,
					running: false
				};
			}
		}
		if (!changes.length) return false;
		if (recordHistory) changeHistory(pushHistory(historyRef.current, changes));
		const now = (/* @__PURE__ */ new Date()).toISOString(), optimistic = new Map(rows.current.map((row) => [row.id, row]));
		for (const [id, operation] of Object.entries(nextPending)) if (operation.method === "DELETE") optimistic.delete(id);
		else optimistic.set(id, {
			...operation.input,
			revision: operation.previous?.revision ?? 0,
			created_at: operation.previous?.created_at ?? now,
			updated_at: now
		});
		changeRows(() => [...optimistic.values()]);
		changePending((all) => ({
			...all,
			...nextPending
		}));
		for (const id of Object.keys(nextPending)) send(id);
		return true;
	}, [
		loaded,
		changeRows,
		changePending,
		changeHistory,
		send
	]);
	const save = import_react.useCallback((input) => {
		apply([input]);
	}, [apply]);
	const remove = import_react.useCallback((id) => {
		apply([], [id]);
	}, [apply]);
	const step = import_react.useCallback((direction) => {
		if (!loaded || loading.current || Object.keys(pending.current).length) return;
		const result = historyStep(historyRef.current, direction, rows.current.map(annotationPayload), () => crypto.randomUUID());
		if (!result) return;
		const targets = /* @__PURE__ */ new Map();
		for (const [old, id] of result.mapping) if (linked[old]?.length) targets.set(id, linked[old]);
		if (apply(result.inputs, result.removed, false, targets, new Map([...result.mapping].map(([old, id]) => [id, old])))) changeHistory(result.history);
	}, [
		loaded,
		apply,
		changeHistory,
		linked
	]);
	const undo = import_react.useCallback(() => step("undo"), [step]), redo = import_react.useCallback(() => step("redo"), [step]);
	const discard = import_react.useCallback((id) => {
		const operation = pending.current[id];
		if (!operation || operation.running) return;
		changeRows((all) => operation.previous ? [...all.filter((row) => row.id !== id), operation.previous] : all.filter((row) => row.id !== id));
		changeHistory(emptyHistory());
		changePending((all) => {
			const next = { ...all };
			delete next[id];
			return next;
		});
		setNotice("");
	}, [
		changePending,
		changeRows,
		changeHistory
	]);
	const wait = import_react.useCallback(async () => {
		await Promise.all([...requests.current.values()]);
		const ok = !Object.keys(pending.current).length;
		if (!ok) setNotice("Salve ou descarte as alterações pendentes antes de sair.");
		return ok;
	}, []);
	async function ensureSaved(input, book) {
		const id = input.id;
		if (pending.current[id] && !pending.current[id].running) await send(id);
		if (!rows.current.some((a) => a.id === id) && !apply([input], [], true, book)) return;
		await requests.current.get(id);
		return pending.current[id] ? void 0 : rows.current.find((a) => a.id === id);
	}
	return {
		clearNotice: () => setNotice(""),
		linked,
		ensureSaved,
		items,
		loaded,
		loadError,
		notice,
		operations,
		apply,
		undo,
		redo,
		canUndo: loaded && !Object.keys(operations).length && !!history.past.length,
		canRedo: loaded && !Object.keys(operations).length && !!history.future.length,
		save,
		remove,
		discard,
		retry: send,
		reload: load,
		wait,
		annotationPayload
	};
}
// components/estudapro/pdf-annotation-editor.tsx
function swatchInk(fill) {
	return [
		1,
		3,
		5
	].reduce((sum, i, k) => {
		const channel = parseInt(fill.slice(i, i + 2), 16) / 255;
		return sum + [
			.2126,
			.7152,
			.0722
		][k] * (channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
	}, 0) > .179 ? "#000" : "#fff";
}
function PdfColorPicker({ value, onChange, disabled = false, compact = false, favorites = DEFAULT_PDF_FAVORITES, onFavoritesChange }) {
	const [open, setOpen] = import_react.useState(false), [slot, setSlot] = import_react.useState(0), [message, setMessage] = import_react.useState("");
	const [tone, setTone] = import_react.useState(() => tones(pdfColorStyle(value).fill));
	const current = pdfColorStyle(value);
	function change(index, n) {
		const next = [...tone];
		next[index] = n;
		setTone(next);
		onChange(mixColor(next));
		setMessage("");
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "reader-colors",
		"data-expanded": open,
		role: "group",
		"aria-label": "Cor da anotação",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "reader-swatches",
			children: [
				(!compact || open) && favorites.map((color, i) => {
					const style = pdfColorStyle(color);
					return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						disabled,
						title: style.label,
						"aria-label": style.label,
						"aria-pressed": value === color,
						style: {
							background: style.fill,
							color: style.fill.startsWith("#") && style.fill.length === 7 ? swatchInk(style.fill) : style.paper
						},
						onMouseDown: (e) => e.preventDefault(),
						onClick: () => {
							setTone(tones(style.fill));
							onChange(color);
							setMessage("");
						},
						children: value === color && /* @__PURE__ */ import_jsx_runtime.jsx(Check, { size: 15 })
					}, i);
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					className: "reader-spectrum",
					disabled,
					"aria-expanded": open,
					title: "Personalizar cor · " + current.label,
					"aria-label": "Personalizar cor · " + current.label,
					onClick: () => {
						setTone(tones(current.fill));
						setOpen(!open);
						setMessage("");
					},
					children: compact && !open && /* @__PURE__ */ import_jsx_runtime.jsx("i", { style: { background: current.fill } })
				}),
				!compact && !open && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
					className: "reader-color-name",
					children: current.label
				})
			]
		}), open && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "reader-mixer",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", { style: { background: current.fill } }), current.label] }),
				[
					"Cor",
					"Intensidade",
					"Brilho"
				].map((label, i) => {
					const gradient = i === 0 ? "linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)" : i === 1 ? "linear-gradient(90deg,white," + mixColor([
						tone[0],
						100,
						100
					]) + ")" : "linear-gradient(90deg,black," + mixColor([
						tone[0],
						tone[1],
						100
					]) + ")";
					return /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [label, /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "range",
						min: 0,
						max: i ? 100 : 359,
						value: Math.round(tone[i]),
						"aria-valuetext": i ? Math.round(tone[i]) + "%" : current.label,
						style: { background: gradient },
						onChange: (e) => change(i, Number(e.target.value))
					})] }, label);
				}),
				onFavoritesChange && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "reader-favorite",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
						"aria-label": "Substituir favorita",
						value: slot,
						onChange: (e) => {
							setSlot(Number(e.target.value));
							setMessage("");
						},
						children: favorites.map((color, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
							value: i,
							children: [
								i + 1,
								" · ",
								pdfColorStyle(color).label
							]
						}, i))
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							onFavoritesChange(favorites.map((c, i) => i === slot ? value : c));
							setMessage("Favorita atualizada.");
						},
						children: "Favoritar"
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "reader-favorite",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("small", {
						role: "status",
						children: message
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => setOpen(false),
						children: "Pronto"
					})]
				})
			]
		})]
	});
}
var strokeNames = [
	"Muito fino",
	"Fino",
	"Regular",
	"Médio",
	"Encorpado",
	"Grosso",
	"Muito grosso",
	"Extra grosso"
];
function SizeControl({ value, change, font = false }) {
	const name = font ? value <= 11 ? "Muito pequeno" : value <= 14 ? "Pequeno" : value <= 18 ? "Médio" : value <= 23 ? "Grande" : value <= 28 ? "Muito grande" : "Extra grande" : strokeNames[Math.round(value) - 1];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
		className: "reader-size",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
				font ? "Tamanho" : "Espessura",
				" ",
				/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: name })
			] }),
			font ? /* @__PURE__ */ import_jsx_runtime.jsx("b", {
				"aria-hidden": "true",
				style: { fontSize: value },
				children: "Aa"
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("i", { style: { height: value } }),
			/* @__PURE__ */ import_jsx_runtime.jsx("input", {
				type: "range",
				"aria-label": font ? "Tamanho do texto" : "Espessura do traço",
				"aria-valuetext": name,
				min: font ? 10 : 1,
				max: font ? 32 : 8,
				value,
				onChange: (e) => change(Number(e.target.value))
			})
		]
	});
}
var annotationLabel = (item) => item.kind === "highlight" ? "Marca-texto" : item.kind === "text" ? "Caixa de texto" : "Sublinhado com pincel";
function PdfAnnotationEditor({ input, existing, onClose, onSave, onDelete, onCreateFlashcard, favorites, onFavoritesChange }) {
	const [draft, setDraft] = import_react.useState(input), [confirmDelete, setConfirmDelete] = import_react.useState(false);
	function rectField(key, value) {
		if (draft.kind === "text") setDraft({
			...draft,
			rect: fitRect({
				...draft.rect,
				[key]: value / 100
			})
		});
	}
	function submit(event) {
		event.preventDefault();
		if (draft.kind === "text" && !draft.text.trim()) return;
		onSave(draft);
		onClose();
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		title: (existing ? "Editar " : "Inserir ") + annotationLabel(input).toLocaleLowerCase("pt-BR"),
		description: "Página " + input.page + " · alteração salva na sua conta",
		onClose,
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: submit,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("fieldset", {
					className: "pdf-editor-colors",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("legend", { children: "Cor" }), /* @__PURE__ */ import_jsx_runtime.jsx(PdfColorPicker, {
						favorites,
						onFavoritesChange,
						value: draft.color,
						onChange: (color) => setDraft({
							...draft,
							color
						})
					})]
				}),
				draft.kind === "highlight" && /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", {
					className: "pdf-selected-quote",
					children: draft.quote
				}),
				draft.kind === "ink" && /* @__PURE__ */ import_jsx_runtime.jsx(SizeControl, {
					value: draft.width,
					change: (width) => setDraft({
						...draft,
						width
					})
				}),
				draft.kind === "text" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: "Texto da caixa",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							value: draft.text,
							maxLength: 2e3,
							rows: 5,
							required: true,
							"data-dialog-focus": true,
							placeholder: "Escreva sua observação…",
							onChange: (event) => setDraft({
								...draft,
								text: event.target.value
							})
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(SizeControl, {
						font: true,
						value: draft.font_size,
						change: (font_size) => setDraft({
							...draft,
							font_size
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("fieldset", {
						className: "pdf-box-geometry",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("legend", { children: "Posição e tamanho na página (%)" }), [
							"x",
							"y",
							"width",
							"height"
						].map((key) => /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
							label: {
								x: "Da esquerda",
								y: "Do topo",
								width: "Largura",
								height: "Altura"
							}[key],
							children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "number",
								min: key === "width" || key === "height" ? 1 : 0,
								max: 100,
								step: "1",
								value: Math.round(draft.rect[key] * 100),
								onChange: (event) => rectField(key, Number(event.target.value))
							})
						}, key))]
					})
				] }),
				onCreateFlashcard && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
					"data-function": "practice",
					type: "button",
					variant: "outline",
					disabled: JSON.stringify(draft) !== JSON.stringify(input),
					onClick: onCreateFlashcard,
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { size: 16 }), "Criar flashcard"]
				}), JSON.stringify(draft) !== JSON.stringify(input) && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-note",
					children: "Salve suas alterações antes de criar o flashcard."
				})] }),
				confirmDelete && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: "Excluir esta anotação? O PDF original será preservado."
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [
						existing && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
							type: "button",
							variant: "destructive",
							onClick: () => {
								if (confirmDelete) {
									onDelete();
									onClose();
								} else setConfirmDelete(true);
							},
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 15 }), confirmDelete ? "Confirmar exclusão" : "Excluir"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "button",
							variant: "outline",
							onClick: onClose,
							children: "Cancelar"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "submit",
							disabled: draft.kind === "text" && !draft.text.trim(),
							children: "Salvar"
						})
					]
				})
			]
		})
	});
}
// components/estudapro/pdf-text-edit.tsx
function ReaderEditor({ rotation, ...props }) {
	if (props.input.kind !== "text") return /* @__PURE__ */ import_jsx_runtime.jsx(PdfAnnotationEditor, { ...props });
	return /* @__PURE__ */ import_jsx_runtime.jsx(TextEdit, {
		...props,
		input: props.input,
		rotation
	});
}
function TextEdit({ rotation, ...props }) {
	const [draft, set] = import_react.useState(props.input), [advanced, more] = import_react.useState(false);
	const dialog = import_react.useRef(null), menu = import_react.useRef(null);
	const [page, measure] = import_react.useState();
	const start = import_react.useRef(null);
	const r = rotateRect(draft.rect, rotation), color = pdfColorStyle(draft.color);
	import_react.useLayoutEffect(() => {
		if (advanced) return;
		const host = dialog.current;
		const sheet = host.closest(".pdf-reader").querySelector("[data-pdf-page=\"" + draft.page + "\"]");
		if (!sheet) {
			more(true);
			return;
		}
		const original = sheet.querySelector("[data-text-id=\"" + draft.id + "\"]");
		if (original) original.style.visibility = "hidden";
		const bounds = sheet.getBoundingClientRect(), stage = sheet.closest(".pdf-stage");
		const view = stage.getBoundingClientRect();
		const center = bounds.top + (r.y + r.height / 2) * bounds.height;
		if (center < view.top + 75 || center > view.bottom - 75) stage.scrollTop += center - (view.top + view.bottom) / 2;
		const update = () => measure(sheet.getBoundingClientRect());
		update();
		host.showModal();
		const obs = new ResizeObserver(update);
		obs.observe(sheet);
		window.addEventListener("resize", update);
		stage.addEventListener("scroll", update);
		return () => {
			obs.disconnect();
			window.removeEventListener("resize", update);
			stage.removeEventListener("scroll", update);
			host.close();
			if (original) original.style.visibility = "";
		};
	}, [
		advanced,
		draft.id,
		draft.page,
		rotation
	]);
	import_react.useLayoutEffect(() => {
		const bar = menu.current;
		if (!bar || !page) return;
		const viewport = window.visualViewport;
		const anchor = {
			left: page.left + r.x * page.width,
			top: page.top + r.y * page.height,
			width: r.width * page.width,
			height: r.height * page.height
		};
		let frame = 0;
		function place() {
			if (!bar) return;
			const view = {
				left: viewport?.offsetLeft ?? 0,
				top: viewport?.offsetTop ?? 0,
				width: viewport?.width ?? innerWidth,
				height: viewport?.height ?? innerHeight
			};
			bar.style.maxWidth = Math.max(0, view.width - 16) + "px";
			const above = anchor.top - view.top - 18, below = view.top + view.height - anchor.top - anchor.height - 18;
			const available = Math.max(above, below);
			bar.style.maxHeight = Math.max(0, Math.min(view.height - 16, available >= 88 ? available : view.height * .48)) + "px";
			const box = selectionMenu(anchor, view, bar.offsetWidth, bar.offsetHeight);
			bar.style.left = box.left + "px";
			bar.style.top = box.top + "px";
		}
		function schedule() {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(place);
		}
		place();
		const observer = new ResizeObserver(schedule);
		observer.observe(bar);
		viewport?.addEventListener("resize", schedule);
		viewport?.addEventListener("scroll", schedule);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			viewport?.removeEventListener("resize", schedule);
			viewport?.removeEventListener("scroll", schedule);
		};
	}, [
		page,
		r.x,
		r.y,
		r.width,
		r.height,
		advanced
	]);
	function begin(e, resize) {
		if (!e.isPrimary || e.button !== 0) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		start.current = {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			rect: r,
			resize
		};
	}
	function move(e) {
		const d = start.current;
		if (!d || !page || d.id !== e.pointerId || !e.currentTarget.hasPointerCapture(d.id)) return;
		const dx = (e.clientX - d.x) / page.width, dy = (e.clientY - d.y) / page.height, b = d.rect;
		const rect = d.resize ? {
			...b,
			width: Math.min(1 - b.x, Math.max(72 / page.width, b.width + dx)),
			height: Math.min(1 - b.y, Math.max(40 / page.height, b.height + dy))
		} : fitRect({
			...b,
			x: b.x + dx,
			y: b.y + dy
		});
		set((old) => ({
			...old,
			rect: fitRect(rotateRect(rect, -rotation))
		}));
	}
	if (advanced) return /* @__PURE__ */ import_jsx_runtime.jsx(PdfAnnotationEditor, {
		...props,
		input: draft,
		onCreateFlashcard: JSON.stringify(draft) === JSON.stringify(props.input) ? props.onCreateFlashcard : void 0
	});
	return /* @__PURE__ */ import_jsx_runtime.jsx("dialog", {
		ref: dialog,
		className: "text-edit-layer",
		"aria-label": "Editar texto na página",
		onCancel: (e) => {
			e.preventDefault();
			props.onClose();
		},
		children: page && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "inline-note",
			style: {
				left: page.left + r.x * page.width,
				top: page.top + r.y * page.height,
				width: r.width * page.width,
				height: r.height * page.height
			},
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
				ref: focusEditor,
				"aria-label": "Texto da caixa",
				placeholder: "Escreva…",
				maxLength: 2e3,
				value: draft.text,
				onChange: (e) => set({
					...draft,
					text: e.target.value
				}),
				style: {
					background: color.paper,
					color: color.ink,
					fontSize: draft.font_size * (rotation % 180 ? page.height : page.width) / 612
				}
			}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				"aria-label": "Redimensionar caixa",
				title: "Arraste para redimensionar",
				onPointerDown: (e) => begin(e, true),
				onPointerMove: move,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(MoveDiagonal2, { size: 17 })
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "note-menu",
			ref: menu,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"aria-label": "Mover caixa",
					title: "Arraste para mover",
					onPointerDown: (e) => begin(e, false),
					onPointerMove: move,
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Move, { size: 18 })
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(PdfColorPicker, {
					compact: true,
					favorites: props.favorites,
					onFavoritesChange: props.onFavoritesChange,
					value: draft.color,
					onChange: (color) => set({
						...draft,
						color
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
					className: "reader-font",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", {
						"aria-label": "Tamanho do texto",
						children: "Aa"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(SizeControl, {
						font: true,
						value: draft.font_size,
						change: (font_size) => set({
							...draft,
							font_size
						})
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"aria-label": "Mais opções de texto",
					onClick: () => more(true),
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Ellipsis$1, { size: 18 })
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: props.onClose,
					children: "Cancelar"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					disabled: !draft.text.trim(),
					onClick: () => {
						props.onSave(draft);
						props.onClose();
					},
					children: "Salvar"
				})
			]
		})] })
	});
}
// components/estudapro/pdf-document-reader.tsx
function DocumentReader(props) {
	const { userId } = useApp();
	const ready = useAccountSettings(userId, props.document.id);
	return ready ? /* @__PURE__ */ import_jsx_runtime.jsx(ReadyReader, {
		...props,
		native: ready
	}) : /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { area: "page" });
}
function ReadyReader({ native, mark, document: record, documents, consult, switchDocument, initialPage, initialY, onUpdate, onClose }) {
	const { navigate, state, userId, refresh } = useApp();
	const { preferences, updatePreferences, preferenceError } = usePdfReaderPreferences(userId);
	const key = sideKey(userId, record.id);
	const [prior] = import_react.useState(() => ({
		...settings(key),
		...consult ? {
			side: true,
			book: consult.book,
			mini: false,
			reverse: consult.reverse
		} : {}
	}));
	const [reverse, flip] = import_react.useState(prior.reverse === true), [mini, minimize] = import_react.useState(prior.mini === true && prior.side === true);
	const [target, focusBook] = import_react.useState();
	const [follow, setFollow] = import_react.useState(prior.follow === true);
	const [cardSource, setCardSource] = import_react.useState(null), [notesTab, setNotesTab] = import_react.useState(prior.side ? "book" : "annotations"), [cardLimit, setCardLimit] = import_react.useState(30);
	const documentCards = import_react.useMemo(() => state.flashcards.filter((card) => card.origin_pdf_id === record.id), [record.id, state.flashcards]);
	const [draft] = import_react.useState(() => pendingPosition(userId, record.id));
	const [openingPage] = import_react.useState(initialPage && Number.isFinite(initialPage) ? Math.max(1, Math.trunc(initialPage)) : draft?.page ?? record.current_page);
	const [initial] = import_react.useState(record);
	const [page, setPage] = import_react.useState(openingPage), [jump, setJump] = import_react.useState(false), [zoom, setZoom] = import_react.useState([
		"50",
		"75",
		"100",
		"125",
		"150",
		"175",
		"200"
	].includes(prior.zoom) ? prior.zoom : "fit"), [rotation, setRotation] = import_react.useState([
		90,
		180,
		270
	].includes(prior.rotation) ? prior.rotation : 0);
	const [renderedPage, setRenderedPage] = import_react.useState(0), [plainText, setPlainText] = import_react.useState("");
	const [tutor, setTutor] = import_react.useState(null);
	const { enabled: tutorEnabled } = useTutorProfile(initial.id, page);
	const [requestedTutor, setTutorOpen] = import_react.useState(false);
	const tutorOpen = tutorEnabled && requestedTutor;
	import_react.useEffect(() => {
		if (!tutorEnabled) {
			setTutorOpen(false);
			setTutor(null);
		}
	}, [tutorEnabled]);
	function openPageTutor() {
		if (!tutor || tutor.page !== page) setTutor({
			page: renderedPage,
			text: plainText
		});
		setListOpen(false);
		setTutorOpen(true);
	}
	const annotations = usePdfAnnotations(initial.id, refresh);
	const orderedAnnotations = import_react.useMemo(() => annotationsInReadingOrder(annotations.items), [annotations.items]);
	const [penEraser, setPenEraser] = import_react.useState(false);
	const [tool, setTool] = import_react.useState("select");
	const [inkMode, setInkMode] = import_react.useState("free"), [eraserMode, setEraserMode] = import_react.useState("stroke"), [gesturing, setGesturing] = import_react.useState(false);
	const { values: prefs, patch } = useToolDefaults(userId);
	const toolKey = tool === "ink" ? inkMode === "line" ? "line" : "ink" : tool === "text" ? "text" : "highlight";
	const color = prefs[toolKey], inkWidth = inkMode === "line" ? prefs.lineWidth : prefs.inkWidth, eraserSize = prefs.eraser;
	const setColor = (next) => patch({ [toolKey]: next });
	const setInkWidth = (width) => patch(inkMode === "line" ? { lineWidth: width } : { inkWidth: width });
	const setEraserSize = (eraser) => patch({ eraser });
	const [selection, setSelection] = import_react.useState(false), [editing, setEditing] = import_react.useState(null), [toolError, setToolError] = import_react.useState(""), [listOpen, setListOpen] = import_react.useState(prior.side === true), [listLimit, setListLimit] = import_react.useState(100);
	const [book, chooseBook] = import_react.useState(typeof prior.book === "string" ? prior.book : ""), [spot, setSpot] = import_react.useState();
	const side = listOpen && notesTab === "book", destination = side && book ? book : void 0;
	import_react.useEffect(() => remember(key, {
		side,
		book,
		follow,
		zoom,
		rotation,
		reverse,
		mini
	}), [
		key,
		side,
		book,
		follow,
		zoom,
		rotation,
		reverse,
		mini
	]);
	import_react.useEffect(() => {
		if (!side) {
			focusBook(void 0);
			minimize(false);
		}
	}, [side]);
	const [ratios, setRatios] = import_react.useState({});
	const onRatio = import_react.useCallback((mode, ratio) => setRatios((old) => ({
		...old,
		[mode]: ratio
	})), []);
	const syncFailed = useSyncSettings(key, record.id, {
		...ratios,
		layout: {
			side,
			book,
			follow,
			zoom,
			rotation,
			reverse,
			mini
		}
	});
	const applyMarks = import_react.useCallback((inputs, removed) => annotations.apply(inputs, removed, true, destination), [annotations.apply, destination]);
	const saveMark = import_react.useCallback((input) => applyMarks([input], []), [applyMarks]);
	import_react.useEffect(() => {
		if (!spot) return;
		const timer = setTimeout(() => setSpot(void 0), 2400);
		return () => clearTimeout(timer);
	}, [spot]);
	function locate(id) {
		const item = annotations.items.find((m) => m.id === id);
		if (!item || item.kind !== "highlight" || !viewport.current) return;
		setSpot({ id });
		setPage(item.page);
		viewport.current.go(item.page, rotateRect(item.rects[0], rotation));
		if (!immersive && window.matchMedia("(max-width:600px)").matches) minimize(true);
	}
	const located = import_react.useRef("");
	import_react.useEffect(() => {
		if (!mark || located.current === mark || !annotations.loaded || !renderedPage || !viewport.current) return;
		located.current = mark;
		locate(mark);
	}, [
		mark,
		annotations.loaded,
		renderedPage
	]);
	const [inputMode, setInputMode] = import_react.useState("pen");
	const [searchOpen, setSearchOpen] = import_react.useState(false);
	const [annotating, setAnnotating] = import_react.useState(true);
	const [searchFocus, setSearchFocus] = import_react.useState(null);
	const onDocumentReady = import_react.useCallback((start) => {
		setPage(start);
		setSaveState("Abrindo página…");
	}, []);
	const { engine, pdf, error, progress, passwordPrompt, submitPassword } = usePdfDocument(initial.id, openingPage, onDocumentReady, native);
	const searchToggle = import_react.useRef(null);
	import_react.useEffect(() => {
		const find = (event) => {
			if (shell.current?.dataset.immersive !== "true" && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f" && pdf && !window.document.querySelector("dialog[open]")) {
				event.preventDefault();
				setSearchOpen(true);
				requestAnimationFrame(() => window.document.querySelector("#pdf-search-panel input")?.focus());
			}
		};
		window.addEventListener("keydown", find);
		return () => window.removeEventListener("keydown", find);
	}, [pdf]);
	const optionsToggle = import_react.useRef(null), moreMenu = import_react.useRef(null);
	const [optionsOpen, setOptionsOpen] = import_react.useState(false);
	import_react.useEffect(() => {
		const dismiss = (event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			if (!target.closest(".pdf-tools-region,.palette-popup,dialog") && !optionsToggle.current?.contains(target)) setOptionsOpen(false);
			if (moreMenu.current?.open && !moreMenu.current.contains(target)) moreMenu.current.open = false;
		};
		window.document.addEventListener("pointerdown", dismiss);
		return () => window.document.removeEventListener("pointerdown", dismiss);
	}, []);
	const [saveState, setSaveState] = import_react.useState("Aguardando abertura"), [saveError, setSaveError] = import_react.useState(""), [saveConflict, setSaveConflict] = import_react.useState(false);
	const [password, setPassword] = import_react.useState(""), [expanded, setExpanded] = import_react.useState(true);
	const shell = import_react.useRef(null), viewport = import_react.useRef(null);
	const [minimalControlsVisible, setMinimalControlsVisible] = import_react.useState(true);
	import_react.useEffect(() => {
		const reader = shell.current;
		if (!reader || !preferences.controlsHidden) return;
		let timer;
		const show = () => {
			clearTimeout(timer);
			setMinimalControlsVisible(true);
			timer = setTimeout(() => setMinimalControlsVisible(false), 2e3);
		};
		const events = [
			"pointermove",
			"pointerdown",
			"wheel",
			"scroll",
			"keydown"
		];
		for (const event of events) reader.addEventListener(event, show, {
			capture: true,
			passive: true
		});
		show();
		return () => {
			clearTimeout(timer);
			for (const event of events) reader.removeEventListener(event, show, true);
		};
	}, [preferences.controlsHidden]);
	import_react.useEffect(() => {
		const stage = shell.current?.querySelector(".pdf-stage");
		if (!stage || !pdf || !side || mini) return;
		let tap;
		function down(e) {
			tap = void 0;
			if (!e.isPrimary || e.button !== 0 || e.buttons > 1 || !["select", "highlight"].includes(tool) || !(e.target instanceof Element) || e.target.closest("button,input,textarea")) return;
			const node = e.target.closest("[data-pdf-page]");
			if (node) tap = {
				id: e.pointerId,
				x: e.clientX,
				y: e.clientY,
				time: e.timeStamp,
				node
			};
		}
		function cancel() {
			tap = void 0;
		}
		function move(e) {
			if (tap && (e.pointerId !== tap.id || e.buttons > 1 || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6)) cancel();
		}
		function up(e) {
			move(e);
			const start = tap;
			cancel();
			if (!start || e.timeStamp - start.time > 450 || !start.node.isConnected) return;
			const box = start.node.getBoundingClientRect();
			const id = touchedHighlight(orderedAnnotations, Number(start.node.dataset.pdfPage), rotation, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
			if (id) {
				focusBook({
					id,
					tap: true
				});
				setSpot({ id });
			}
		}
		stage.addEventListener("pointerdown", down, true);
		stage.addEventListener("pointermove", move, true);
		stage.addEventListener("pointercancel", cancel, true);
		stage.addEventListener("pointerup", up, true);
		return () => {
			stage.removeEventListener("pointerdown", down, true);
			stage.removeEventListener("pointermove", move, true);
			stage.removeEventListener("pointercancel", cancel, true);
			stage.removeEventListener("pointerup", up, true);
		};
	}, [
		side,
		mini,
		pdf,
		tool,
		orderedAnnotations,
		rotation
	]);
	import_react.useEffect(() => {
		const stage = shell.current?.querySelector(".pdf-stage");
		if (!stage || !pdf || !side || mini || !follow) return;
		let timer = 0;
		const track = () => {
			clearTimeout(timer);
			timer = window.setTimeout(() => {
				const rect = stage.querySelector("[data-pdf-page=\"" + page + "\"]")?.getBoundingClientRect();
				if (!rect?.height) return;
				const id = closestMark(orderedAnnotations, page, rotation, (stage.getBoundingClientRect().top + stage.clientHeight * .32 - rect.top) / rect.height);
				if (id) focusBook((old) => old?.id === id ? old : {
					id,
					tap: false
				});
			}, 180);
		};
		stage.addEventListener("scroll", track, { passive: true });
		track();
		return () => {
			clearTimeout(timer);
			stage.removeEventListener("scroll", track);
		};
	}, [
		side,
		mini,
		pdf,
		page,
		follow,
		orderedAnnotations,
		rotation
	]);
	const saved = import_react.useRef(record), latest = import_react.useRef(null), conflict = import_react.useRef(false);
	const sequence = import_react.useRef(0), queue = import_react.useRef(Promise.resolve());
	import_react.useEffect(() => trackPosition(userId, initial.id), [userId, initial.id]);
	import_react.useEffect(() => {
		if (draft && draft.revision !== initial.revision && draft.page !== initial.current_page) {
			conflict.current = true;
			setSaveConflict(true);
			setSaveError("Há uma posição pendente neste dispositivo. Na conta: página " + initial.current_page + ".");
		}
	}, [draft, initial]);
	const persist = import_react.useCallback((position) => {
		if (conflict.current) return queue.current;
		const ticket = ++sequence.current;
		const entry = {
			...position,
			revision: saved.current.revision
		};
		const durable = stagePosition(userId, initial.id, entry);
		queue.current = queue.current.then(async () => {
			if (ticket !== sequence.current || conflict.current) return;
			const current = saved.current;
			if (current.current_page === position.page && current.total_pages === position.total) {
				discardPosition(userId, initial.id, entry);
				setSaveState("Posição salva na conta");
				setSaveError("");
				return;
			}
			const pending = {
				...position,
				revision: current.revision
			};
			if (entry.revision !== current.revision) stagePosition(userId, initial.id, pending);
			setSaveState("Salvando posição…");
			try {
				const doc = await sendPosition(userId, initial.id, pending);
				saved.current = doc;
				onUpdate(doc);
				if (ticket === sequence.current) {
					setSaveState("Posição salva na conta");
					setSaveError("");
				}
			} catch (error) {
				if (error instanceof PositionConflict) {
					conflict.current = true;
					setSaveConflict(true);
					if (error.latest) {
						saved.current = error.latest;
						onUpdate(error.latest);
					}
					setSaveError(error.latest ? "Na conta, este PDF está na página " + error.latest.current_page + ". Escolha onde continuar." : "A posição mudou. Reabra o PDF para comparar.");
				} else if (ticket === sequence.current) setSaveError(durable ? "Posição salva neste dispositivo. Sincronização pendente." : "Não foi possível guardar a posição. Tente novamente antes de sair.");
				setSaveState("Sincronização pendente");
			}
		});
		return queue.current;
	}, [
		userId,
		initial.id,
		onUpdate
	]);
	const displayed = import_react.useCallback((number, text) => {
		setPage(number);
		setRenderedPage(number);
		setPlainText(text);
		if (pdf) latest.current = {
			page: number,
			total: pdf.numPages
		};
	}, [pdf]);
	import_react.useEffect(() => {
		if (!pdf || renderedPage !== page) return;
		if (!conflict.current && (page !== saved.current.current_page || pdf.numPages !== saved.current.total_pages)) stagePosition(userId, initial.id, {
			page,
			total: pdf.numPages,
			revision: saved.current.revision
		});
		const timer = window.setTimeout(() => void persist({
			page,
			total: pdf.numPages
		}), 500);
		return () => window.clearTimeout(timer);
	}, [
		pdf,
		renderedPage,
		page,
		persist,
		userId,
		initial.id
	]);
	import_react.useEffect(() => {
		const flush = () => {
			if (latest.current) persist(latest.current);
		};
		const hidden = () => {
			if (document.hidden) flush();
		};
		document.addEventListener("visibilitychange", hidden);
		window.addEventListener("pagehide", flush);
		window.addEventListener("online", flush);
		return () => {
			window.removeEventListener("pagehide", flush);
			document.removeEventListener("visibilitychange", hidden);
			window.removeEventListener("online", flush);
			flush();
		};
	}, [persist]);
	import_react.useEffect(() => {
		if (!expanded) return;
		const container = shell.current, previous = window.document.activeElement, overflow = window.document.body.style.overflow;
		const outside = [...Array.from(container?.parentElement?.children ?? []).filter((element) => element !== container), ...Array.from(window.document.querySelectorAll(".sidebar,.topbar"))];
		const previousInert = outside.map((element) => element.inert);
		outside.forEach((element) => {
			element.inert = true;
		});
		window.document.body.style.overflow = "hidden";
		container?.focus();
		const keydown = (event) => {
			if (window.document.querySelector("dialog[open]")) return;
			if (event.key === "Escape" && !event.defaultPrevented && container?.dataset.immersive !== "true") {
				event.preventDefault();
				setExpanded(false);
				return;
			}
			if (event.key !== "Tab") return;
			const items = Array.from(container?.querySelectorAll("button:not(:disabled),a,textarea:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex=\"0\"]") ?? []).filter((element) => element.getClientRects().length > 0);
			const first = items[0], last = items[items.length - 1];
			if (event.shiftKey && (window.document.activeElement === first || window.document.activeElement === container)) {
				event.preventDefault();
				last?.focus();
			} else if (!event.shiftKey && window.document.activeElement === last) {
				event.preventDefault();
				first?.focus();
			}
		};
		window.document.addEventListener("keydown", keydown);
		return () => {
			outside.forEach((element, index) => {
				element.inert = previousInert[index];
			});
			window.document.body.style.overflow = overflow;
			window.document.removeEventListener("keydown", keydown);
			previous?.focus();
		};
	}, [expanded]);
	import_react.useEffect(() => {
		const keydown = (event) => {
			if (!(event.ctrlKey || event.metaKey) || event.altKey || gesturing || window.document.querySelector("dialog[open]")) return;
			const target = event.target;
			if (!target || !shell.current?.contains(target) || target.closest(".nb-practice,input,textarea,select,[contenteditable=\"true\"]")) return;
			const key = event.key.toLowerCase();
			if (key !== "z" && key !== "y") return;
			event.preventDefault();
			if (key === "y" || event.shiftKey) {
				if (annotations.canRedo) annotations.redo();
			} else if (annotations.canUndo) annotations.undo();
		};
		window.addEventListener("keydown", keydown);
		return () => window.removeEventListener("keydown", keydown);
	}, [
		annotations.undo,
		annotations.redo,
		annotations.canUndo,
		annotations.canRedo,
		gesturing
	]);
	function closeMore() {
		const menu = moreMenu.current;
		if (menu) {
			menu.open = false;
			menu.querySelector("summary")?.focus();
		}
	}
	async function leave() {
		if (!await annotations.wait()) return;
		if (latest.current) await persist(latest.current);
		onClose();
	}
	async function study() {
		if (!await annotations.wait()) return;
		if (latest.current) await persist(latest.current);
		navigate("notebooks");
	}
	async function showCards() {
		if (!await annotations.wait()) return;
		if (latest.current) await persist(latest.current);
		navigate("flashcards");
	}
	function createCard(id) {
		const annotation = annotations.items.find((item) => item.id === id);
		if (!annotation || annotations.operations[id]) return;
		setEditing(null);
		setCardSource({
			pdf: initial,
			annotation
		});
	}
	const [immersive, immerse] = import_react.useState(false), [folded, fold] = import_react.useState(false);
	const beforeFocus = import_react.useRef(null);
	function doubleFocus() {
		beforeFocus.current = {
			tool,
			annotating,
			expanded
		};
		setExpanded(true);
		setTool("select");
		setAnnotating(false);
		setSearchOpen(false);
		setOptionsOpen(false);
		immerse(true);
	}
	const exitFocus = import_react.useCallback(() => {
		const old = beforeFocus.current;
		if (old) {
			setTool(old.tool);
			setAnnotating(old.annotating);
			setExpanded(old.expanded);
			beforeFocus.current = null;
		}
		immerse(false);
	}, []);
	async function consultPdf(id, target) {
		if (gesturing || !await annotations.wait()) return;
		if (latest.current) await persist(latest.current);
		if (!await annotations.wait()) return;
		switchDocument(id, book, reverse, target);
	}
	const [message, notify] = import_react.useState("");
	import_react.useEffect(() => {
		if (!message) return;
		const t = setTimeout(() => notify(""), 5e3);
		return () => clearTimeout(t);
	}, [message]);
	async function action(items, kind, book) {
		const first = items[0], text = items.map((item) => item.quote).join(" ");
		if (!first) return;
		setToolError("");
		if (kind === "copy") {
			try {
				await navigator.clipboard.writeText(text);
				notify("Trecho copiado.");
			} catch {
				setToolError("Não foi possível copiar. Use o comando de cópia do dispositivo.");
			}
			return;
		}
		if (kind === "card") {
			if (items.length !== 1) {
				setToolError("Selecione texto de uma única página para criar um cartão.");
				return;
			}
			const annotation = {
				...first,
				color: prefs.highlight
			};
			setCardSource({
				pdf: initial,
				annotation,
				ensureSaved: () => annotations.ensureSaved(annotation, destination)
			});
			window.getSelection()?.removeAllRanges();
			return;
		}
		if (kind === "tutor") {
			if (!tutorEnabled) return;
			setTutor({
				page: first.page,
				text,
				excerpt: true,
				pages: Array.from(new Set(items.map((i) => i.page))).join(", ")
			});
			setListOpen(false);
			setTutorOpen(true);
		} else if (kind === "note") {
			const r = first.rects[0];
			setEditing({
				kind: "text",
				id: crypto.randomUUID(),
				page: first.page,
				color: prefs.text,
				text: "",
				font_size: prefs.font,
				rect: {
					x: Math.min(.63, r.x),
					y: Math.min(.86, r.y + r.height),
					width: .36,
					height: .13
				}
			});
		} else if (kind === "line") {
			const lines = items.map((item) => {
				const paths = item.rects.map((r) => [r.x, Math.min(1, r.x + r.width)].map((x) => ({
					x,
					y: Math.min(1, r.y + r.height)
				})));
				return {
					id: crypto.randomUUID(),
					kind: "ink",
					page: item.page,
					color: prefs.line,
					width: prefs.lineWidth,
					points: paths[0],
					paths
				};
			});
			if (!annotations.apply(lines)) return;
		} else {
			if (!annotations.apply(items.map((item) => ({
				...item,
				color: prefs.highlight
			})), [], true, book || destination)) return;
			if (book) {
				window.getSelection()?.removeAllRanges();
				if (await annotations.wait()) notify("Grifo adicionado ao caderno.");
			}
		}
		window.getSelection()?.removeAllRanges();
	}
	const panelToggle = import_react.useRef(null);
	const panelOpen = listOpen || tutorOpen;
	const pageMarks = import_react.useMemo(() => orderedAnnotations.filter((a) => a.page === page && a.kind === "highlight"), [orderedAnnotations, page]);
	const weakLinks = import_react.useMemo(() => new Set(documentCards.filter((c) => c.source_page === page && weak(c.memory)).map((c) => c.origin_annotation_id)), [documentCards, page]);
	const difficult = pageMarks.find((a) => weak(state.learning?.marks[a.id]) || weakLinks.has(a.id));
	const cue = useInvitation(initial.id, page, plainText, pageMarks.length > 0 || weakLinks.size > 0, !panelOpen && !gesturing && !optionsOpen && !searchOpen && !selection && !immersive && renderedPage === page && tutor?.page !== page);
	const [quick, setQuick] = import_react.useState(false);
	import_react.useEffect(() => {
		if (!annotating || folded || optionsOpen || selection || immersive || tool !== "select") return;
		const stage = shell.current?.querySelector(".pdf-stage");
		if (!stage) return;
		let start = stage.scrollTop;
		function compact() {
			if (stage && Math.abs(stage.scrollTop - start) > 150) fold(true);
		}
		stage.addEventListener("scroll", compact);
		return () => stage.removeEventListener("scroll", compact);
	}, [
		annotating,
		folded,
		optionsOpen,
		selection,
		immersive,
		tool,
		pdf
	]);
	const palette = usePdfPalette(userId, () => setOptionsOpen(false));
	const [keepOptions, retainOptions] = import_react.useState(false);
	import_react.useEffect(() => {
		if (optionsOpen) {
			retainOptions(true);
			return;
		}
		if (!keepOptions) return;
		const delay = motionTime(shell.current, "--menu-out");
		if (!delay) {
			retainOptions(false);
			return;
		}
		const timer = window.setTimeout(() => retainOptions(false), delay);
		return () => clearTimeout(timer);
	}, [optionsOpen, keepOptions]);
	function closePalette() {
		setOptionsOpen(false);
		(quick ? shell.current?.querySelector(".pdf-tool-button[data-tool][aria-pressed=true]") : optionsToggle.current)?.focus({ preventScroll: true });
	}
	const menuTool = penEraser ? "erase" : tool;
	import_react.useEffect(() => {
		if (quick && menuTool === "select" && optionsOpen) setOptionsOpen(false);
	}, [
		quick,
		menuTool,
		optionsOpen
	]);
	const quickTitle = menuTool === "erase" ? "Borracha" : menuTool === "text" ? "Caixa de texto" : menuTool === "ink" ? inkMode === "line" ? "Sublinhado" : "Caneta" : "Marca-texto";
	function toggleQuick() {
		setQuick(true);
		setOptionsOpen(!optionsOpen || !quick);
	}
	import_react.useEffect(() => {
		if (!immersive) return;
		const exit = (e) => {
			if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) {
				e.stopImmediatePropagation();
				exitFocus();
			}
		};
		window.addEventListener("keydown", exit);
		return () => window.removeEventListener("keydown", exit);
	}, [immersive, exitFocus]);
	function go(next) {
		if (!pdf) return;
		const target = Math.max(1, Math.min(pdf.numPages, Math.trunc(next)));
		setPage(target);
		viewport.current?.go(target);
	}
	function zoomBy(amount) {
		const current = zoom === "fit" ? 100 : Number(zoom);
		setZoom(String(Math.max(50, Math.min(200, current + amount))));
	}
	const failed = !!saveError || !!annotations.loadError || Object.values(annotations.operations).some((op) => op.error);
	const syncing = Object.keys(annotations.operations).length > 0 || saveState === "Salvando posição…";
	const positionSaved = annotations.loaded && saveState === "Posição salva na conta";
	const syncLabel = failed ? "Não salvo" : syncing ? "Salvando…" : positionSaved ? "Salvo" : "Carregando…";
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: shell,
		"data-immersive": immersive,
		"data-double": immersive && side,
		"data-reverse": side && reverse,
		"data-mini": side && mini,
		className: "pdf-reader pdf-reader-native pdf-reader-refined pdf-reader-clean " + (expanded ? "pdf-reader-expanded" : ""),
		"data-annotating": annotating,
		"data-active-tool": menuTool,
		role: expanded ? "dialog" : void 0,
		"aria-modal": expanded || void 0,
		"aria-label": expanded ? "Leitor de PDF em modo de foco" : void 0,
		tabIndex: -1,
		children: [
			immersive && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "exit-immersion",
				"aria-label": "Sair do modo imersivo",
				onClick: exitFocus,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(Minimize2, { size: 18 })
			}),
			syncFailed && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
				role: "status",
				children: "Preferências salvas apenas neste dispositivo."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("header", {
				className: "pdf-native-heading",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "icon-button",
						onClick: () => void leave(),
						"aria-label": "Voltar aos meus PDFs",
						title: "Meus PDFs",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { size: 20 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(BrandMark, { size: 26 }),
					/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						title: initial.title,
						children: initial.title
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "pdf-save-indicator",
						role: "status",
						title: saveError || annotations.loadError || syncLabel,
						"data-error": failed,
						"data-saved": syncLabel === "Salvo",
						"aria-atomic": "true",
						children: [failed ? /* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 16 }) : syncLabel === "Salvo" ? /* @__PURE__ */ import_jsx_runtime.jsx(CheckCircle2, { size: 16 }) : /* @__PURE__ */ import_jsx_runtime.jsx(RefreshCw, {
							className: "spin",
							size: 16
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: syncLabel })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(PdfReadingTimer, {
						pdf: initial,
						ready: !!pdf && !error,
						shell
					}, initial.id),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "pdf-native-actions",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								ref: searchToggle,
								className: "icon-button",
								disabled: !pdf,
								"aria-label": "Buscar no PDF",
								title: "Buscar no PDF (Ctrl/⌘ + F)",
								"aria-expanded": searchOpen,
								"aria-controls": "pdf-search-panel",
								onClick: () => {
									setSearchOpen((value) => !value);
									setSearchFocus(null);
								},
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Search, { size: 20 })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								className: "icon-button",
								disabled: gesturing,
								"aria-label": annotating ? "Ativar modo leitura" : "Mostrar ferramentas de anotação",
								title: annotating ? "Modo leitura" : "Anotar",
								"aria-pressed": annotating,
								onClick: () => {
									fold(false);
									setAnnotating((value) => !value);
									setTool("select");
									setOptionsOpen(false);
									if (annotating && !side) setListOpen(false);
								},
								children: /* @__PURE__ */ import_jsx_runtime.jsx(PenLine, { size: 20 })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								className: "icon-button",
								ref: panelToggle,
								"data-tutor-ready": annotating && !!cue,
								title: annotating && cue ? "Painel de estudo · Tutor disponível" : "Painel de estudo",
								"aria-label": annotating && cue ? "Painel de estudo · Tutor disponível" : "Painel de estudo",
								"aria-expanded": panelOpen && !mini,
								onClick: () => {
									if (mini) {
										minimize(false);
										return;
									}
									setListOpen(!panelOpen);
									setTutorOpen(false);
								},
								children: /* @__PURE__ */ import_jsx_runtime.jsx(List, { size: 20 })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
								className: "pdf-more-menu",
								ref: escapeRef((menu) => {
									if (!menu.open) return false;
									closeMore();
								}, moreMenu),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", {
									className: "icon-button",
									"aria-label": "Mais opções do documento",
									title: "Mais opções",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(MoreVertical, { size: 20 })
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pdf-more-body",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
											variant: "outline",
											disabled: !pdf || gesturing,
											onClick: () => {
												closeMore();
												if (side && !mini) doubleFocus();
												else {
													setExpanded(true);
													setTool("select");
													setAnnotating(false);
													setSearchOpen(false);
													setListOpen(false);
													setTutorOpen(false);
													immerse(true);
												}
											},
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Maximize2, { size: 17 }), "Modo imersivo"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
											variant: "outline",
											disabled: !pdf,
											onClick: () => {
												closeMore();
												setRotation((value) => (value + 90) % 360);
											},
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCw, { size: 17 }), "Girar página"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
											className: "pdf-page-text",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Texto da página ", renderedPage || page] }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: plainText.trim() || "Esta página não contém texto extraível." })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
											variant: "outline",
											onClick: () => {
												closeMore();
												minimize(false);
												setNotesTab("book");
												setTutorOpen(false);
												setListOpen(true);
											},
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 17 }), "Caderno ao lado"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
											variant: "outline",
											onClick: () => {
												closeMore();
												study();
											},
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 17 }), "Abrir cadernos"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
											onClick: closeMore,
											className: "text-action",
											href: `/api/pdfs/${initial.id}/content?download=1`,
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { size: 18 }), "Baixar PDF original"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
											variant: "outline",
											onClick: () => {
												closeMore();
												setExpanded(!expanded);
											},
											children: expanded ? "Restaurar leitor" : "Expandir leitor"
										})
									]
								})]
							})
						]
					})
				]
			}),
			searchOpen && pdf && /* @__PURE__ */ import_jsx_runtime.jsx(PdfSearch, {
				pdf,
				onFocus: setSearchFocus,
				onGo: go,
				onClose: () => {
					setSearchOpen(false);
					setSearchFocus(null);
					searchToggle.current?.focus();
				}
			}),
			saveError && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sync-warning",
				role: "alert",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 18 }),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: saveError }),
					saveConflict && pdf && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => {
							const d = pendingPosition(userId, initial.id);
							if (d) discardPosition(userId, initial.id, d);
							const target = saved.current.current_page;
							latest.current = {
								page: target,
								total: pdf.numPages
							};
							conflict.current = false;
							setSaveConflict(false);
							setSaveError("");
							go(target);
						},
						children: "Usar posição da conta"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => {
							conflict.current = false;
							setSaveConflict(false);
							persist({
								page,
								total: pdf.numPages
							});
						},
						children: "Salvar página atual"
					})] }),
					!saveConflict && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => {
							if (latest.current) persist(latest.current);
						},
						children: "Tentar salvar"
					})
				]
			}),
			passwordPrompt && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				className: "pdf-password",
				onSubmit: (event) => {
					event.preventDefault();
					submitPassword(password);
					setPassword("");
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: passwordPrompt.incorrect ? "Senha incorreta. Tente novamente." : "Este PDF está protegido. Informe a senha.",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "password",
							autoComplete: "off",
							value: password,
							onChange: (event) => setPassword(event.target.value),
							required: true
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "submit",
						children: "Abrir PDF"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "A senha é usada apenas nesta abertura e não é salva na conta." })
				]
			}),
			error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "pdf-render-error",
				role: "alert",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 24 }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: error }),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						onClick: () => void leave(),
						children: "Voltar aos meus PDFs"
					})
				]
			}),
			(toolError || annotations.loadError || annotations.notice) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sync-warning",
				role: "alert",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 18 }),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: toolError || annotations.loadError || annotations.notice }),
					annotations.loadError ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => void annotations.reload(),
						children: "Carregar anotações"
					}) : toolError ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "text-action",
						onClick: () => setToolError(""),
						children: "Fechar aviso"
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "text-action",
						onClick: annotations.clearNotice,
						children: "Fechar aviso"
					})
				]
			}),
			Object.entries(annotations.operations).filter(([, operation]) => operation.error).map(([id, operation]) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "sync-warning",
				role: "alert",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 18 }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Anotação não salva: ", operation.error] }),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => void annotations.retry(id),
						children: "Tentar salvar"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "text-action",
						onClick: () => annotations.discard(id),
						children: "Descartar alteração"
					})
				]
			}, id)),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "pdf-reader-workspace " + (listOpen ? "with-notes" : "") + (tutorOpen && !listOpen ? " with-tutor" : ""),
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "pdf-reading-main",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								...palette.handlers,
								className: "pdf-tools-region",
								"data-vertical": palette.vertical,
								"data-folded": folded,
								children: [folded && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									className: "palette-expand",
									"aria-label": "Expandir ferramentas",
									onClick: () => fold(false),
									children: /* @__PURE__ */ import_jsx_runtime.jsx(PenLine, { size: 20 })
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pdf-annotation-tools",
									role: "group",
									"aria-label": "Ferramentas. Arraste para encaixar ou use Alt e as setas.",
									children: [
										[
											{
												id: "select",
												label: "Ler e selecionar",
												icon: MousePointer2
											},
											{
												id: "highlight",
												label: "Marca-texto",
												icon: Highlighter
											},
											{
												id: "line",
												label: "Sublinhar",
												icon: Underline
											},
											{
												id: "ink",
												label: "Caneta",
												icon: PenLine
											},
											{
												id: "erase",
												label: "Borracha",
												icon: Eraser
											},
											{
												id: "text",
												label: "Caixa de texto",
												icon: Type
											}
										].map((item) => {
											const active = item.id === (menuTool === "ink" && inkMode === "line" ? "line" : menuTool);
											return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												"data-tool": item.id,
												className: "pdf-tool-button",
												"aria-label": item.label,
												title: item.label,
												"aria-pressed": active,
												"aria-expanded": item.id === "select" ? void 0 : active && optionsOpen && quick,
												disabled: gesturing || !pdf || item.id !== "select" && !annotations.loaded,
												onClick: () => {
													if (active) {
														if (menuTool === "select") setOptionsOpen(false);
														else toggleQuick();
														return;
													}
													setOptionsOpen(false);
													setToolError("");
													setTool(item.id === "line" ? "ink" : item.id);
													if (item.id === "ink" || item.id === "line") setInkMode(item.id === "line" ? "line" : "free");
												},
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(item.icon, { size: 20 }), active && item.id !== "select" && item.id !== "erase" && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "tool-swatch",
													"aria-hidden": "true",
													style: { background: pdfColorStyle(color).fill }
												})]
											}, item.id);
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pdf-history-controls",
											role: "group",
											"aria-label": "Histórico de alterações desta abertura",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												className: "pdf-tool-button",
												disabled: !annotations.canUndo || gesturing,
												onClick: annotations.undo,
												"aria-label": "Desfazer",
												title: "Desfazer (Ctrl/⌘ + Z)",
												"aria-keyshortcuts": "Control+z Meta+z",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { size: 20 })
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												className: "pdf-tool-button",
												disabled: !annotations.canRedo || gesturing,
												onClick: annotations.redo,
												"aria-label": "Refazer",
												title: "Refazer (Ctrl/⌘ + Shift + Z)",
												"aria-keyshortcuts": "Control+Shift+z Meta+Shift+z Control+y",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { size: 20 })
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											ref: optionsToggle,
											className: "pdf-tool-button",
											"aria-label": "Opções da barra",
											title: "Opções da barra",
											"aria-expanded": optionsOpen && !quick,
											"aria-controls": "pdf-context-tools",
											onClick: () => {
												setQuick(false);
												setOptionsOpen(quick || !optionsOpen);
											},
											children: /* @__PURE__ */ import_jsx_runtime.jsx(MoreVertical, { size: 20 })
										})
									]
								})]
							}),
							(optionsOpen || keepOptions) && (!quick || menuTool !== "select") && annotating && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "palette-popup",
								inert: !optionsOpen,
								ref: escapeRef(closePalette, palette.popup),
								children: quick ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "palette-quick",
									"data-tool": menuTool,
									role: "group",
									"aria-label": quickTitle,
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pdf-options-heading",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: quickTitle }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												className: "icon-button",
												"aria-label": "Fechar opções da ferramenta",
												onClick: closePalette,
												children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 18 })
											})]
										}),
										menuTool !== "erase" && /* @__PURE__ */ import_jsx_runtime.jsx(PdfColorPicker, {
											favorites: preferences.favorites,
											onFavoritesChange: (favorites) => updatePreferences({
												...preferences,
												favorites
											}),
											value: color,
											disabled: gesturing,
											onChange: setColor
										}),
										menuTool === "text" && /* @__PURE__ */ import_jsx_runtime.jsx(SizeControl, {
											font: true,
											value: prefs.font,
											change: (font) => patch({ font })
										}),
										menuTool === "ink" && /* @__PURE__ */ import_jsx_runtime.jsx(SizeControl, {
											value: inkWidth,
											change: setInkWidth
										}),
										menuTool === "erase" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
											className: "pdf-brush-width",
											children: ["Apagar ", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												"aria-label": "Modo da borracha",
												value: eraserMode,
												disabled: gesturing,
												onChange: (event) => setEraserMode(event.target.value),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "stroke",
													children: "Traço inteiro"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "area",
													children: "Apenas a área"
												})]
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("fieldset", {
											className: "eraser-sizes",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("legend", { children: "Tamanho da borracha" }), [
												12,
												24,
												40,
												64
											].map((size) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												"aria-pressed": size === eraserSize,
												disabled: gesturing,
												onClick: () => setEraserSize(size),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													"aria-hidden": "true",
													style: {
														width: size * .625,
														height: size * .625
													}
												}), {
													12: "Pequena",
													24: "Média",
													40: "Grande",
													64: "Extra"
												}[size]]
											}, size))]
										})] }),
										menuTool === "ink" && inkMode === "free" && /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
											className: "pdf-brush-width",
											children: ["Entrada ", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												"aria-label": "Entrada de anotação",
												value: inputMode,
												disabled: gesturing,
												onChange: (event) => setInputMode(event.target.value),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "pen",
													children: "Caneta · dedo navega"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "all",
													children: "Caneta e dedo anotam"
												})]
											})]
										})
									]
								}) : /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
									id: "pdf-context-tools",
									className: "pdf-context-tools",
									"aria-label": "Opções da barra",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pdf-options-heading",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Opções da barra" }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												className: "icon-button",
												"aria-label": "Fechar opções da ferramenta",
												onClick: closePalette,
												children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 20 })
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "palette-settings",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													variant: "outline",
													onClick: () => {
														fold(true);
														setOptionsOpen(false);
													},
													children: "Recolher"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													variant: "outline",
													onClick: palette.rotate,
													children: palette.vertical ? "Horizontal" : "Vertical"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													variant: "outline",
													onClick: palette.reset,
													children: "Centralizar no topo"
												})
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
											className: "pdf-brush-width",
											children: ["Entrada ", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												"aria-label": "Entrada de anotação",
												value: inputMode,
												disabled: gesturing,
												onChange: (event) => setInputMode(event.target.value),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "pen",
													children: "Caneta · dedo navega"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "all",
													children: "Caneta e dedo anotam"
												})]
											})]
										})
									]
								})
							}),
							pdf && engine ? /* @__PURE__ */ import_jsx_runtime.jsx(PdfContinuous, {
								positionKey: key + ":position",
								resume: initialPage === void 0 && initialY === void 0,
								initialY,
								searchFocus,
								ref: viewport,
								inputMode,
								pdf,
								engine,
								initialPage: Math.min(openingPage, pdf.numPages),
								zoom,
								rotation,
								tool,
								color,
								inkWidth,
								inkMode,
								eraserMode,
								eraserSize,
								onApply: applyMarks,
								spotlight: spot?.id,
								onGesture: setGesturing,
								onPenEraser: setPenEraser,
								annotations: annotations.items,
								pending: annotations.operations,
								enabled: annotations.loaded,
								onPage: displayed,
								onSelection: setSelection,
								onCreate: saveMark,
								onEdit: (item) => setEditing(item.kind === "text" && !item.text ? {
									...item,
									font_size: prefs.font
								} : item),
								onError: setToolError
							}) : error ? null : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "pdf-stage",
								children: passwordPrompt ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									role: "status",
									children: "Aguardando senha"
								}) : /* @__PURE__ */ import_jsx_runtime.jsx(Loading, {
									area: "page",
									progress
								})
							}),
							selection && !immersive && annotations.loaded && /* @__PURE__ */ import_jsx_runtime.jsx(QuickActions, {
								subject: initial.subject_id,
								read: () => viewport.current?.read().filter((a) => a.kind === "highlight") ?? [],
								act: action
							}),
							tutorEnabled && pdf && engine && !panelOpen && !selection && !optionsOpen && !searchOpen && (!annotating || tool === "select") && renderedPage === page && !!plainText.trim() && /* @__PURE__ */ import_jsx_runtime.jsx(QuickTutor, {
								pdf: initial.id,
								page,
								text: plainText,
								cue,
								expand: (warmup) => {
									if (immersive) exitFocus();
									setTutor({
										page,
										text: plainText,
										warmup
									});
									setTutorOpen(true);
								}
							}, JSON.stringify([
								initial.id,
								page,
								plainText
							])),
							message && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								role: "status",
								className: "pdf-toast",
								children: message
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pdf-reader-status",
								"data-visible": !preferences.controlsHidden || minimalControlsVisible || jump,
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "pdf-minimal-pages",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												className: "icon-button",
												disabled: !pdf || page <= 1,
												onClick: () => go(page - 1),
												"aria-label": "Página anterior",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { size: 18 })
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												className: "pdf-position-chip",
												disabled: !pdf,
												onClick: () => setJump(true),
												"aria-label": `Página ${page} de ${pdf?.numPages}. Ir para página`,
												"aria-haspopup": "dialog",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														style: { width: String(pdf?.numPages ?? 1).length + "ch" },
														children: page
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														"aria-hidden": "true",
														children: "/"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: pdf?.numPages ?? "—" })
												]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												className: "icon-button",
												disabled: !pdf || page >= pdf.numPages,
												onClick: () => go(page + 1),
												"aria-label": "Próxima página",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 18 })
											})
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										className: "icon-button step-zoom",
										"aria-label": "Diminuir zoom",
										onClick: () => zoomBy(-25),
										children: "−"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
										className: "pdf-minimal-zoom",
										"aria-label": "Zoom de leitura",
										value: zoom,
										disabled: !pdf,
										onChange: (event) => setZoom(event.target.value),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "fit",
											children: "Ajustar"
										}), [
											50,
											75,
											100,
											125,
											150,
											175,
											200
										].map((value) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
											value,
											children: [value, "%"]
										}, value))]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										className: "icon-button step-zoom",
										"aria-label": "Aumentar zoom",
										onClick: () => zoomBy(25),
										children: "+"
									})
								]
							})
						]
					}),
					side && mini && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "sb-restore",
						title: "Restaurar caderno",
						"aria-label": "Restaurar caderno",
						onClick: () => minimize(false),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(NotebookPen, { size: 21 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
						className: "study-dock",
						"data-book": side,
						hidden: !panelOpen || side && mini,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(DockDivider, {
								onRatio,
								userId: side ? key : userId,
								book: side,
								reverse: side && reverse
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "dock-tabs",
								children: [
									"outline",
									"annotations",
									"book",
									"cards",
									"tutor"
								].filter((k) => k !== "tutor" || tutorEnabled).map((key, i) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									"aria-pressed": key === "tutor" ? tutorOpen && !listOpen : listOpen && notesTab === key,
									disabled: key === "tutor" && (renderedPage !== page || !plainText.trim()),
									onClick: () => {
										if (key === "tutor") {
											if (!tutorOpen || listOpen) openPageTutor();
										} else {
											setNotesTab(key);
											setTutorOpen(false);
											setListOpen(true);
										}
									},
									children: [
										"Sumário",
										"Grifos",
										"Cadernos",
										"Flashcards",
										"Tutor"
									][i]
								}, key))
							}),
							tutor && tutorOpen && !listOpen && tutor.page !== page && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "tutor-switch",
								role: "status",
								children: [
									"Sessão da página ",
									tutor.page,
									".",
									/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
										disabled: renderedPage !== page || !plainText.trim(),
										onClick: openPageTutor,
										children: ["Estudar página ", page]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
										variant: "outline",
										onClick: () => go(tutor.page),
										children: ["Voltar à página ", tutor.page]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
										variant: "outline",
										onClick: () => setTutorOpen(false),
										children: "Fechar"
									})
								]
							}),
							tutorEnabled && tutor && /* @__PURE__ */ import_jsx_runtime.jsx(PdfTutor, {
								warmup: tutor.warmup,
								resume: (p, text, excerpt, pages) => {
									go(p);
									setTutor({
										page: p,
										text,
										excerpt,
										pages
									});
								},
								locate: (quote) => {
									const link = pageMarks.find((m) => m.kind === "highlight" && m.quote.includes(quote));
									if (link) locate(link.id);
									else {
										go(tutor.page);
										setSearchFocus({
											page: tutor.page,
											query: quote,
											occurrence: 0
										});
									}
									if (window.matchMedia("(max-width:759px)").matches) setTutorOpen(false);
								},
								pages: tutor.pages,
								pdfId: initial.id,
								focus: tutor.page === page && !tutor.excerpt && difficult?.kind === "highlight" ? difficult.quote : void 0,
								title: initial.title,
								page: tutor.page,
								text: tutor.text,
								excerpt: tutor.excerpt,
								open: tutorOpen && !listOpen && tutor.page === page,
								onClose: () => setTutorOpen(false),
								onReset: () => {
									setTutor(null);
									setTutorOpen(false);
								}
							}, JSON.stringify(tutor)),
							side && /* @__PURE__ */ import_jsx_runtime.jsx(PdfNotebook, {
								minimize: () => minimize(true),
								reverse,
								flip: () => flip((x) => !x),
								focus: doubleFocus,
								documents,
								origin: consult?.origin,
								consult: (id, target) => void consultPdf(id, target),
								storage: key + ":panel",
								target,
								follow,
								sync: setFollow,
								pdf: initial,
								page,
								ordered: orderedAnnotations,
								annotations,
								book,
								choose: chooseBook,
								colors: preferences.favorites,
								open: locate,
								card: createCard,
								full: () => void study(),
								close: () => {
									setListOpen(false);
									panelToggle.current?.focus();
								}
							}),
							listOpen && notesTab !== "book" && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
								"data-tab": notesTab,
								id: "pdf-annotation-list",
								className: "pdf-annotation-list",
								tabIndex: -1,
								ref: escapeRef(() => {
									setListOpen(false);
									panelToggle.current?.focus();
								}),
								"aria-label": "Anotações e flashcards deste PDF",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "pdf-annotation-list-heading",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: notesTab === "outline" ? "Sumário" : notesTab === "cards" ? "Flashcards deste PDF" : "Grifos e notas" }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											className: "icon-button",
											"aria-label": "Fechar painel de anotações e flashcards",
											onClick: () => {
												setListOpen(false);
												panelToggle.current?.focus();
											},
											children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 18 })
										})]
									}),
									notesTab === "cards" && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										className: "text-action",
										onClick: () => void showCards(),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { size: 15 }), "Abrir coleção completa"]
									}),
									notesTab === "annotations" && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										className: "text-action",
										disabled: !annotations.loaded || !!Object.keys(annotations.operations).length,
										onClick: () => void annotations.reload(),
										title: "Atualizar mantendo as ações compatíveis",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(RefreshCw, { size: 15 }), "Atualizar grifos"]
									}),
									notesTab === "outline" ? pdf && /* @__PURE__ */ import_jsx_runtime.jsx(PdfOutline, {
										pdf,
										onGo: go
									}) : notesTab === "annotations" ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [!annotations.loaded ? annotations.loadError ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										role: "alert",
										children: annotations.loadError
									}) : /* @__PURE__ */ import_jsx_runtime.jsx(Loading, {
										area: "panel",
										label: "Carregando anotações"
									}) : !annotations.items.length ? /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Suas marcações, caixas de texto e sublinhados aparecerão aqui." }) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", { children: orderedAnnotations.slice(0, listLimit).map((item) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", { children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "pdf-annotation-swatch",
											style: { background: pdfColorStyle(item.color).fill }
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											className: "pdf-annotation-link",
											onClick: () => go(item.page),
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [
												annotationLabel(item),
												" · página ",
												item.page
											] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: item.kind === "highlight" ? item.quote : item.kind === "text" ? item.text : pdfColorStyle(item.color).label + " · " + (item.paths ? "traço recortado" : item.points.length === 2 ? "linha reta" : "traço à mão livre") })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pdf-annotation-card-actions",
											children: [
												item.kind === "highlight" && item.quote.trim() && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
													className: "text-action",
													onClick: () => {
														setTutor({
															page: item.page,
															text: item.quote,
															excerpt: true
														});
														setListOpen(false);
														setTutorOpen(true);
													},
													children: "Praticar este trecho"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("button", {
													className: "text-action",
													disabled: !!annotations.operations[item.id],
													onClick: () => setEditing(annotations.annotationPayload(item)),
													children: "Editar"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													"data-function": "practice",
													className: "text-action",
													disabled: !!annotations.operations[item.id],
													onClick: () => createCard(item.id),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { size: 15 }), "Criar flashcard"]
												}),
												state.flashcards.some((card) => card.origin_annotation_id === item.id) && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "pdf-pending-label",
													children: [state.flashcards.filter((card) => card.origin_annotation_id === item.id).length, " cartão(ões)"]
												})
											]
										}),
										annotations.operations[item.id] && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "pdf-pending-label",
											children: annotations.operations[item.id].error ? "Não salva" : "Salvando…"
										})
									] }, item.id)) }), annotations.items.length > listLimit && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => setListLimit((n) => n + 100),
										children: "Mostrar mais anotações"
									})] }) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										"data-function": "practice",
										className: "pdf-side-cards",
										children: [
											documentCards.length ? documentCards.slice(0, cardLimit).map((card) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", { children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "flashcard-side-label",
													children: "PERGUNTA"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: card.front }),
												/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Ver resposta" }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: card.back })] }),
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													className: "text-action",
													onClick: () => go(card.source_page),
													children: ["Ver página ", card.source_page]
												})
											] }, card.id)) : /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Este PDF ainda não tem flashcards. Escolha uma anotação para criar o primeiro." }),
											documentCards.length > cardLimit && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
												variant: "outline",
												onClick: () => setCardLimit((n) => n + 30),
												children: "Mostrar mais cartões"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
												variant: "outline",
												onClick: () => setNotesTab("annotations"),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 16 }), "Criar a partir de uma anotação"]
											})
										]
									})
								]
							})
						]
					})
				]
			}),
			jump && pdf && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Ir para página",
				onClose: () => setJump(false),
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					className: "reader-jump",
					onSubmit: (event) => {
						event.preventDefault();
						const target = Number(new FormData(event.currentTarget).get("page"));
						if (Number.isInteger(target) && target >= 1 && target <= pdf.numPages) {
							go(target);
							setJump(false);
						}
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							"aria-label": "Página",
							"data-dialog-focus": true,
							onFocus: (e) => e.currentTarget.select(),
							required: true,
							name: "page",
							type: "number",
							inputMode: "numeric",
							min: 1,
							max: pdf.numPages,
							defaultValue: page
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["de ", pdf.numPages] }),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "submit",
							children: "Ir"
						})
					]
				})
			}),
			cardSource && /* @__PURE__ */ import_jsx_runtime.jsx(FlashcardEditor, {
				source: cardSource,
				onClose: () => setCardSource(null)
			}),
			preferenceError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				className: "form-warning",
				children: preferenceError
			}),
			editing && /* @__PURE__ */ import_jsx_runtime.jsx(ReaderEditor, {
				rotation,
				favorites: preferences.favorites,
				onFavoritesChange: (favorites) => updatePreferences({
					...preferences,
					favorites
				}),
				input: editing,
				existing: annotations.items.some((item) => item.id === editing.id),
				onCreateFlashcard: annotations.items.some((item) => item.id === editing.id) && !annotations.operations[editing.id] ? () => createCard(editing.id) : void 0,
				onClose: () => setEditing(null),
				onSave: annotations.save,
				onDelete: () => annotations.remove(editing.id)
			}, editing.id)
		]
	});
}
export { DocumentReader as default };
