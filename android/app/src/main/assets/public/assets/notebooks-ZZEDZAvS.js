const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/editorial-word-B82X_d3-.js","assets/notebook-review-CXYjj8We.js","assets/index-B3mWQTZy.js","assets/index-DX4NQOUu.css","assets/practice-ClUQ-2Q1.js","assets/flashcards-Dg8pBmH6.js","assets/flashcards-Cp7x94HU.css","assets/pdf-annotations-2VarKZUE.js","assets/tutor-profile-DDH03AVd.js","assets/notebook-review-CU4txVwr.css"])))=>i.map(i=>d[i]);
import { A as Copy, B as FolderOpen, C as Brain, Ct as Star, D as ChevronLeft, Dt as Type, F as FileDown, G as Layers, H as Highlighter, I as FileText, O as ChevronRight, Pt as escapeRef, R as Folder, St as SquareCheck, U as Inbox, Ut as useFavorites, W as Infinity$1, Wt as require_jsx_runtime, Xt as __toESM, Yt as require_react, _t as Search, at as Palette, bt as SlidersHorizontal, c as Modal, d as Button, dt as Plus, f as useApp, ft as Printer, i as Empty, it as NotebookPen, j as Download, jt as X, k as Clock3, ot as PanelLeft, qt as selectedRows, s as Loading, t as __vitePreload, vt as Settings2, w as Check } from "./index-B3mWQTZy.js";
import { FlashcardEditor, n as LibraryMenu } from "./flashcards-Dg8pBmH6.js";
import { _ as defaults, a as Editorial, c as exportPassages, d as parseLinks, g as cue, h as categories, l as markdownNotes, n as PdfTutor, o as ReadingOptions, r as NotebookNotes, s as composePassages, t as NotebookReview, u as notebookSummary, v as uniqueRows, w as BookWindow } from "./notebook-review-CXYjj8We.js";
import { f as pdfColorStyle, m as pdfReaderPreferencesKey, t as DEFAULT_PDF_FAVORITES, u as parsePdfReaderPreferences } from "./pdf-annotations-2VarKZUE.js";
import { n as useTutorProfile } from "./tutor-profile-DDH03AVd.js";
// components/estudapro/notebook-scroll.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function useNotebookScroll(enabled, base, more, query, offset, paused) {
	const [tail, setTail] = import_react.useState(null);
	const [phase, setPhase] = import_react.useState("idle");
	const origin = import_react.useRef({
		base,
		query,
		offset
	});
	const seen = import_react.useRef(/* @__PURE__ */ new Set());
	const edge = import_react.useRef(null);
	const current = enabled && tail?.base === base ? tail : null;
	const next = current?.next ?? offset + 30;
	const available = current?.more ?? more;
	const ready = enabled && !paused && !!base && available;
	const sameBase = origin.current.base === base && origin.current.query === query && origin.current.offset === offset;
	import_react.useEffect(() => {
		origin.current = {
			base,
			query,
			offset
		};
		seen.current = new Set(enabled ? base?.map((row) => row.id) : []);
		setTail(null);
		setPhase("idle");
	}, [
		base,
		query,
		offset,
		enabled
	]);
	import_react.useEffect(() => {
		if (!ready || phase !== "idle" || !edge.current || typeof IntersectionObserver === "undefined") return;
		let live = true;
		const observer = new IntersectionObserver((entries) => {
			if (live && entries.some((entry) => entry.isIntersecting)) setPhase("fetch");
		}, { rootMargin: "0px 0px 600px 0px" });
		observer.observe(edge.current);
		return () => {
			live = false;
			observer.disconnect();
		};
	}, [
		ready,
		phase,
		next,
		base
	]);
	import_react.useEffect(() => {
		if (!sameBase || !ready || !base || phase !== "fetch") return;
		const controller = new AbortController();
		const { signal } = controller;
		async function append(first) {
			try {
				const response = await fetch("/api/notebooks?" + query + "&offset=" + next, {
					cache: "no-store",
					signal
				});
				if (!response.ok) throw Error();
				const data = await response.json();
				if (signal.aborted) return;
				const items = current?.items ?? first;
				const additions = data.rows.filter((row) => {
					if (seen.current.has(row.id)) return false;
					seen.current.add(row.id);
					return true;
				});
				setTail({
					base: first,
					items: items.concat(additions),
					next: next + data.rows.length,
					more: data.more && data.rows.length > 0
				});
				setPhase("idle");
			} catch {
				if (!signal.aborted) setPhase("error");
			}
		}
		append(base);
		return () => controller.abort();
	}, [
		base,
		ready,
		phase,
		next,
		query,
		current,
		sameBase
	]);
	return {
		items: current?.items ?? base,
		footer: enabled && base?.length ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			ref: edge,
			className: "ed-edge",
			role: "status",
			"aria-busy": phase === "fetch",
			children: !available ? "Fim dos grifos" : phase === "fetch" ? "Carregando mais grifos…" : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "paper-toggle",
				onClick: () => setPhase("fetch"),
				children: phase === "error" ? "Falha ao carregar. Tentar novamente" : "Carregar mais grifos"
			})
		}) : null
	};
}
// components/estudapro/notebook-color.tsx
function NotebookColor({ targets, userId, labels, save, close, reload }) {
	const [busy, setBusy] = import_react.useState(false), [error, setError] = import_react.useState("");
	const [palette] = import_react.useState(() => {
		let favorites = [];
		try {
			favorites = parsePdfReaderPreferences(localStorage.getItem(pdfReaderPreferencesKey(userId))).favorites;
		} catch {}
		return [.../* @__PURE__ */ new Set([
			...favorites,
			...DEFAULT_PDF_FAVORITES,
			"#f97316",
			"#ef4444",
			"#14b8a6",
			...targets.map((t) => t.color)
		])];
	});
	const [color, select] = import_react.useState(() => targets.every((t) => t.color === targets[0].color) ? targets[0].color : null);
	const changed = targets.filter((t) => t.color !== color);
	async function confirm() {
		if (!color || !changed.length || busy) return;
		setBusy(true);
		setError("");
		try {
			await save(color, changed);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Não foi possível salvar a cor.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
		title: "Alterar cor",
		description: targets.length === 1 ? "A nova cor aparecerá no leitor e nos cadernos que usam este grifo." : "A nova cor será aplicada a " + targets.length + " grifos no leitor e nos cadernos.",
		onClose: () => {
			if (!busy) close();
		},
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "nb-color-grid",
				role: "group",
				"aria-label": "Cores do marca-texto",
				children: palette.map((c) => {
					const style = pdfColorStyle(c);
					return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						disabled: busy,
						"aria-pressed": color === c,
						onClick: () => select(c),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							style: {
								backgroundColor: style.fill,
								color: style.paper === "#ffffff" ? "white" : "#171717"
							},
							children: color === c && /* @__PURE__ */ import_jsx_runtime.jsx(Check, { size: 18 })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [style.label, labels[c] && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: labels[c] })] })]
					}, c);
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
				className: "nb-color-custom",
				children: ["Cor personalizada", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
					type: "color",
					disabled: busy,
					value: pdfColorStyle(color ?? "yellow").fill,
					onChange: (e) => select(e.target.value)
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "nb-color-preview",
				children: /* @__PURE__ */ import_jsx_runtime.jsx("mark", {
					style: {
						background: color ? "color-mix(in srgb," + pdfColorStyle(color).fill + " 35%, transparent)" : "transparent",
						color: "inherit"
					},
					children: targets[0].quote
				})
			}),
			error && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
				role: "alert",
				children: [
					error,
					" ",
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "text-action",
						onClick: reload,
						children: "Atualizar grifos"
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "form-footer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "outline",
					disabled: busy,
					onClick: close,
					children: "Cancelar"
				}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					disabled: busy || !color || !changed.length,
					onClick: () => void confirm(),
					children: busy ? "Salvando…" : "Aplicar cor"
				})]
			})
		]
	});
}
// components/estudapro/notebooks.tsx
var blank = {
	filter: "",
	color: "",
	section: "",
	subject: "",
	book: "",
	q: "",
	offset: 0,
	anchor: ""
};
var positions = /* @__PURE__ */ new Map();
async function api(url, init) {
	const res = await fetch("/api/notebooks" + url, {
		cache: "no-store",
		...init
	});
	const d = await res.json();
	if (!res.ok) throw Error(d.error || "Falha ao consultar os cadernos.");
	return d;
}
function Notebooks() {
	const { enabled: tutorEnabled } = useTutorProfile("", 0);
	const { state, navigate, userId } = useApp(), [v, set] = import_react.useState(() => positions.get(userId) ?? blank), [meta, M] = import_react.useState(null), [rows, R] = import_react.useState(null), [more, P] = import_react.useState(false), [error, E] = import_react.useState(""), [msg, G] = import_react.useState(""), [rev, V] = import_react.useState(0), [ids, setIds] = import_react.useState(() => positions.get(userId)?.selection ?? []), [dest, D] = import_react.useState(""), [name, N] = import_react.useState(""), [create, C] = import_react.useState(false), [busy, B] = import_react.useState(false), [card, F] = import_react.useState(null);
	const store = "estudapro:editorial:" + userId;
	const [options, update] = import_react.useState(() => {
		const initial = {
			infinite: false,
			prefs: defaults,
			labels: categories,
			stars: [],
			covers: {}
		};
		try {
			const saved = JSON.parse(localStorage.getItem(store) || "{}");
			return {
				...initial,
				...saved,
				prefs: {
					...defaults,
					...saved.prefs
				}
			};
		} catch {
			return initial;
		}
	});
	import_react.useEffect(() => {
		try {
			localStorage.setItem(store, JSON.stringify(options));
		} catch {
			E("Não foi possível salvar as preferências neste dispositivo.");
		}
	}, [options, store]);
	const [shelfView, setShelfView] = import_react.useState("subjects");
	const [bookQuery, setBookQuery] = import_react.useState("");
	const [library, toggleLibrary] = import_react.useState(() => !positions.get(userId)?.reading && typeof window !== "undefined" && window.innerWidth >= 1150);
	const [appearance, showAppearance] = import_react.useState(false), [finder, find] = import_react.useState(""), [insert, setInsert] = import_react.useState(""), [noteBook, setNoteBook] = import_react.useState(""), [tutor, setTutor] = import_react.useState(null);
	const [choosing, choose] = import_react.useState(false);
	const { ids: stars, set: syncFavorite, confirmed } = useFavorites("mark");
	const starKey = v.filter === "stars" ? stars.length > 120 ? "account" : stars.join(",") : "";
	const filters = [
		["", "Todos os grifos"],
		["stars", "Favoritos"],
		["recent", "Recentes"],
		["free", "Sem classificação"],
		["hard", "Com dificuldade"]
	];
	function favorite(id) {
		syncFavorite(id, !stars.includes(id));
		if (v.filter === "stars") change({});
	}
	function open(r) {
		const pageIndex = Math.max(0, visible.findIndex((x) => x.id === r.id));
		positions.set(userId, {
			...v,
			offset: review ? v.offset : v.offset + 30 * Math.floor(pageIndex / 30),
			anchor: r.id,
			review,
			reading: composed,
			selection: review ? ids : []
		});
		navigate("pdf", {
			id: r.pdf_id,
			page: r.page,
			mark: r.id
		});
	}
	function act(action, r, text) {
		if (action === "pdf") open(r);
		if (action === "card") F({
			pdf: {
				id: r.pdf_id,
				title: r.title
			},
			annotation: {
				...r,
				quote: text,
				kind: "highlight",
				rects: [],
				created_at: "",
				updated_at: ""
			}
		});
		if (tutorEnabled && action === "tutor") setTutor({
			r,
			text
		});
		if (action === "note") {
			setInsert("“" + text + "” — " + r.title + " · p. " + r.page);
			setNoteBook(v.book);
			if (v.book) showNotes(true);
			else choose(true);
		}
	}
	const [panel, setPanel] = import_react.useState(null);
	const searchInput = import_react.useRef(null), searchButton = import_react.useRef(null);
	const activeCount = Number(!!v.color) + Number(!!v.section);
	const filteredEmpty = !!(activeCount || v.q || v.filter);
	function closeSearch() {
		organizing(false);
		setPanel(null);
		searchButton.current?.focus();
	}
	const [manage, setManage] = import_react.useState(false), [forSelection, createForSelection] = import_react.useState(false);
	const [notice, notify] = import_react.useState("");
	const press = import_react.useRef(null);
	const held = import_react.useRef(/* @__PURE__ */ new Map());
	function I(next) {
		held.current = next.length ? selectedRows(next, visible, v.offset, held.current) : /* @__PURE__ */ new Map();
		setIds(next);
	}
	function clearMarks() {
		I([]);
		notify("");
		D("");
		setSectionName("");
	}
	const [organize, organizing] = import_react.useState(false);
	const [notesOpen, showNotes] = import_react.useState(false), [copyFallback, setCopyFallback] = import_react.useState("");
	const [review, setReview] = import_react.useState(() => positions.get(userId)?.review ?? false), [rename, setRename] = import_react.useState(false), [sectionName, setSectionName] = import_react.useState(""), [sections, setSections] = import_react.useState([]);
	import_react.useEffect(() => {
		let live = true;
		setSections([]);
		if (v.book) api("?sections=" + v.book).then((d) => {
			if (live) setSections(d.sections.map((x) => x.section));
		}).catch((e) => {
			if (live) E(e.message);
		});
		return () => {
			live = false;
		};
	}, [v.book, rev]);
	const subject = v.subject || null, books = meta?.books.filter((b) => b.subject_id === subject) ?? [];
	function change(p) {
		if (review) {
			positions.delete(userId);
			setReview(false);
		}
		set({
			...v,
			..."subject" in p ? {
				filter: "",
				color: ""
			} : {},
			offset: 0,
			anchor: "",
			..."book" in p ? { section: "" } : {},
			...p
		});
		R(null);
		if (!("offset" in p && Object.keys(p).length === 1)) clearMarks();
		G("");
	}
	import_react.useEffect(() => {
		let live = true;
		E("");
		api("").then((d) => {
			if (live) M(d);
		}).catch((e) => {
			if (live) E(e.message);
		});
		return () => {
			live = false;
		};
	}, [rev]);
	async function save(payload) {
		B(true);
		E("");
		try {
			const d = await api("", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload)
			});
			if (create && forSelection) {
				createForSelection(false);
				C(false);
				N("");
				D(d.id);
				setManage(true);
				M((old) => old ? {
					...old,
					books: [...old.books, {
						id: d.id,
						name: name.trim(),
						subject_id: subject,
						n: 0
					}]
				} : old);
				return;
			}
			V((x) => x + 1);
			clearMarks();
			setManage(false);
			if (create) {
				C(false);
				N("");
				setBookQuery("");
				setShelfView("books");
				change({
					book: d.id,
					filter: "",
					color: ""
				});
				if (insert) {
					setNoteBook(d.id);
					showNotes(true);
				}
				G("Caderno criado. Em Todos os grifos, selecione os trechos para adicionar.");
			} else {
				setRename(false);
				G("Alterações salvas.");
			}
		} catch (e) {
			E(e.message);
		} finally {
			B(false);
		}
	}
	async function copySummary(one) {
		const chosen = one ? [one] : selected;
		if (!chosen.length) return;
		const { text, html } = output() ?? notebookSummary(chosen, state.subjects.find((s) => s.id === subject)?.name ?? "", books.find((b) => b.id === v.book)?.name);
		G("");
		try {
			await navigator.clipboard.write([new ClipboardItem({
				"text/plain": new Blob([text], { type: "text/plain" }),
				"text/html": new Blob([html], { type: "text/html" })
			})]);
		} catch {
			try {
				await navigator.clipboard.writeText(text);
			} catch {
				setCopyFallback(text);
				return;
			}
		}
		if (ids.length && !composed) {
			notify("Copiado");
			return;
		}
		G(chosen.length === 1 ? "Resumo copiado com 1 grifo." : "Resumo copiado com " + chosen.length + " grifos.");
	}
	const [reviewSelection, selectReview] = import_react.useState(() => positions.get(userId)?.selection ?? []);
	const [reviewBusy, lockReview] = import_react.useState(false);
	function toggleReview() {
		if (reviewBusy) return;
		if (review) {
			positions.delete(userId);
			setReview(false);
			if (v.filter === "hard") change({});
		} else {
			selectReview(ids.length ? selected.map((r) => r.id) : []);
			setReview(true);
			organizing(false);
			window.scrollTo({ top: 0 });
		}
	}
	const count = (s) => meta?.counts.find((x) => x.subject_id === s)?.n ?? 0;
	const title = books.find((b) => b.id === v.book)?.name || "Todos os grifos";
	const discipline = state.subjects.find((s) => s.id === subject)?.name || "Sem disciplina";
	const [mode, setMode] = import_react.useState(positions.get(userId)?.reading ? "Coeso" : "Original");
	const infinite = !!options.infinite;
	const query = new URLSearchParams({
		filter: v.filter,
		ids: starKey,
		color: v.color,
		subject: v.subject,
		book: v.book,
		section: v.section,
		q: v.q
	}).toString();
	import_react.useEffect(() => {
		const controller = new AbortController(), { signal } = controller;
		let frame = 0;
		const start = window.setTimeout(async () => {
			try {
				const d = await api("?" + query + "&offset=" + v.offset, { signal });
				if (signal.aborted) return;
				R(d.rows);
				P(d.more);
				if (v.anchor) frame = requestAnimationFrame(() => document.getElementById("grifo-" + v.anchor)?.scrollIntoView({ block: "center" }));
			} catch (e) {
				if (!signal.aborted) E(e.message);
			}
		}, v.q && !v.offset && !v.anchor ? 180 : 0);
		return () => {
			clearTimeout(start);
			cancelAnimationFrame(frame);
			controller.abort();
		};
	}, [
		v,
		rev,
		query,
		starKey === "account" ? confirmed : 0
	]);
	const scroll = useNotebookScroll(infinite, rows, more, query, v.offset, review || mode !== "Original" && ids.length > 0);
	const [palette, setPalette] = import_react.useState(null);
	const [updates, setUpdates] = import_react.useState({});
	const [editing, edit] = import_react.useState(null), [draft, write] = import_react.useState(""), [noteError, failNote] = import_react.useState("");
	async function saveComment() {
		if (!editing || busy) return;
		B(true);
		failNote("");
		const comment = draft.trim();
		try {
			await api("", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					op: "comment",
					id: editing.id,
					revision: editing.revision,
					comment
				})
			});
			setUpdates((old) => ({
				...old,
				[editing.id]: {
					color: editing.color,
					revision: editing.revision + 1,
					comment
				}
			}));
			edit(null);
			notify(comment ? "Nota salva" : "Nota removida");
			if (v.q) V((n) => n + 1);
		} catch (e) {
			failNote(e instanceof Error ? e.message : "Não foi possível salvar.");
		} finally {
			B(false);
		}
	}
	const visible = import_react.useMemo(() => (scroll.items ?? []).map((r) => {
		const patch = updates[r.id];
		return patch && patch.revision > r.revision ? {
			...r,
			...patch
		} : r;
	}), [scroll.items, updates]);
	import_react.useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => notify(""), 5e3);
		return () => clearTimeout(timer);
	}, [notice]);
	import_react.useEffect(() => {
		if (!ids.length || review || mode !== "Original") return;
		function escape(e) {
			if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]") && !(e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]"))) clearMarks();
		}
		document.addEventListener("keydown", escape);
		return () => document.removeEventListener("keydown", escape);
	}, [
		ids.length,
		review,
		mode
	]);
	function toggleMark(id, range = false) {
		const next = new Set(ids);
		const anchor = visible.findIndex((r) => r.id === ids.at(-1));
		const target = visible.findIndex((r) => r.id === id);
		if (range && anchor >= 0 && target >= 0) for (const row of visible.slice(Math.min(anchor, target), Math.max(anchor, target) + 1)) next.add(row.id);
		else if (next.has(id)) next.delete(id);
		else next.add(id);
		if (next.size > 30) {
			notify("Máximo: 30");
			return;
		}
		if (!next.size) {
			clearMarks();
			return;
		}
		notify("");
		I([...next]);
	}
	async function recolor(color, changed) {
		const items = changed.map(({ id, revision }) => ({
			id,
			revision
		}));
		await api("", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				op: "color",
				items,
				color
			})
		});
		setUpdates((previous) => {
			const next = { ...previous };
			for (const item of items) next[item.id] = {
				...next[item.id],
				color,
				revision: item.revision + 1
			};
			return next;
		});
		setPalette(null);
		if (v.color && !review) change({});
		else if (v.color && review) V((x) => x + 1);
		if (ids.length && !v.color) {
			notify("Cor salva");
			return;
		}
		G(changed.length === 1 ? "Cor do grifo atualizada." : "Cor atualizada em " + changed.length + " grifos.");
	}
	const samePdf = visible.every((r) => r.pdf_id === visible[0].pdf_id);
	const batch = visible.slice(0, 30);
	function switchScroll() {
		update({
			...options,
			infinite: !infinite,
			prefs: {
				...options.prefs,
				paged: false
			}
		});
	}
	const groups = [];
	for (const row of visible) {
		const group = groups.at(-1);
		if (group && group.first.pdf_id === row.pdf_id && group.first.section === row.section && group.first.page === row.page) group.items.push(row);
		else groups.push({
			first: row,
			items: [row]
		});
	}
	const [generation, updateGeneration] = import_react.useState(null);
	const request = import_react.useRef(null);
	const marked = import_react.useMemo(() => new Set(ids), [ids]);
	const starred = import_react.useMemo(() => new Set(stars), [stars]);
	const selected = import_react.useMemo(() => {
		const picked = ids.length ? selectedRows(ids, visible, v.offset, held.current) : null;
		return picked ? [...picked.values()].sort((a, b) => a.order - b.order).map(({ row, order }) => {
			const patch = updates[row.id];
			return {
				...row,
				...patch && patch.revision > row.revision ? patch : {},
				order
			};
		}) : visible.map((r, order) => ({
			...r,
			order
		}));
	}, [
		ids,
		visible,
		v.offset,
		updates
	]);
	const outside = ids.length ? ids.length - visible.filter((r) => marked.has(r.id)).length : 0;
	const key = import_react.useMemo(() => JSON.stringify([selected.map((r) => [r.id, r.revision])]), [selected]);
	const result = generation?.key === key ? generation : null;
	const pending = !!result && !result.error && !result.plan;
	const smart = !review && mode === "Inteligente";
	const composed = !review && mode !== "Original";
	const plan = smart ? result?.plan : void 0;
	const passages = import_react.useMemo(() => {
		if (!composed) return [];
		const distinct = uniqueRows(selected);
		return composePassages(distinct, plan ? distinct.map((r) => plan[selected.indexOf(r)]) : void 0);
	}, [
		composed,
		selected,
		plan
	]);
	const output = () => composed ? exportPassages(passages, discipline, title, options.prefs.justify) : null;
	import_react.useEffect(() => {
		updateGeneration((old) => old?.plan && old.key === key ? old : null);
		return () => request.current?.abort();
	}, [
		key,
		mode,
		review
	]);
	async function generate() {
		if (!selected.length || pending) return;
		if (selected.length > 30) {
			E("Selecione até 30 grifos para conectar com IA.");
			return;
		}
		const controller = new AbortController();
		request.current = controller;
		updateGeneration({ key });
		G("");
		try {
			const excerpts = selected.map((r) => r.quote);
			const body = JSON.stringify({
				mode: "cohesion",
				excerpts
			});
			if (new Blob([body]).size > 32e3 || excerpts.some((x) => x.length > 12e3)) throw Error("Selecione menos texto em Grifos para usar a IA.");
			const response = await fetch("/api/pdf-tutor", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body,
				signal: controller.signal
			});
			const data = await response.json();
			if (!response.ok) throw Error(data.error || "Não foi possível gerar o resumo.");
			const plan = parseLinks(data.plan, selected.length);
			if (!controller.signal.aborted) updateGeneration({
				key,
				plan
			});
		} catch (e) {
			if (!controller.signal.aborted) updateGeneration({
				key,
				error: e instanceof Error ? e.message : "Falha na conexão com a IA."
			});
		}
	}
	async function exportPage(format, one) {
		const list = one ? [one] : selected;
		if (format === "doc") {
			try {
				const { word } = await __vitePreload(async () => {
					const { word } = await import("./editorial-word-B82X_d3-.js");
					return { word };
				}, __vite__mapDeps([0,1,2,3,4,5,6,7,8,9]));
				const blob = await word(composed ? passages : list.map((r) => ({
					sources: [r],
					parts: [{
						text: r.quote,
						connector: ""
					}]
				})), title, discipline, {
					...options.prefs,
					justify: composed && options.prefs.justify
				});
				const a = document.createElement("a");
				a.href = URL.createObjectURL(blob);
				a.download = "EstudaPro-resumo.docx";
				a.click();
				setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
			} catch {
				E("Não foi possível gerar o documento Word.");
			}
			return;
		}
		const data = output()?.markdown ?? "# " + title + "\n\n" + list.map((r) => "**" + r.title + " · p. " + r.page + "**\n\n" + r.quote + markdownNotes(r)).join("\n\n");
		const link = document.createElement("a");
		link.href = URL.createObjectURL(new Blob([data], { type: "text/markdown" }));
		link.download = "EstudaPro-resumo." + format;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 3e3);
	}
	const covers = [
		"#345495",
		"#58734b",
		"#98384c",
		"#ae8054",
		"#514578",
		"#217478"
	];
	const colors = [.../* @__PURE__ */ new Set([...Object.keys(options.labels), ...(rows ?? []).map((r) => r.color)])];
	const label = (c) => options.labels[c] || pdfColorStyle(c).label;
	const normalize = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");
	const shelfSubjects = [{
		id: "",
		name: "Sem disciplina",
		color: "#8591a3"
	}, ...state.subjects].filter((s) => normalize(s.name).includes(normalize(finder)));
	const shelfBooks = books.filter((b) => normalize(b.name).includes(normalize(bookQuery)));
	const shortcuts = [
		Highlighter,
		Star,
		Clock3,
		Inbox,
		Brain
	];
	function selectShelf(book, filter = "") {
		change({
			book,
			filter,
			color: "",
			q: ""
		});
		if (window.innerWidth < 1150) toggleLibrary(false);
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "nb ed",
		"data-infinite": infinite,
		"data-open": library,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "ed-top",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: reviewBusy,
						className: "ed-library-toggle",
						title: library ? "Recolher biblioteca" : "Abrir biblioteca",
						"aria-label": "Biblioteca",
						"aria-expanded": library,
						onClick: () => toggleLibrary(!library),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(PanelLeft, { size: 19 })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "ed-path",
						title: discipline + " / " + title,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: discipline }),
							/* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, {
								size: 14,
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("b", { children: title })
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "nb-modes",
						role: "group",
						"aria-label": "Visualização",
						children: [
							"Grifos",
							"Resumo",
							"Revisão"
						].map((m, i) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							disabled: reviewBusy,
							"aria-pressed": i === (review ? 2 : composed ? 1 : 0),
							onClick: () => {
								if (i === 2) {
									if (!review) toggleReview();
								} else {
									if (review) toggleReview();
									setMode(i ? "Coeso" : "Original");
								}
								if (i || window.innerWidth < 1150) toggleLibrary(false);
								G("");
							},
							children: m
						}, m))
					}),
					!review && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						className: "ed-infinite",
						"aria-pressed": infinite,
						onClick: switchScroll,
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Infinity$1, { size: 20 }), "Rolagem infinita"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						ref: searchButton,
						hidden: review,
						className: "ed-search-open",
						title: "Buscar e organizar",
						"aria-label": "Buscar e organizar",
						"aria-controls": "ed-search",
						"aria-expanded": organize,
						onClick: () => {
							if (organize) closeSearch();
							else {
								organizing(true);
								requestAnimationFrame(() => searchInput.current?.focus());
							}
						},
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Search, { size: 19 })
					}),
					v.book && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						onClick: () => {
							setNoteBook(v.book);
							setInsert("");
							showNotes(true);
						},
						children: "Notas"
					}),
					!review && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [composed ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						"aria-label": "Aparência do resumo",
						onClick: () => showAppearance(true),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Type, { size: 20 })
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						disabled: !selected.length,
						"aria-label": "Copiar resumo",
						onClick: () => void copySummary(),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { size: 18 })
					}), /* @__PURE__ */ import_jsx_runtime.jsxs(LibraryMenu, {
						label: "Exportar página",
						trigger: /* @__PURE__ */ import_jsx_runtime.jsx(Download, {}),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: infinite ? "Seleção ou grifos carregados" : "Seleção ou página atual" }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled: !selected.length,
								onClick: () => void exportPage("doc"),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileText, {}), "Word (.docx)"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled: !selected.length,
								onClick: () => void exportPage("md"),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileDown, {}), "Markdown"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled: !selected.length,
								onClick: () => window.print(),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, {}), "Imprimir / PDF"]
							})
						]
					})] })
				]
			}),
			library && /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
				className: "ed-shelf",
				"aria-label": "Biblioteca e cadernos",
				"data-view": shelfView,
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "shelf-switch",
						role: "group",
						"aria-label": "Navegar na biblioteca",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							"aria-pressed": shelfView === "subjects",
							onClick: () => setShelfView("subjects"),
							children: "Biblioteca"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							"aria-pressed": shelfView === "books",
							onClick: () => setShelfView("books"),
							children: "Cadernos"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
						className: "shelf-subjects",
						"aria-label": "Biblioteca",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Biblioteca" }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "shelf-query",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
									size: 16,
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "search",
									placeholder: "Buscar disciplina",
									"aria-label": "Buscar disciplina",
									value: finder,
									onChange: (e) => find(e.target.value)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "shelf-list",
								children: [shelfSubjects.map((s) => {
									const Icon = v.subject === s.id ? FolderOpen : Folder;
									const n = count(s.id || null);
									return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										"aria-pressed": v.subject === s.id,
										onClick: () => {
											setBookQuery("");
											setShelfView("books");
											change({
												subject: s.id,
												book: "",
												q: ""
											});
										},
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(Icon, {
												size: 18,
												color: s.color,
												fill: s.color,
												fillOpacity: .14
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: s.name }),
											/* @__PURE__ */ import_jsx_runtime.jsx("small", {
												className: "shelf-count",
												"aria-label": n + " grifos",
												children: n
											})
										]
									}, s.id);
								}), !shelfSubjects.length && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Nenhuma disciplina encontrada." })]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
						className: "shelf-books",
						"aria-label": "Cadernos",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "shelf-title",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Cadernos" }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									"aria-label": "Novo caderno",
									title: "Novo caderno",
									onClick: () => {
										N("");
										C(true);
									},
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 19 })
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "shelf-query",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
									size: 16,
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "search",
									placeholder: "Buscar caderno",
									"aria-label": "Buscar caderno",
									value: bookQuery,
									onChange: (e) => setBookQuery(e.target.value)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "shelf-list",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										"aria-pressed": !v.book && !v.filter,
										onClick: () => selectShelf(""),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Highlighter, { size: 17 }), "Todos os grifos"]
									}),
									shelfBooks.map((b) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										"aria-pressed": v.book === b.id,
										onClick: () => selectShelf(b.id),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", {
											"aria-hidden": "true",
											style: { backgroundColor: options.covers[b.id] || covers[books.indexOf(b) % covers.length] }
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [b.name, /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
											b.n,
											" ",
											b.n === 1 ? "grifo" : "grifos"
										] })] })]
									}, b.id)),
									meta && !shelfBooks.length && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: bookQuery ? "Nenhum caderno encontrado." : "Use + para criar o primeiro caderno." }),
									/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: "Atalhos" }),
									filters.slice(1).map(([key, name], i) => {
										const Icon = shortcuts[i + 1];
										return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											"aria-pressed": !v.book && v.filter === key,
											onClick: () => selectShelf("", key),
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { size: 17 }), name]
										}, key);
									})
								]
							}, v.subject)
						]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "ed-body",
				"data-actions": composed || ids.length > 0,
				children: [review && error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					role: "alert",
					children: error
				}), review ? /* @__PURE__ */ import_jsx_runtime.jsx(NotebookReview, {
					copy: (row) => void copySummary(row),
					download: (format, row) => void exportPage(format, row),
					query,
					hard: v.filter === "hard",
					selected: reviewSelection,
					exit: toggleReview,
					open,
					act,
					palette: (r) => setPalette([r]),
					lockReview,
					patches: updates,
					favorite,
					stars
				}, JSON.stringify([query, reviewSelection])) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						id: "ed-search",
						className: "ed-search",
						hidden: !organize || review,
						ref: escapeRef(() => {
							if (panel) {
								setPanel(null);
								searchInput.current?.focus();
							} else closeSearch();
						}),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "ed-search-line",
								role: "search",
								"aria-label": "Grifos do caderno",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "ed-query",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
												size: 18,
												"aria-hidden": "true"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												ref: searchInput,
												type: "search",
												"aria-label": "Buscar nos grifos",
												maxLength: 200,
												placeholder: "Trecho, PDF, nota ou seção",
												value: v.q,
												onChange: (e) => change({ q: e.target.value })
											}),
											v.q && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												title: "Limpar pesquisa",
												"aria-label": "Limpar pesquisa",
												onClick: () => {
													change({ q: "" });
													searchInput.current?.focus();
												},
												children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 16 })
											})
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										title: "Filtros",
										"aria-label": "Filtros",
										"aria-expanded": panel === "filters",
										"aria-controls": "ed-filter-panel",
										onClick: () => setPanel(panel === "filters" ? null : "filters"),
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(SlidersHorizontal, { size: 17 }),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Filtros" }),
											activeCount > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("b", { children: activeCount })
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										title: "Organizar",
										"aria-label": "Organizar",
										"aria-expanded": panel === "settings",
										"aria-controls": "ed-settings-panel",
										onClick: () => setPanel(panel === "settings" ? null : "settings"),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Settings2, { size: 18 }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Organizar" })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										title: "Fechar pesquisa",
										"aria-label": "Fechar pesquisa",
										onClick: closeSearch,
										children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 18 })
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "ed-filters",
								id: "ed-filter-panel",
								hidden: panel !== "filters",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Categoria", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
										value: v.color,
										onChange: (e) => change({ color: e.target.value }),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "",
											children: "Todas as cores"
										}), colors.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: c,
											children: label(c)
										}, c))]
									})] }),
									" ",
									!review && v.book && sections.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Seção", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
										value: v.section,
										onChange: (e) => change({ section: e.target.value }),
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "",
											children: "Todas as seções"
										}), sections.map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", { children: s }, s))]
									})] })
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "ed-filters",
								id: "ed-settings-panel",
								hidden: panel !== "settings",
								children: [
									v.book && /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Capa", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "color",
										value: options.covers[v.book] || covers[books.findIndex((b) => b.id === v.book) % 6] || covers[0],
										onChange: (e) => update({
											...options,
											covers: {
												...options.covers,
												[v.book]: e.target.value
											}
										})
									})] }),
									" ",
									v.book && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "nb-tools",
										children: !review && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
											variant: "outline",
											onClick: () => {
												N(books.find((b) => b.id === v.book)?.name || "");
												setRename(true);
											},
											children: "Renomear"
										})
									}),
									" ",
									/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Personalizar cores" }), colors.map((c) => /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											style: { color: pdfColorStyle(c).fill },
											children: "●"
										}),
										pdfColorStyle(c).label,
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											maxLength: 40,
											value: options.labels[c] ?? "",
											onChange: (e) => update({
												...options,
												labels: {
													...options.labels,
													[c]: e.target.value
												}
											})
										})
									] }, c))] })
								]
							})
						]
					}),
					error && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						role: "alert",
						children: [
							error,
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								onClick: () => V((x) => x + 1),
								children: "Tentar novamente"
							})
						]
					}),
					msg && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "ep-confirm",
						role: "status",
						children: msg
					}),
					!rows && !error && /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { area: "notebooks" }),
					!error && rows?.length === 0 && /* @__PURE__ */ import_jsx_runtime.jsx(Empty, {
						icon: Highlighter,
						title: filteredEmpty ? "Nenhum grifo encontrado" : v.book ? "Este caderno está vazio" : "Ainda não há grifos nesta disciplina",
						description: filteredEmpty ? "Tente outra busca ou limpe os filtros para ver os grifos." : v.book ? "Selecione trechos em Todos os grifos e use Organizar para adicioná-los aqui." : "Grife um trecho no leitor para encontrá-lo aqui.",
						action: filteredEmpty ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							onClick: () => change({
								filter: "",
								q: "",
								section: "",
								color: ""
							}),
							children: "Limpar filtros"
						}) : v.book ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							onClick: () => selectShelf(""),
							children: "Ver todos os grifos"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							onClick: () => navigate("pdf"),
							children: "Abrir biblioteca"
						})
					}),
					rows?.length !== 0 && (!organize && v.q || v.color || v.filter || v.section) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "ed-chips",
						children: [[
							["filter", filters.find((f) => f[0] === v.filter && v.filter)?.[1]],
							["color", v.color && label(v.color)],
							["section", v.section],
							["q", !organize && v.q]
						].map(([key, value]) => value ? /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							"aria-label": "Remover filtro: " + value,
							onClick: () => change({ [key]: "" }),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: value }), /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 14 })]
						}, key) : null), activeCount + Number(!!v.filter) + Number(!!v.q) > 1 && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							onClick: () => change({
								filter: "",
								q: "",
								section: "",
								color: ""
							}),
							children: "Limpar tudo"
						})]
					}),
					infinite && v.offset > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "paper-toggle",
						onClick: () => change({ offset: v.offset - 30 }),
						children: "Ver grifos anteriores"
					}),
					composed && !!rows?.length && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "nb-composition",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
								ids.length ? "Seleção" : infinite ? "Carregados" : "Página atual",
								" · ",
								selected.length,
								" grifos"
							] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								className: "text-action",
								"aria-pressed": smart,
								onClick: () => setMode(smart ? "Coeso" : "Inteligente"),
								children: smart ? "Usar conexão local" : "Conectar com IA"
							}),
							smart && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "nb-ai",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
										disabled: pending,
										onClick: () => void generate(),
										children: pending ? "Organizando…" : result?.plan ? "Gerar novamente" : "Gerar com IA"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("small", {
										role: "status",
										children: result?.plan ? "Conexões sugeridas pela IA. Confira os originais abaixo." : "Conexões locais. Ao gerar, apenas o texto desses grifos será enviado à IA."
									}),
									result?.error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										role: "alert",
										children: result.error
									})
								]
							})
						]
					}),
					!review && !composed && rows && rows.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "nb-batch",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							visible.length,
							" ",
							visible.length === 1 ? "grifo" : "grifos",
							" ",
							infinite ? "· rolagem infinita" : "nesta página"
						] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							className: "ed-select-page",
							onClick: () => ids.length ? clearMarks() : I(batch.map((row) => row.id)),
							children: [ids.length ? /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 16 }) : /* @__PURE__ */ import_jsx_runtime.jsx(SquareCheck, { size: 17 }), ids.length ? "Limpar seleção" : visible.length > 30 ? "Selecionar primeiros 30" : "Selecionar página"]
						})]
					}),
					composed && selected.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx(Editorial, {
						activeId: ids.length === 1 ? ids[0] : void 0,
						infinite,
						anchor: v.anchor,
						rows: selected,
						passages,
						prefs: options.prefs,
						title: v.section || (v.book ? title : selected.every((r) => r.pdf_id === selected[0].pdf_id) ? selected[0].title : discipline),
						discipline,
						index: v.offset / 30,
						open,
						act,
						copy: () => void copySummary()
					}, infinite ? query + mode + v.offset : key + mode),
					!composed && visible.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "paper-sheet",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: discipline }),
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: v.book ? title : samePdf ? visible[0].title : title }),
							/* @__PURE__ */ import_jsx_runtime.jsx(BookWindow, {
								enabled: infinite,
								items: groups,
								estimate: 190,
								weight: (g) => g.items.length,
								active: (g) => !!v.anchor && g.items.some((item) => item.id === v.anchor),
								render: ({ first: r, items }, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
									r.section && r.section !== groups[i - 1]?.first.section && /* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: r.section }),
									(!samePdf || v.book) && r.pdf_id !== groups[i - 1]?.first.pdf_id && /* @__PURE__ */ import_jsx_runtime.jsx("h3", {
										className: "nb-document-title",
										children: r.title
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "ed-group",
										children: items.map((item) => {
											const checked = marked.has(item.id), category = cue(item.quote).label, fill = pdfColorStyle(item.color).fill;
											return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "ed-excerpt",
												"data-selected": checked,
												id: "grifo-" + item.id,
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
														className: "ed-tag",
														children: [
															!review && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
																className: "ed-select-mark",
																"aria-pressed": checked,
																"aria-label": "Selecionar grifo: " + item.quote.slice(0, 70),
																onClick: (e) => toggleMark(item.id, e.shiftKey),
																children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: checked && /* @__PURE__ */ import_jsx_runtime.jsx(Check, {
																	size: 15,
																	strokeWidth: 3
																}) })
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("button", {
																className: "ed-tint",
																title: "Alterar cor · " + label(item.color),
																"aria-label": "Alterar cor do grifo: " + label(item.color),
																onClick: () => setPalette([item]),
																children: /* @__PURE__ */ import_jsx_runtime.jsx("i", { style: { backgroundColor: fill } })
															}),
															category && category !== label(item.color) && /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: category }),
															(checked || starred.has(item.id)) && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
																className: "ed-favorite",
																"aria-pressed": starred.has(item.id),
																"aria-label": "Favorito",
																onClick: () => favorite(item.id),
																children: /* @__PURE__ */ import_jsx_runtime.jsx(Star, {
																	size: 16,
																	fill: starred.has(item.id) ? "currentColor" : "none"
																})
															}),
															/* @__PURE__ */ import_jsx_runtime.jsxs(LibraryMenu, {
																label: "Ações do grifo: " + item.quote.slice(0, 55),
																children: [
																	!checked && !starred.has(item.id) && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
																		onClick: () => favorite(item.id),
																		children: [/* @__PURE__ */ import_jsx_runtime.jsx(Star, { size: 17 }), "Adicionar aos favoritos"]
																	}),
																	/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
																		onClick: () => act("card", item, item.quote),
																		children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { size: 17 }), "Criar flashcard"]
																	}),
																	/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
																		onClick: () => {
																			edit(item);
																			write(item.comment || "");
																			failNote("");
																		},
																		children: [/* @__PURE__ */ import_jsx_runtime.jsx(NotebookPen, { size: 17 }), item.comment ? "Editar nota" : "Adicionar nota"]
																	})
																]
															})
														]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														className: "paper-mark",
														"aria-pressed": checked,
														title: "Selecionar grifo",
														style: { backgroundColor: "color-mix(in srgb," + fill + " 32%, transparent)" },
														onPointerDown: (e) => {
															press.current = {
																x: e.clientX,
																y: e.clientY,
																moved: false
															};
														},
														onPointerMove: (e) => {
															const p = press.current;
															if (p && e.buttons && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) p.moved = true;
														},
														onPointerCancel: () => {
															if (press.current) press.current.moved = true;
														},
														onClick: (e) => {
															const selection = window.getSelection();
															if (e.detail && (press.current?.moved || e.detail > 1 || selection && !selection.isCollapsed && selection.containsNode(e.currentTarget, true))) return;
															toggleMark(item.id, e.shiftKey);
														},
														children: item.quote
													}),
													item.comment && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														className: "sb-personal",
														children: [
															/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "Minha nota" }),
															" ",
															item.comment
														]
													})
												]
											}, item.id);
										})
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "paper-cite",
										children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											"aria-label": `Abrir ${r.title} na página ${r.page}`,
											onClick: () => open(r),
											children: [
												"Página ",
												r.page,
												" ",
												/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													"aria-hidden": "true",
													children: "↗"
												})
											]
										})
									})
								] }, r.id)
							})
						]
					}),
					infinite && (composed && ids.length ? /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "paper-toggle",
						onClick: () => I([]),
						children: "Ver todos os grifos"
					}) : scroll.footer),
					!review && !infinite && (v.offset > 0 || more) && rows && /* @__PURE__ */ import_jsx_runtime.jsxs("nav", {
						className: "nb-pagination nb-dock",
						"aria-label": "Páginas do caderno",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								variant: "outline",
								"aria-label": "Página anterior",
								disabled: !v.offset,
								onClick: () => change({ offset: v.offset - 30 }),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(ChevronLeft, {
									size: 18,
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Anterior" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "nb-page-current",
								"aria-live": "polite",
								"aria-atomic": "true",
								children: [
									composed ? "Lote" : "Página",
									" ",
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: 1 + v.offset / 30 })
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								variant: "outline",
								"aria-label": "Próxima página",
								disabled: !more,
								onClick: () => change({ offset: v.offset + 30 }),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Próxima" }), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, {
									size: 18,
									"aria-hidden": "true"
								})]
							})
						]
					}),
					!review && !composed && ids.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "nb-copy-bar nb-dock",
						role: "group",
						"aria-label": "Ações dos grifos selecionados",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								role: "status",
								"aria-live": "polite",
								children: notice || ids.length + (ids.length === 1 ? " grifo" : " grifos") + (outside > 0 ? " · " + outside + " fora da página" : "")
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								title: "Revisar seleção",
								"aria-label": "Revisar seleção",
								onClick: () => {
									toggleLibrary(false);
									toggleReview();
								},
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Brain, { size: 18 }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Revisar" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								title: "Alterar cor",
								"aria-label": "Alterar cor",
								disabled: busy,
								onClick: () => setPalette(selected),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Palette, { size: 18 }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Cor" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								title: "Organizar seleção",
								"aria-label": "Organizar seleção",
								disabled: busy,
								onClick: () => {
									setSectionName("");
									D("");
									setManage(true);
								},
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Folder, { size: 18 }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Organizar" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								title: "Copiar resumo",
								"aria-label": "Copiar resumo",
								onClick: () => void copySummary(),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Copy, { size: 17 }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Copiar" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								className: "ed-clear",
								title: "Limpar seleção",
								"aria-label": "Limpar seleção",
								onClick: clearMarks,
								children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 18 })
							})
						]
					})
				] })]
			}),
			editing && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Minha nota",
				description: editing.title + " · p. " + editing.page,
				onClose: () => {
					if (!busy) edit(null);
				},
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: (e) => {
						e.preventDefault();
						saveComment();
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							className: "field",
							children: ["Nota do grifo", /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								"data-dialog-focus": true,
								value: draft,
								rows: 6,
								maxLength: 2500,
								onChange: (e) => write(e.target.value),
								disabled: busy
							})]
						}),
						noteError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							children: noteError
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "form-footer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								type: "button",
								variant: "outline",
								disabled: busy,
								onClick: () => edit(null),
								children: "Cancelar"
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								type: "submit",
								disabled: busy || draft.trim() === (editing.comment || ""),
								children: draft.trim() ? "Salvar nota" : "Remover nota"
							})]
						})
					]
				})
			}),
			manage && ids.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Organizar seleção",
				description: ids.length === 1 ? "1 grifo selecionado" : ids.length + " grifos selecionados",
				onClose: () => {
					if (!busy) setManage(false);
				},
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "ed-organize",
					children: [
						books.some((b) => b.id !== v.book) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Caderno de destino", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
							value: dest,
							onChange: (e) => D(e.target.value),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: "",
								children: "Escolher caderno"
							}), books.filter((b) => b.id !== v.book).map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: b.id,
								children: b.name
							}, b.id))]
						})] }), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							disabled: !dest || busy,
							onClick: () => save({
								op: "add",
								book: dest,
								ids
							}),
							children: "Adicionar"
						})] }),
						!v.book && !books.length && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							onClick: () => {
								setManage(false);
								createForSelection(true);
								N("");
								C(true);
							},
							children: "Criar caderno"
						}),
						v.book && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [
							"Seção em ",
							title,
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								list: "nb-sections",
								maxLength: 100,
								value: sectionName,
								onChange: (e) => setSectionName(e.target.value),
								placeholder: "Escolher ou criar seção"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("datalist", {
								id: "nb-sections",
								children: sections.map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", { value: s }, s))
							})
						] }), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							disabled: busy,
							onClick: () => save({
								op: "section",
								book: v.book,
								section: sectionName,
								ids
							}),
							children: sectionName.trim() ? "Mover para seção" : "Deixar sem seção"
						})] }), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							disabled: busy,
							onClick: () => save({
								op: "remove",
								book: v.book,
								ids
							}),
							children: "Remover deste caderno"
						})] }),
						error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							children: error
						})
					]
				})
			}),
			palette && /* @__PURE__ */ import_jsx_runtime.jsx(NotebookColor, {
				targets: palette,
				userId,
				labels: options.labels,
				save: recolor,
				close: () => setPalette(null),
				reload: () => {
					setPalette(null);
					I([]);
					V((x) => x + 1);
				}
			}),
			appearance && /* @__PURE__ */ import_jsx_runtime.jsx(ReadingOptions, {
				value: options.prefs,
				set: (prefs) => update({
					...options,
					prefs,
					infinite: prefs.paged ? false : options.infinite
				}),
				close: () => showAppearance(false)
			}),
			tutorEnabled && tutor && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Tutor",
				onClose: () => setTutor(null),
				children: /* @__PURE__ */ import_jsx_runtime.jsx(PdfTutor, {
					locate: () => open(tutor.r),
					pdfId: tutor.r.pdf_id,
					markId: tutor.r.id,
					title: tutor.r.title,
					page: tutor.r.page,
					text: tutor.text,
					excerpt: true,
					open: true,
					onClose: () => setTutor(null),
					onReset: () => setTutor(null)
				})
			}),
			choosing && /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
				title: "Anotar em qual caderno?",
				onClose: () => {
					choose(false);
					setInsert("");
				},
				children: [books.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "paper-toggle",
					onClick: () => {
						setNoteBook(b.id);
						choose(false);
						showNotes(true);
					},
					children: b.name
				}, b.id)), !books.length && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					className: "paper-toggle",
					onClick: () => {
						choose(false);
						N("");
						C(true);
					},
					children: "Criar caderno para a nota"
				})]
			}),
			rename && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Renomear caderno",
				onClose: () => !busy && setRename(false),
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: (e) => {
						e.preventDefault();
						save({
							op: "rename",
							book: v.book,
							name
						});
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							className: "field",
							children: ["Nome", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								"data-dialog-focus": true,
								required: true,
								maxLength: 100,
								value: name,
								onChange: (e) => N(e.target.value)
							})]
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
								onClick: () => setRename(false),
								children: "Cancelar"
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								type: "submit",
								disabled: busy || !name.trim(),
								children: "Salvar nome"
							})]
						})
					]
				})
			}),
			create && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: "Novo caderno",
				onClose: () => {
					if (!busy) {
						C(false);
						createForSelection(false);
						setInsert("");
					}
				},
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: (e) => {
						e.preventDefault();
						save({
							op: "create",
							subject,
							name
						});
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							className: "field",
							children: ["Nome do caderno", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								"data-dialog-focus": true,
								required: true,
								maxLength: 100,
								value: name,
								onChange: (e) => N(e.target.value),
								placeholder: "Ex.: Direitos fundamentais"
							})]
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
								onClick: () => {
									C(false);
									createForSelection(false);
								},
								children: "Cancelar"
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								type: "submit",
								disabled: busy || !name.trim(),
								children: "Criar caderno"
							})]
						})
					]
				})
			}),
			notesOpen && noteBook && /* @__PURE__ */ import_jsx_runtime.jsx(NotebookNotes, {
				book: noteBook,
				insert,
				onClose: () => {
					setInsert("");
					showNotes(false);
				}
			}),
			copyFallback && /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
				title: "Copiar resumo",
				onClose: () => setCopyFallback(""),
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Selecione o texto abaixo e copie. O navegador não permitiu a cópia automática." }), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
					"aria-label": "Resumo com referências",
					rows: 12,
					readOnly: true,
					value: copyFallback,
					onFocus: (e) => e.target.select()
				})]
			}),
			card && /* @__PURE__ */ import_jsx_runtime.jsx(FlashcardEditor, {
				source: card,
				onClose: () => F(null)
			})
		]
	});
}
export { Notebooks };
