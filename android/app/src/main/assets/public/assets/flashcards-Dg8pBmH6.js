import { C as stringType, S as objectType, _ as booleanType, a as promptFor, c as makeQuestion, d as prioritize, f as priorityFor, g as arrayType, h as recall, i as plan, m as preview, n as formats, o as strategies, p as dueAt, r as optionsSchema, s as summarize, t as defaults, x as numberType, y as enumType } from "./practice-ClUQ-2Q1.js";
import { At as Upload, G as Layers, It as motionTime, S as Bookmark, Tt as Trash2, Ut as useFavorites, Wt as require_jsx_runtime, Xt as __toESM, Yt as require_react, _ as ArrowLeftRight, a as Field, c as Modal, d as Button, f as useApp, i as Empty, j as Download, lt as Pencil, nt as MoreVertical, o as FilePicker, st as Pause, u as Tag, ut as Play, v as ArrowRight, x as BookOpen } from "./index-B3mWQTZy.js";
// lib/resume-cards.ts
function recoverRound(raw, available) {
	if (!raw) return null;
	try {
		const saved = JSON.parse(raw);
		if (!Array.isArray(saved.list) || typeof saved.guided !== "boolean" || !Number.isSafeInteger(saved.seed)) return null;
		const opt = optionsSchema.parse(saved.opt);
		const list = [...new Set(saved.list)].filter((id) => available.has(id));
		const answers = {};
		for (const id of list) {
			const grade = saved.answers?.[id];
			if ([
				"again",
				"hard",
				"good",
				"easy"
			].includes(grade)) answers[id] = grade;
		}
		const pending = list.filter((id) => !answers[id]);
		if (!pending.length) return null;
		const seconds = Number.isSafeInteger(saved.seconds) && saved.seconds > 0 ? saved.seconds : 0;
		const index = list.indexOf(saved.list[saved.index ?? 0]);
		if (index < 0 || answers[list[index]] || opt.minutes && seconds >= opt.minutes * 60) return {
			list: pending,
			opt,
			guided: saved.guided,
			seed: saved.seed,
			index: 0,
			answers: {},
			seconds: opt.minutes && seconds >= opt.minutes * 60 ? 0 : seconds
		};
		return {
			list,
			opt,
			guided: saved.guided,
			seed: saved.seed,
			index,
			answers,
			seconds
		};
	} catch {
		return null;
	}
}
function roundKey(user, quick, guided = false) {
	return "estudapro:flash-round:" + user + (quick ? ":quick" : guided ? ":written" : "");
}
function isWritten(raw) {
	try {
		return !!raw && JSON.parse(raw)?.guided === true;
	} catch {
		return false;
	}
}
function readRound(storage, user, quick, guided) {
	const value = storage.getItem(roundKey(user, quick, guided));
	if (quick) return value;
	if (!guided) return isWritten(value) ? null : value;
	if (value !== null) return value;
	const legacy = storage.getItem(roundKey(user, false));
	return isWritten(legacy) ? legacy : null;
}
function saveRound(storage, user, quick, guided, value) {
	const key = roundKey(user, quick, guided);
	const shared = roundKey(user, false);
	if (!quick) {
		const legacy = storage.getItem(shared);
		if (legacy && isWritten(legacy)) {
			const written = roundKey(user, false, true);
			if (storage.getItem(written) === null) storage.setItem(written, legacy);
			storage.removeItem(shared);
		}
	}
	if (value === null) storage.removeItem(key);
	else storage.setItem(key, value);
}
function reviewProgress(ids, answers) {
	const remaining = ids.filter((id) => !answers[id]);
	return {
		remaining,
		count: ids.length - remaining.length
	};
}
// lib/card-quality.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var styles = {
	direct: "Pergunta direta",
	gap: "Lacuna",
	judge: "Certo ou errado",
	case: "Caso concreto",
	compare: "Comparação",
	exception: "Exceção",
	deadline: "Prazo",
	reverse: "Inversão"
};
var clean = (s) => s.trim().replace(/\s+/g, " ");
var norm = (s) => clean(s).toLocaleLowerCase("pt-BR").normalize("NFC");
var vector = (s) => new Set(norm(s).match(/[\p{L}\d]+/gu)?.filter((t) => t.length > 2 || /\d/.test(t)));
function identical(cards, q, skip) {
	const front = norm(q.front), back = norm(q.back);
	return cards.some((c) => c.id !== skip && norm(c.front) === front && norm(c.back) === back);
}
function similar(cards, q, skip) {
	const words = vector(q.front + " " + q.back), front = norm(q.front), back = norm(q.back);
	const best = [];
	for (const card of cards) {
		if (card.id === skip) continue;
		const same = norm(card.front) === front;
		const tokens = vector(card.front + " " + card.back);
		let common = 0;
		for (const w of tokens) if (words.has(w)) common++;
		const score = same ? norm(card.back) === back ? 2 : 1.1 : common / Math.sqrt(words.size * tokens.size || 1);
		if (score < .32 || !same && common < 2) continue;
		best.push({
			card,
			score
		});
		best.sort((a, b) => b.score - a.score);
		best.length = Math.min(3, best.length);
	}
	return best;
}
function quality({ front, back }, source) {
	const f = norm(front), b = norm(back).replace(/[.!]$/, "");
	const notes = [];
	if (!f || !b) return notes;
	if (f === norm(back) || b.length >= 4 && (" " + f.replace(/[?.!]/g, " ") + " ").includes(" " + b + " ")) notes.push("A pergunta pode revelar a resposta.");
	if ((f.match(/\?/g) || []).length > 1 || b.split(" ").length > 65 || f.length > 320) notes.push("Há muita informação. Tente separar uma ideia por cartão.");
	if (/^(o que (é )?isso|explique|comente|discorra|qual é o trecho|o que diz o texto)\b/.test(f)) notes.push("Nomeie o assunto e peça uma resposta específica.");
	if (source) {
		const text = norm(source), numbers = new Set(text.match(/\d+(?:[.,]\d+)?/g));
		if ((b.match(/\d+(?:[.,]\d+)?/g) || []).some((n) => !numbers.has(n))) notes.push("Confira os números: há valores ausentes no trecho.");
		const exception = /\b(salvo|exceto|ressalva\w*|a menos que)\b/;
		if (exception.test(text) && !exception.test(f + " " + b)) notes.push("Confira se a ressalva do trecho se aplica à resposta.");
	}
	return notes;
}
objectType({
	front: stringType().trim().min(1).max(1e3),
	back: stringType().trim().min(1).max(6e3),
	evidence: stringType().trim().min(5).max(2500)
});
objectType({
	index: numberType().int().min(0).max(1),
	supported: booleanType(),
	warnings: arrayType(stringType().trim().min(1).max(250)).max(6)
});
async function nearest(cards, draft, skip, signal) {
	const best = [];
	for (let i = 0; i < cards.length; i += 200) {
		if (signal?.aborted) return [];
		best.push(...similar(cards.slice(i, i + 200), draft, skip));
		best.sort((a, b) => b.score - a.score);
		best.splice(3);
		if (i + 200 < cards.length) await new Promise((resolve) => setTimeout(resolve, 0));
	}
	return best;
}
// components/estudapro/card-coach.tsx
var import_jsx_runtime = require_jsx_runtime();
function CardCoach({ excerpt, original, apply, busy }) {
	const { state } = useApp();
	const [style, format] = import_react.useState("direct");
	const [compare, allow] = import_react.useState(false), [loading, wait] = import_react.useState(false), [error, fail] = import_react.useState("");
	const [ideas, show] = import_react.useState([]);
	const gap = import_react.useMemo(() => makeQuestion(excerpt), [excerpt]);
	const [cache] = import_react.useState(() => /* @__PURE__ */ new Map());
	function clear() {
		show([]);
		fail("");
	}
	async function generate(simplify = false) {
		const key = JSON.stringify([
			style,
			compare,
			simplify,
			excerpt
		]);
		clear();
		const saved = cache.get(key);
		if (saved) {
			show(saved);
			return;
		}
		wait(true);
		try {
			const candidates = compare ? (await nearest(state.flashcards, {
				front: original?.front ?? "",
				back: excerpt
			}, original?.id)).map(({ card }) => ({
				front: card.front.slice(0, 400),
				back: card.back.slice(0, 500)
			})) : void 0;
			const res = await fetch("/api/pdf-tutor", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					mode: "flashcard",
					excerpt,
					style: simplify ? "direct" : style,
					candidates,
					simplify,
					question: simplify ? original?.front : void 0
				})
			});
			const data = await res.json();
			if (!res.ok || !data.cards?.length) {
				fail(data.error || "Não há sugestão para este trecho.");
				return;
			}
			cache.set(key, data.cards);
			show(data.cards);
		} catch {
			fail("A IA não respondeu. Você pode continuar manualmente.");
		} finally {
			wait(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		className: "ep-coach",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Gerar e conferir com IA" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "ep-coach-pair",
				children: /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Formato",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("select", {
						value: style,
						disabled: loading,
						onChange: (e) => {
							format(e.target.value);
							clear();
						},
						children: Object.entries(styles).map(([id, label]) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: id,
							children: label
						}, id))
					})
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
				"Gerar envia ",
				original?.source_kind === "import" ? "a resposta importada como referência" : "o trecho",
				" (",
				excerpt.length,
				" caracteres) à IA para criação e análise. Simplificar envia também a pergunta original."
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
				type: "checkbox",
				checked: compare,
				disabled: loading,
				onChange: (e) => {
					allow(e.target.checked);
					clear();
				}
			}), " Comparar por sentido com até três cartões semelhantes, enviando partes deles ao provedor."] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "button-row",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						disabled: busy || loading,
						onClick: () => void generate(),
						children: loading ? "Gerando e conferindo…" : "Gerar sugestões"
					}),
					original && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy || loading,
						onClick: () => void generate(true),
						children: "Simplificar pergunta"
					}),
					gap.kind === "Lacuna" && gap.front.length <= 1e3 && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy || loading,
						onClick: () => apply(gap),
						children: "Usar lacuna sem IA"
					})
				]
			}),
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				"aria-live": "polite",
				children: ideas.map((idea, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: idea.front }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: idea.back }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("blockquote", { children: [
						"“",
						idea.evidence,
						"”"
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Análise da IA · confira a citação antes de salvar." }),
					idea.warnings.map((w, j) => /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: w }, j)),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy,
						onClick: () => apply(idea),
						children: "Usar no rascunho"
					})
				] }, i))
			})
		] })]
	});
}
function DraftCheck({ front, back, source, id }) {
	const { state } = useApp();
	const [match, set] = import_react.useState();
	import_react.useEffect(() => {
		set(void 0);
		if (!front.trim() || !back.trim()) return;
		const ctl = new AbortController();
		const timer = setTimeout(async () => {
			const matches = await nearest(state.flashcards, {
				front,
				back
			}, id, ctl.signal);
			if (!ctl.signal.aborted) set(matches[0]);
		}, 450);
		return () => {
			ctl.abort();
			clearTimeout(timer);
		};
	}, [
		front,
		back,
		id,
		state.flashcards
	]);
	const warnings = quality({
		front,
		back
	}, source);
	if (!warnings.length && (!match || match.score < .68)) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "ep-check",
		role: "status",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "Antes de salvar" }),
			warnings.map((w) => /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: w }, w)),
			match && match.score >= .68 && /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: match.score === 2 ? "Já existe um cartão igual" : "Há um cartão parecido" }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: match.card.front }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: match.card.back })
			] })
		]
	});
}
function useRecurring() {
	const { state } = useApp();
	const [counts, set] = import_react.useState({});
	import_react.useEffect(() => {
		set({});
		if (!state.flashcards.some((c) => c.review_count >= 5 && (c.memory?.lapses ?? 4) >= 4)) return;
		const ctl = new AbortController();
		fetch("/api/notebooks?recurring=1", {
			cache: "no-store",
			signal: ctl.signal
		}).then(async (r) => {
			if (!r.ok) return;
			const rows = await r.json();
			if (!ctl.signal.aborted) set(rows);
		}).catch(() => {});
		return () => ctl.abort();
	}, [state.flashcards]);
	return counts;
}
// lib/flashcard-schedule.ts
var day$1 = 864e5;
var grades = [
	{
		id: "again",
		label: "Não lembrei",
		time: "1 min",
		ms: 6e4
	},
	{
		id: "hard",
		label: "Difícil",
		time: "10 min",
		ms: 6e5
	},
	{
		id: "good",
		label: "Bom",
		time: "1 dia",
		ms: day$1
	},
	{
		id: "easy",
		label: "Fácil",
		time: "4 dias",
		ms: 4 * day$1
	}
];
function nextFlashcardReview(card) {
	if (card.memory) return dueAt(card.memory, card.retention);
	const last = Date.parse(card.last_reviewed_at ?? "");
	if (!card.review_count || !Number.isFinite(last) || !card.last_result) return null;
	const grade = grades.find((g) => g.id === card.grade);
	if (grade) return last + grade.ms;
	return last + (card.last_result === "forgot" ? 1 : card.review_count === 1 ? 3 : 7) * day$1;
}
// components/estudapro/practice-tools.tsx
function useReviewTime() {
	const { serverOffset } = useApp();
	const [time, tick] = import_react.useState(Date.now);
	import_react.useEffect(() => {
		const update = () => tick(Date.now());
		const timer = setInterval(update, 15e3);
		document.addEventListener("visibilitychange", update);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", update);
		};
	}, []);
	return time + serverOffset;
}
function Reason({ memory }) {
	const { state, serverOffset } = useApp();
	const p = priorityFor(memory, state.learning?.retention ?? 90, Date.now() + serverOffset);
	return /* @__PURE__ */ import_jsx_runtime.jsx("small", {
		className: "ep-why",
		children: p.reason
	});
}
function Setup({ items, start, resume, exit }) {
	const { state, mutate, busy } = useApp();
	const now = useReviewTime();
	const [opt, set] = import_react.useState(() => ({
		...defaults,
		...state.learning?.options
	}));
	const [error, fail] = import_react.useState(false);
	const memories = import_react.useMemo(() => {
		const map = {};
		for (const c of state.flashcards) map["c:" + c.id] = c.memory;
		for (const [id, m] of Object.entries(state.learning?.marks ?? {})) map["h:" + id] = m;
		return map;
	}, [state]);
	const adaptive = opt.strategy === "smart" || opt.strategy === "due";
	const asOf = adaptive ? now : 0;
	const list = import_react.useMemo(() => plan(items, memories, opt, asOf), [
		items,
		memories,
		opt,
		asOf
	]);
	const first = list[0] && priorityFor(memories[list[0].key], opt.retention, now);
	const fresh = list.filter((i) => !memories[i.key]).length;
	const due = items.filter((i) => memories[i.key] && dueAt(memories[i.key], opt.retention) <= now).length;
	function choices(key, label, values, suffix) {
		return /* @__PURE__ */ import_jsx_runtime.jsxs("fieldset", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("legend", { children: label }), /* @__PURE__ */ import_jsx_runtime.jsx("div", { children: values.map((v) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-pressed": opt[key] === v,
			onClick: () => set({
				...opt,
				[key]: v
			}),
			children: v ? v + suffix : key === "minutes" ? "Livre" : "Todos"
		}, v)) })] });
	}
	async function launch() {
		if (!list.length || busy) return;
		if (!await mutate({
			action: "learningOptions",
			data: opt
		}, "")) {
			fail(true);
			return;
		}
		start(list, opt);
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "ep-setup",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("header", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Planejar revisão" }), /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
				items.length,
				" na seleção · ",
				due,
				" pendentes"
			] })] }),
			resume && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				className: "ep-go",
				disabled: busy,
				onClick: resume,
				children: "Retomar sessão anterior"
			}),
			choices("limit", "Quantidade", [
				5,
				10,
				20,
				0
			], ""),
			choices("minutes", "Duração", [
				5,
				10,
				20,
				0
			], " min"),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "ep-pair",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Estratégia", /* @__PURE__ */ import_jsx_runtime.jsx("select", {
					value: opt.strategy,
					onChange: (e) => set({
						...opt,
						strategy: e.target.value
					}),
					children: Object.entries(strategies).map(([id, label]) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: id,
						children: label
					}, id))
				})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Formato", /* @__PURE__ */ import_jsx_runtime.jsx("select", {
					value: opt.format,
					onChange: (e) => set({
						...opt,
						format: e.target.value
					}),
					children: Object.entries(formats).map(([id, label]) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: id,
						children: label
					}, id))
				})] })]
			}),
			adaptive && first && /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
				className: "ep-priority",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: [
						list.length - fresh,
						" para revisar · ",
						fresh,
						" inéditos"
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
						"Primeiro item: ",
						first.reason.toLocaleLowerCase("pt-BR"),
						". A ordem considera a recordação estimada, o atraso, as dificuldades e os esquecimentos anteriores."
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Os itens agendados para mais tarde ficam de fora." })
				]
			}),
			!list.length && (adaptive ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				role: "status",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Nenhuma revisão pendente nesta seleção." }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					onClick: () => set({
						...opt,
						strategy: "original"
					}),
					children: "Estudar na ordem do material"
				})]
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: "Nenhum item nessa estratégia. Escolha outra opção."
			})),
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "alert",
				children: "Não foi possível salvar a configuração. Tente outra vez."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("footer", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				disabled: busy,
				onClick: exit,
				children: "Voltar"
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "ep-go",
				disabled: !list.length || busy,
				onClick: () => void launch(),
				children: [
					resume ? "Nova sessão" : "Iniciar",
					" · ",
					list.length
				]
			})] })
		]
	});
}
var duration = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
function usePracticeTime(active, initial) {
	const [seconds, tick] = import_react.useState(initial);
	const total = import_react.useRef(initial * 1e3);
	import_react.useEffect(() => {
		if (!active) return;
		let last = performance.now(), visible = !document.hidden;
		function update() {
			const now = performance.now();
			if (visible) total.current += now - last;
			last = now;
			visible = !document.hidden;
			tick(Math.floor(total.current / 1e3));
		}
		const timer = setInterval(update, 1e3);
		document.addEventListener("visibilitychange", update);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", update);
		};
	}, [active]);
	return {
		seconds,
		reset() {
			total.current = 0;
			tick(0);
		}
	};
}
function MemoryInfo({ m }) {
	const { state, serverOffset } = useApp();
	if (!m) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		className: "ep-memory",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: [
				"Memória · ",
				Math.round(100 * recall(m, Date.now() + serverOffset)),
				"% de recordação estimada"
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
				"Dificuldade ",
				m.d.toFixed(1).replace(".", ","),
				"/10 · Estabilidade ",
				m.s.toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
				" dias · Esquecimentos: ",
				m.lapses
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: ["Próxima revisão: ", new Date(dueAt(m, state.learning?.retention)).toLocaleString("pt-BR", {
				dateStyle: "short",
				timeStyle: "short"
			})] })
		]
	});
}
function History() {
	const [open, toggle] = import_react.useState(false), [offset, move] = import_react.useState(0), [data, load] = import_react.useState(), [failed, fail] = import_react.useState(false);
	const { state } = useApp();
	import_react.useEffect(() => {
		if (!open) return;
		const ctl = new AbortController();
		fail(false);
		load(void 0);
		fetch("/api/notebooks?history=" + offset, {
			cache: "no-store",
			signal: ctl.signal
		}).then((r) => {
			if (!r.ok) throw Error();
			return r.json();
		}).then((r) => {
			if (!ctl.signal.aborted) load(r);
		}).catch(() => {
			if (!ctl.signal.aborted) fail(true);
		});
		return () => ctl.abort();
	}, [
		offset,
		open,
		state
	]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		className: "fc-origin ep-history",
		onToggle: (e) => toggle(e.currentTarget.open),
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Histórico de aprendizagem" }),
			failed ? "Falha ao carregar o histórico." : !data ? "Carregando…" : !data.items.length ? "Nenhuma avaliação." : data.items.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
				r.item.startsWith("c:") ? "Flashcard" : "Grifo",
				" · ",
				new Date(r.at).toLocaleString("pt-BR", {
					dateStyle: "short",
					timeStyle: "short"
				}),
				" · ",
				grades.find((g) => g.id === r.grade)?.label
			] }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: r.title })] }, r.id)),
			offset > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: () => move(offset - 20),
				children: "Mais recentes"
			}),
			" ",
			data?.more && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: () => move(offset + 20),
				children: "Mais antigas"
			})
		]
	});
}
function Report({ answers, seconds, total, repeat, study, exit, expired, children }) {
	const { count, remembered, errors, hard, percent } = summarize(answers);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "ep-report",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
				expired ? "Tempo concluído" : "Fim da rodada",
				" · ",
				duration(seconds)
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: percent === null ? "Sem avaliações" : percent + "% de recordação" }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
				remembered,
				" de ",
				count,
				" lembrados por autoavaliação · ",
				total - count,
				" sem avaliar"
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
				"Não lembrei: ",
				errors,
				" · Difícil: ",
				hard
			] }),
			errors > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "ep-go",
				onClick: repeat,
				children: [
					"Revisar erros (",
					errors,
					")"
				]
			}),
			(errors > 0 || hard > 0) && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				onClick: study,
				children: [
					"Reestudar trechos (",
					errors + hard,
					")"
				]
			}),
			children,
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				onClick: exit,
				children: "Concluir"
			})
		]
	});
}
// lib/flashcard-retention.ts
var day = 864e5;
var key = (userId) => "estudapro:retention:" + encodeURIComponent(userId);
function retentionAttempts(userId) {
	try {
		const rows = JSON.parse(localStorage.getItem(key(userId)) ?? "[]");
		return Array.isArray(rows) ? rows.filter((a) => a && Number.isFinite(a.elapsed) && a.elapsed >= day && typeof a.hint === "boolean" && (a.result === "remembered" || a.result === "forgot")) : [];
	} catch {
		return [];
	}
}
function recordRetention(userId, previous, now, result, hint, operation) {
	const elapsed = now - Date.parse(previous ?? "");
	if (!Number.isFinite(elapsed) || elapsed < day) return;
	try {
		localStorage.setItem(key(userId), JSON.stringify([...retentionAttempts(userId), {
			elapsed,
			result,
			hint,
			operation
		}].slice(-500)));
	} catch {}
}
function retentionSummary(rows) {
	return [false, true].map((week) => {
		const group = rows.filter((a) => a.elapsed >= 7 * day === week);
		const unaided = group.filter((a) => !a.hint);
		const aided = group.filter((a) => a.hint);
		const score = (set) => ({
			total: set.length,
			recalled: set.filter((a) => a.result === "remembered").length
		});
		return {
			label: week ? "7 dias ou mais" : "24 h a menos de 7 dias",
			unaided: score(unaided),
			aided: score(aided)
		};
	});
}
function removeRetention(userId, operation) {
	try {
		localStorage.setItem(key(userId), JSON.stringify(retentionAttempts(userId).filter((a) => a.operation !== operation)));
	} catch {}
}
// lib/flashcard-import-limits.ts
var FLASHCARD_FILE_LIMIT = 1e4;
// lib/flashcard-import-file.ts
function parseRows(text, separator) {
	const rows = [];
	let row = [], value = "", quoted = false, closed = false;
	function field() {
		row.push(value.trim());
		value = "";
		closed = false;
	}
	function line() {
		field();
		if (row.some(Boolean)) rows.push(row);
		row = [];
	}
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === "\"") {
				if (text[i + 1] === "\"") {
					value += "\"";
					i++;
				} else {
					quoted = false;
					closed = true;
				}
			} else value += c;
		} else if (c === separator) field();
		else if (c === "\n" || c === "\r") {
			if (c === "\r" && text[i + 1] === "\n") i++;
			line();
		} else if (!closed && c === "\"" && !value.trim()) {
			value = "";
			quoted = true;
		} else if (closed) {
			if (!/\s/.test(c)) throw new Error("Campo entre aspas inválido.");
		} else value += c;
	}
	if (quoted) throw new Error("Campo com aspas abertas.");
	line();
	return rows;
}
function parseFlashcardFile(text, tsv) {
	const clean = text.replace(/^\uFEFF/, "");
	for (const separator of tsv ? ["	"] : [",", ";"]) {
		let rows;
		try {
			rows = parseRows(clean, separator);
		} catch {
			continue;
		}
		if (!rows.length) continue;
		const header = rows[0].map((x) => x.toLowerCase());
		const front = header.findIndex((x) => x === "pergunta" || x === "front");
		const back = header.findIndex((x) => x === "resposta" || x === "back");
		const hasHeader = front >= 0 && back >= 0;
		if (!hasHeader && !rows.every((row) => row.length === 2)) continue;
		const cards = (hasHeader ? rows.slice(1) : rows).map((row) => ({
			front: row[hasHeader ? front : 0],
			back: row[hasHeader ? back : 1]
		}));
		if (!cards.length || cards.length > 1e4) throw new Error("O arquivo precisa ter de 1 a " + FLASHCARD_FILE_LIMIT + " cartões.");
		if (cards.some((c) => !c.front || !c.back || c.front.length > 1e3 || c.back.length > 6e3)) throw new Error("Confira as perguntas e respostas: não podem estar vazias nem exceder 1.000 e 6.000 caracteres, respectivamente.");
		return cards;
	}
	throw new Error("Use duas colunas, ou indique Pergunta e Resposta no cabeçalho.");
}
// lib/anki.worker.ts?worker
function WorkerWrapper(options) {
	return new Worker("/assets/anki.worker-DTrvbIuI.js", { name: options?.name });
}
// components/estudapro/import-flashcards.tsx
function ImportFlashcards({ onClose }) {
	const { state, refresh, busy: appBusy } = useApp();
	const [raw, setRaw] = import_react.useState(""), [subject, setSubject] = import_react.useState(""), [preview, setPreview] = import_react.useState(null), [error, setError] = import_react.useState("");
	const [saving, setSaving] = import_react.useState(false), [progress, setProgress] = import_react.useState(0), [report, setReport] = import_react.useState("");
	const busy = appBusy || saving;
	const [reading, setReading] = import_react.useState(false), [filename, setFilename] = import_react.useState("");
	const worker = import_react.useRef(null);
	import_react.useEffect(() => () => worker.current?.terminate(), []);
	function loadPackage(file) {
		return new Promise((resolve, reject) => {
			const reader = new WorkerWrapper();
			worker.current = reader;
			const timer = setTimeout(() => reject(/* @__PURE__ */ new Error("A leitura demorou demais. Exporte um baralho menor.")), 45e3);
			reader.onmessage = ({ data }) => {
				clearTimeout(timer);
				if (data.error) reject(new Error(data.error));
				else resolve(data);
			};
			reader.onerror = () => {
				clearTimeout(timer);
				reject(/* @__PURE__ */ new Error("Não foi possível iniciar o leitor Anki. Atualize a página e tente novamente."));
			};
			reader.postMessage(file);
		}).finally(() => {
			worker.current?.terminate();
			worker.current = null;
		});
	}
	async function readFile(file) {
		setError("");
		setPreview(null);
		setFilename("");
		setReading(true);
		setReport("");
		setRaw("");
		try {
			if (/\.apkg$/i.test(file.name)) {
				if (file.size > 1e8) throw new Error("O pacote Anki excede 100 MB. Exporte sem mídia ou divida o baralho.");
				const { cards, skipped } = await loadPackage(file);
				setPreview(cards);
				setFilename(file.name);
				setReport("Anki · Apenas texto dos dois primeiros campos. Confira os lados dos cartões na prévia. Mídia, modelos e histórico de revisão não serão importados." + (skipped ? " Cartões ignorados por formato ou tamanho: " + skipped + "." : ""));
				return;
			}
			if (!/\.(csv|tsv)$/i.test(file.name) || file.size > 1e7) throw new Error("Use Anki (.apkg) até 100 MB ou CSV/TSV até 10 MB.");
			const content = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
			setPreview(parseFlashcardFile(content, /\.tsv$/i.test(file.name)));
			setFilename(file.name);
		} catch (e) {
			setError(e instanceof TypeError ? "Salve o arquivo em UTF-8 e tente novamente." : e instanceof Error ? e.message : "Não foi possível ler o arquivo.");
		} finally {
			setReading(false);
		}
	}
	function inspect() {
		setError("");
		setPreview(null);
		const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/).map((line, i) => ({
			line,
			n: i + 1
		})).filter((x) => x.line.trim());
		if (lines.length < 1 || lines.length > 50) {
			setError("Cole de 1 a 50 linhas por lote.");
			return;
		}
		const cards = [];
		for (const { line, n } of lines) {
			const columns = line.split("	").map((x) => x.trim());
			if (columns.length !== 2 || !columns[0] || !columns[1] || columns[0].length > 1e3 || columns[1].length > 6e3) {
				setError("Linha " + n + ": use duas colunas separadas por tabulação, com até 1.000 caracteres na pergunta e 6.000 na resposta.");
				return;
			}
			cards.push({
				front: columns[0],
				back: columns[1]
			});
		}
		if (new TextEncoder().encode(JSON.stringify(cards)).byteLength > 14e4) {
			setError("O lote está muito grande. Divida em partes menores.");
			return;
		}
		setPreview(cards);
	}
	async function save() {
		if (!preview || busy) return;
		setSaving(true);
		setError("");
		setReport("");
		setProgress(0);
		let scanned = 0, inserted = 0;
		const encoder = new TextEncoder();
		try {
			while (scanned < preview.length) {
				let end = Math.min(scanned + 50, preview.length);
				let body = "";
				while (true) {
					body = JSON.stringify({
						action: "importFlashcards",
						id: crypto.randomUUID(),
						data: {
							subject_id: subject || null,
							cards: preview.slice(scanned, end)
						}
					});
					if (encoder.encode(body).byteLength < 145e3) break;
					end = scanned + Math.floor((end - scanned) / 2);
				}
				const response = await fetch("/api/actions", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body
				});
				const result = await response.json();
				if (!response.ok || typeof result.imported !== "number") throw new Error(result.error ?? "O servidor não confirmou este lote.");
				inserted += result.imported;
				scanned = end;
				setProgress(scanned);
			}
			setReport(`${inserted} adicionados · ${scanned - inserted} ignorados (duplicados ou limite da biblioteca).`);
			setPreview(null);
		} catch (e) {
			setError(`Importação interrompida após ${scanned} cartões confirmados (${inserted} adicionados). ${e instanceof Error ? e.message : ""} Você pode reenviar; duplicados são ignorados.`);
		} finally {
			try {
				await refresh();
			} catch {
				setError((message) => message + " Atualize a página para consultar os cartões já salvos.");
			}
			setSaving(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
		wide: true,
		title: "Importar flashcards",
		onClose: () => {
			if (!busy) onClose();
		},
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
				label: "Disciplina",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
					value: subject,
					disabled: busy,
					onChange: (e) => setSubject(e.target.value),
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: "",
						children: "Sem disciplina"
					}), state.subjects.map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
						value: s.id,
						children: s.name
					}, s.id))]
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
				label: "Arquivo Anki (.apkg), CSV ou TSV",
				hint: `Até ${FLASHCARD_FILE_LIMIT.toLocaleString("pt-BR")} cartões · Anki até 100 MB · CSV/TSV em UTF-8 até 10 MB`,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(FilePicker, {
					name: filename,
					children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "file",
						accept: ".apkg,.csv,.tsv,text/csv,text/tab-separated-values",
						disabled: busy || reading,
						onChange: (e) => {
							const file = e.target.files?.[0];
							e.target.value = "";
							if (file) readFile(file);
						}
					})
				})
			}),
			reading && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: "Lendo arquivo…"
			}),
			!filename && /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
				label: "Ou cole perguntas e respostas",
				hint: `Até 50 cartões por vez. Copie duas colunas da planilha, sem cabeçalho: pergunta e resposta.`,
				children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
					rows: 6,
					value: raw,
					maxLength: 145e3,
					disabled: busy || reading,
					onChange: (e) => {
						setFilename("");
						setReport("");
						setRaw(e.target.value);
						setPreview(null);
						setError("");
					}
				})
			}),
			saving && preview && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
				role: "status",
				children: [
					"Processados: ",
					progress,
					" de ",
					preview.length,
					". Mantenha esta janela aberta."
				]
			}),
			report && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				role: "status",
				children: report
			}),
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				role: "alert",
				children: error
			}),
			preview && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				"aria-label": "Prévia",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("h3", { children: [
						"Prévia · ",
						preview.length,
						" ",
						preview.length === 1 ? "cartão" : "cartões"
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("ol", { children: preview.slice(0, 10).map((card, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
						style: { overflowWrap: "anywhere" },
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: card.front }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: card.back })]
					}, i)) }),
					preview.length > 10 && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Primeiros 10 cartões da prévia." }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "form-note",
						children: "Duplicados na mesma disciplina são ignorados. A biblioteca aceita até 20.000 cartões."
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "form-footer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "outline",
					disabled: busy,
					onClick: onClose,
					children: "Cancelar"
				}), preview ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					disabled: busy,
					onClick: () => void save(),
					children: "Confirmar importação"
				}) : /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					disabled: !raw.trim() || busy || reading,
					onClick: inspect,
					children: "Ver prévia"
				})]
			})
		]
	});
}
// components/estudapro/library-menu.tsx
function LibraryMenu({ label, children, trigger }) {
	const ref = import_react.useRef(null);
	const [open, setOpen] = import_react.useState(false);
	const [retain, setRetain] = import_react.useState(false);
	import_react.useEffect(() => {
		if (open) {
			setRetain(true);
			return;
		}
		if (!retain) return;
		if (!CSS.supports("selector(details::details-content)") || matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setRetain(false);
			return;
		}
		const timeout = window.setTimeout(() => setRetain(false), motionTime(ref.current, "--menu-out"));
		return () => clearTimeout(timeout);
	}, [open, retain]);
	import_react.useLayoutEffect(() => {
		const root = ref.current;
		if (!open || !root?.open) return;
		const trigger = root.querySelector("summary");
		const menu = root.querySelector(".library-menu-options");
		function align() {
			const rect = trigger.getBoundingClientRect();
			const viewport = window.visualViewport;
			const left = (viewport?.offsetLeft ?? 0) + 10, top = (viewport?.offsetTop ?? 0) + 10;
			const right = left + (viewport?.width ?? document.documentElement.clientWidth) - 20;
			const bottom = top + (viewport?.height ?? innerHeight) - 20;
			const below = bottom - rect.bottom - 6, above = rect.top - top - 6;
			const up = menu.scrollHeight > below && above > below;
			menu.dataset.side = up ? "above" : "below";
			menu.style.maxHeight = Math.max(44, up ? above : below) + "px";
			menu.style.maxWidth = Math.max(0, right - left) + "px";
			menu.style.translate = "none";
			const box = menu.getBoundingClientRect();
			const x = Math.max(left, Math.min(right - box.width, rect.right - box.width));
			const y = Math.max(top, Math.min(bottom - box.height, up ? rect.top - box.height - 6 : rect.bottom + 6));
			menu.style.translate = x - box.left + "px " + (y - box.top) + "px";
		}
		function outside(event) {
			if (event.target instanceof Node && !root?.contains(event.target) && root) root.open = false;
		}
		function keys(event) {
			if (!root?.open) return;
			if ([
				"ArrowDown",
				"ArrowUp",
				"Home",
				"End"
			].includes(event.key)) {
				if (!(event.target instanceof Node) || !root.contains(event.target)) return;
				const actions = Array.from(menu.querySelectorAll("button:enabled,a[href]"));
				if (!actions.length) return;
				event.preventDefault();
				const index = actions.indexOf(document.activeElement);
				actions[event.key === "Home" ? 0 : event.key === "End" ? actions.length - 1 : event.key === "ArrowDown" ? (index + 1) % actions.length : index < 1 ? actions.length - 1 : index - 1].focus();
			}
			if (event.key === "Escape" && root?.open) {
				event.preventDefault();
				root.open = false;
				trigger.focus({ preventScroll: true });
			}
		}
		function choose(event) {
			if (root && event.target instanceof Element && event.target.closest("button,a")) {
				root.open = false;
				trigger.focus({ preventScroll: true });
			}
		}
		const ctl = new AbortController(), signal = ctl.signal;
		document.addEventListener("pointerdown", outside, {
			signal,
			capture: true
		});
		document.addEventListener("focusin", outside, { signal });
		document.addEventListener("keydown", keys, { signal });
		menu.addEventListener("click", choose, { signal });
		window.addEventListener("resize", align, { signal });
		window.visualViewport?.addEventListener("resize", align, { signal });
		window.addEventListener("scroll", align, {
			signal,
			capture: true,
			passive: true
		});
		align();
		return () => ctl.abort();
	}, [open]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		ref,
		onToggle: (event) => setOpen(event.currentTarget.open),
		className: "library-menu",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", {
			"aria-label": label,
			title: label,
			children: trigger ?? /* @__PURE__ */ import_jsx_runtime.jsx(MoreVertical, {})
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "library-menu-options",
			inert: !open,
			children: (open || retain) && children
		})]
	});
}
// lib/domain.ts
function dayKey(value = Date.now(), timezone = "America/Fortaleza") {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(new Date(value));
	return `${parts.find((p) => p.type === "year").value}-${parts.find((p) => p.type === "month").value}-${parts.find((p) => p.type === "day").value}`;
}
// lib/flashcards.ts
var flashcardContent = objectType({
	front: stringType().trim().min(1, "Escreva a pergunta.").max(1e3),
	back: stringType().trim().min(1, "Escreva a resposta.").max(6e3)
});
flashcardContent.extend({
	pdf_id: stringType().uuid(),
	annotation_id: stringType().uuid(),
	source_revision: numberType().int().min(0)
});
flashcardContent.extend({
	second: flashcardContent.optional(),
	revision: numberType().int().min(0)
});
objectType({
	revision: numberType().int().min(0),
	operation_id: stringType().uuid(),
	result: enumType(["remembered", "forgot"]),
	grade: enumType([
		"again",
		"hard",
		"good",
		"easy"
	]).optional()
}).refine((d) => !d.grade || d.grade === "again" === (d.result === "forgot"));
function annotationText(input) {
	return input.kind === "highlight" ? input.quote : input.kind === "text" ? input.text : "";
}
function selectFlashcards(state, f = {}) {
	return state.flashcards.filter((card) => (!f.subjectId || card.subject_id === f.subjectId) && (!f.examId || !!card.subject_id && state.examSubjects.some((link) => link.subject_id === card.subject_id && link.exam_id === f.examId)) && (!f.from || dayKey(card.created_at, state.preferences.timezone) >= f.from) && (!f.to || dayKey(card.created_at, state.preferences.timezone) <= f.to));
}
// components/estudapro/flashcards.tsx
function Source({ card, onOpen, hideReader = false }) {
	const { navigate } = useApp();
	if (card.source_kind === "import") return /* @__PURE__ */ import_jsx_runtime.jsx("p", {
		className: "flashcard-source",
		children: "Cartão importado · sem vínculo com PDF"
	});
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "flashcard-source",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
				card.source_title,
				" · página ",
				card.source_page
			] }),
			card.pdf_id ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [!hideReader && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "text-action",
				onClick: () => {
					onOpen?.();
					navigate("pdf", {
						id: card.pdf_id,
						page: card.source_page,
						mark: card.annotation_id ?? void 0
					});
				},
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 14 }), "Ver página no leitor"]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("a", {
				href: `/api/pdfs/${card.pdf_id}/content#page=${card.source_page}`,
				target: "_blank",
				rel: "noreferrer",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 14 }),
					"Abrir PDF original",
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "sr-only",
						children: " em outra aba"
					})
				]
			})] }) : /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "PDF original removido · conteúdo do cartão preservado" }),
			card.source_text && /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Trecho usado na criação" }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: card.source_text })] })
		]
	});
}
function FlashcardEditor({ source, record, onClose, tutor }) {
	const { state, mutate, busy: appBusy } = useApp(), [saving, setSaving] = import_react.useState(false), busy = appBusy || saving, [id] = import_react.useState(() => record?.id ?? crypto.randomUUID()), [front, setFront] = import_react.useState(record?.front ?? tutor?.front ?? ""), [back, setBack] = import_react.useState(record?.back ?? tutor?.back ?? (source ? annotationText(source.annotation) : "")), [error, setError] = import_react.useState("");
	const [suggested, selectIdea] = import_react.useState();
	const [second, split] = import_react.useState(null);
	const material = (source ? annotationText(source.annotation) : record?.source_text || tutor?.excerpt || "").trim();
	const excerpt = (material || (record?.source_kind === "import" ? record.back : "")).slice(0, 2500);
	const same = second && front.trim() === second.front.trim() && back.trim() === second.back.trim();
	const [accepted, accept] = import_react.useState("");
	const key = JSON.stringify([
		front,
		back,
		second
	]);
	const tooLong = front.trim().length > 1e3 || back.trim().length > 6e3;
	const current = record ? state.flashcards.find((c) => c.id === record.id) : void 0, stale = !!record && current?.revision !== record.revision;
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		tone: "practice",
		wide: true,
		title: record ? "Editar flashcard" : tutor ? "Criar flashcard do Tutor" : "Criar flashcard da marcação",
		description: tutor ? tutor.title + " · página " + tutor.page : record?.source_kind === "import" ? "Cartão importado" : record ? `${record.source_title} · página ${record.source_page}` : source ? `${source.pdf.title} · página ${source.annotation.page}` : void 0,
		onClose: () => {
			if (!busy) onClose();
		},
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: async (event) => {
				event.preventDefault();
				if (tooLong || busy || stale || same || !front.trim() || !back.trim() || second && (!second.front.trim() || !second.back.trim())) return;
				if (accepted !== key && [{
					front,
					back
				}, ...second ? [second] : []].some((q) => identical(state.flashcards, q, record?.id))) {
					accept(key);
					setError("Já existe um cartão igual. Confira o conteúdo e clique novamente em salvar se quiser manter a cópia.");
					return;
				}
				setSaving(true);
				setError("");
				try {
					const annotation = source?.ensureSaved ? await source.ensureSaved() : source?.annotation;
					if (!record && !tutor && (!annotation || !("revision" in annotation))) {
						setError("Não foi possível salvar o grifo. Tente novamente.");
						return;
					}
					const data = record ? {
						front,
						back,
						revision: record.revision,
						second: second ?? void 0
					} : tutor ? {
						front,
						back,
						pdf_id: tutor.pdf,
						page: tutor.page,
						excerpt: tutor.excerpt
					} : {
						front,
						back,
						pdf_id: source.pdf.id,
						annotation_id: annotation.id,
						source_revision: annotation.revision
					};
					if (await mutate({
						action: record ? "editFlashcard" : tutor ? "tutorCard" : "createFlashcard",
						id,
						data
					}, second ? "Cartão dividido." : record ? "Flashcard atualizado." : "Flashcard salvo. Você pode revisá-lo na área Flashcards.")) onClose();
					else setError("Não foi possível salvar. Seu texto foi mantido para tentar novamente. Se a marcação mudou, feche esta janela, atualize as anotações e confira o trecho.");
				} finally {
					setSaving(false);
				}
			},
			children: [
				stale && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: "O cartão foi alterado ou excluído em outra aba. Copie suas alterações e reabra a versão atual antes de salvar."
				}),
				source?.ensureSaved && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-note",
					children: "Salvar o cartão também salva o grifo no PDF."
				}),
				source && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-note",
					children: source.annotation.kind === "ink" ? "Este traço não contém texto extraível. Digite a pergunta e a resposta com base no trecho sublinhado." : "Edite os dois lados ou inverta a pergunta e a resposta."
				}),
				material && /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
					className: "ep-coach",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Conferir trecho de origem" }), /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: material })]
				}),
				excerpt.length >= 25 && /* @__PURE__ */ import_jsx_runtime.jsx(CardCoach, {
					excerpt,
					original: record,
					busy,
					apply: (idea) => {
						selectIdea(idea);
						setFront(idea.front);
						setBack(idea.back);
						setError("");
					}
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flashcard-compose",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flashcard-compose-question",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
								label: "Frente · pergunta",
								hint: "Faça uma pergunta que possa ser respondida sem consultar o PDF.",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
									"data-dialog-focus": true,
									required: true,
									rows: 3,
									maxLength: 1e3,
									value: front,
									onChange: (e) => setFront(e.target.value),
									placeholder: "Ex.: Quais são os requisitos deste instituto?",
									disabled: busy
								})
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flashcard-swap",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								type: "button",
								variant: "outline",
								disabled: busy,
								onClick: () => {
									setFront(back);
									setBack(front);
								},
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeftRight, { size: 18 }), "Inverter pergunta e resposta"]
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flashcard-compose-answer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
								label: "Verso · resposta",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
									required: true,
									rows: 7,
									maxLength: 6e3,
									value: back,
									onChange: (e) => setBack(e.target.value),
									placeholder: "Escreva a resposta que deseja memorizar.",
									disabled: busy
								})
							})
						})
					]
				}),
				suggested && "evidence" in suggested && (suggested.front !== front || suggested.back !== back) && /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "Rascunho alterado. A análise da IA vale apenas para a sugestão original." }),
				/* @__PURE__ */ import_jsx_runtime.jsx(DraftCheck, {
					front,
					back,
					source: material,
					id: record?.id
				}),
				record && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "ep-split",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						disabled: busy,
						variant: "outline",
						onClick: () => split(second ? null : {
							front: "",
							back: ""
						}),
						children: second ? "Cancelar divisão" : "Dividir cartão"
					}), second && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Separe as ideias nos dois cartões. O primeiro mantém o histórico; o segundo começa sem revisões." }),
						/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
							label: "Segunda pergunta",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								required: true,
								maxLength: 1e3,
								disabled: busy,
								value: second.front,
								onChange: (e) => split({
									...second,
									front: e.target.value
								})
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
							label: "Segunda resposta",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								required: true,
								maxLength: 6e3,
								disabled: busy,
								value: second.back,
								onChange: (e) => split({
									...second,
									back: e.target.value
								})
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(DraftCheck, {
							...second,
							source: material,
							id: record.id
						}),
						same && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							children: "Diferencie os dois cartões antes de salvar."
						})
					] })]
				}),
				tooLong && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: "O texto foi preservado. Reduza a pergunta para até 1.000 caracteres e a resposta para até 6.000 antes de salvar."
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-note",
					children: record?.source_kind === "import" ? "Este cartão foi importado e não está vinculado a um PDF." : "O cartão guarda a referência do PDF e da página. Alterações futuras na marcação não modificam o cartão."
				}),
				error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy,
						onClick: onClose,
						children: "Cancelar"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
						type: "submit",
						disabled: busy || stale || tooLong || !!same || !!second && (!second.front.trim() || !second.back.trim()) || !front.trim() || !back.trim(),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { size: 16 }), busy ? "Salvando…" : second ? "Salvar dois cartões" : "Salvar flashcard"]
					})]
				})
			]
		})
	});
}
function RetentionSummary({ refreshKey }) {
	const { userId } = useApp();
	const [rows, setRows] = import_react.useState([]);
	import_react.useEffect(() => {
		setRows(retentionSummary(retentionAttempts(userId)));
	}, [userId, refreshKey]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		className: "fc-origin",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Minha retenção" }),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-note",
				children: "Tentativas registradas neste navegador, por tempo desde a revisão anterior. Os resultados são autoavaliados."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("ul", { children: rows.map((row) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [row.label, ":"] }),
				" ",
				row.unaided.total ? row.unaided.recalled + "/" + row.unaided.total + " sem pista" : "sem tentativas sem pista",
				" · ",
				row.aided.total ? row.aided.recalled + "/" + row.aided.total + " com pista" : "sem tentativas com pista"
			] }, row.label)) })
		]
	});
}
function LearningMap({ onReview }) {
	const { state, busy } = useApp();
	const now = useReviewTime();
	const rows = import_react.useMemo(() => {
		const groups = /* @__PURE__ */ new Map();
		for (const card of state.flashcards) {
			const group = groups.get(card.subject_id);
			if (group) group.push(card);
			else groups.set(card.subject_id, [card]);
		}
		return [...groups].map(([id, cards]) => {
			const due = prioritize(cards, (c) => c.memory, state.learning?.retention ?? 90, now, false);
			return {
				urgency: due.length ? priorityFor(due[0].memory, state.learning?.retention ?? 90, now).score : -1,
				id,
				name: state.subjects.find((subject) => subject.id === id)?.name ?? "Sem disciplina",
				total: cards.length,
				due,
				reviewed: cards.filter((c) => c.last_result !== null).length,
				forgot: cards.filter((c) => c.last_result === "forgot").length
			};
		}).sort((a, b) => b.urgency - a.urgency || b.due.length - a.due.length || b.forgot - a.forgot || a.name.localeCompare(b.name, "pt-BR"));
	}, [state, now]);
	if (!rows.length) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
		className: "fc-origin fc-map",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Mapa de aprendizagem · todas as disciplinas" }),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-note",
				children: "Retrato dos seus flashcards por disciplina. “Não lembrei” considera o último resultado de cada cartão."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("ul", { children: rows.map((row) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: row.name }), /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
				row.reviewed,
				" de ",
				row.total,
				" revisados · ",
				row.forgot,
				" não lembrei · ",
				row.due.length,
				" para revisar"
			] })] }), row.due.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
				variant: "outline",
				disabled: busy,
				"aria-label": "Revisar cartões de " + row.name,
				onClick: () => onReview(row.due.slice(0, 5).map((card) => card.id)),
				children: ["Revisar ", Math.min(5, row.due.length)]
			})] }, row.id ?? "unassigned")) })
		]
	});
}
function Flashcards(_props = {}) {
	const { state, filter, setFilter, navigate, busy } = useApp(), [query, setQuery] = import_react.useState(""), [pdf, setPdf] = import_react.useState(""), [status, setStatus] = import_react.useState("all"), [limit, setLimit] = import_react.useState(30), [editing, setEditing] = import_react.useState(null), [deleting, setDeleting] = import_react.useState(null), [reviewing, setReviewing] = import_react.useState(null), [guided, setGuided] = import_react.useState(null);
	const recurring = useRecurring();
	const base = import_react.useMemo(() => selectFlashcards(state, filter), [state, filter]);
	const sources = import_react.useMemo(() => [...new Map(base.map((c) => [c.origin_pdf_id, c.source_title])).entries()], [base]);
	const subjectName = state.subjects.find((s) => s.id === filter.subjectId)?.name;
	function discipline(value) {
		setFilter({
			...filter,
			subjectId: value || void 0
		});
		setPdf("");
		setLimit(30);
	}
	const [importOpen, setImportOpen] = import_react.useState(false);
	const term = query.trim().toLocaleLowerCase("pt-BR");
	const matching = import_react.useMemo(() => base.filter((c) => (!pdf || c.origin_pdf_id === pdf) && (!term || c.front.toLocaleLowerCase("pt-BR").includes(term) || c.back.toLocaleLowerCase("pt-BR").includes(term))), [
		base,
		pdf,
		term
	]);
	const now = useReviewTime();
	const [boost, begin] = import_react.useState(null);
	const target = state.learning?.retention ?? 90;
	const due = import_react.useMemo(() => prioritize(matching, (c) => c.memory, target, now, false), [
		matching,
		target,
		now
	]);
	const { ids: favoriteList } = useFavorites("card");
	const favorites = import_react.useMemo(() => new Set(favoriteList), [favoriteList]);
	const saved = import_react.useMemo(() => matching.filter((c) => favorites.has(c.id)), [matching, favorites]);
	const fresh = import_react.useMemo(() => matching.filter((c) => !c.review_count), [matching]);
	const forgot = import_react.useMemo(() => matching.filter((c) => c.last_result === "forgot"), [matching]);
	const queues = [
		{
			id: "saved",
			label: "Favoritos",
			rows: saved
		},
		{
			id: "due",
			label: "Para revisar",
			rows: due
		},
		{
			id: "all",
			label: "Todos",
			rows: matching
		},
		{
			id: "new",
			label: "Novos",
			rows: fresh
		},
		{
			id: "forgot",
			label: "Não lembrei",
			rows: forgot
		}
	];
	const queue = (queues.find((q) => q.id === status) ?? queues[0]).rows;
	const cards = import_react.useMemo(() => status === "due" ? queue : [...queue].sort((a, b) => a.review_count - b.review_count || a.created_at.localeCompare(b.created_at)), [status, queue]);
	const recommended = import_react.useMemo(() => {
		if (status === "all" || status === "due") return due;
		const eligible = new Set(cards.map((c) => c.id));
		return due.filter((c) => eligible.has(c.id));
	}, [
		status,
		cards,
		due
	]);
	const first = recommended[0];
	const narrowed = Boolean(query || pdf || filter.subjectId || status !== "all");
	function clearSelection() {
		setQuery("");
		discipline("");
		setStatus("all");
	}
	const params = new URLSearchParams({
		type: "flashcards",
		format: "csv"
	});
	for (const [key, value] of Object.entries(filter)) if (value) params.set(key, value);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "flashcards-page",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "paper-heading",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", { children: "Flashcards" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "button-row",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
						"data-function": "content",
						variant: "outline",
						onClick: () => navigate("pdf"),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 16 }), "Criar no leitor"]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
						variant: "outline",
						onClick: () => setImportOpen(true),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, {}), "Importar flashcards"]
					})]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("section", {
				"aria-label": "Biblioteca de cartões",
				className: "flashcards-panel",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flashcards-body",
					children: [
						filter.subjectId && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
							variant: "outline",
							"aria-label": "Remover filtro de disciplina",
							onClick: () => discipline(""),
							children: [
								"Disciplina: ",
								subjectName || "Indisponível",
								" ×"
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(ResumeRounds, { fallback: first ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "ep-next",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: state.subjects.find((s) => s.id === first.subject_id)?.name || first.source_title }), /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
								priorityFor(first.memory, target, now).reason,
								" · ",
								recommended.length,
								" ",
								recommended.length === 1 ? "pendente" : "pendentes"
							] })] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled: busy,
								onClick: () => begin(recommended.slice(0, 5).map((c) => c.id)),
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 16 }),
									"Revisar agora · ",
									Math.min(5, recommended.length)
								]
							})]
						}) : cards.length ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "ep-next",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [
								cards.length,
								" ",
								cards.length === 1 ? "cartão disponível" : "cartões disponíveis"
							] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								disabled: busy,
								onClick: () => setReviewing(cards.map((c) => c.id)),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 16 }), "Revisar seleção"]
							})]
						}) : null }, String(!!boost) + String(!!reviewing) + String(!!guided)),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "fc-queue-bar",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "fc-queues",
								role: "group",
								"aria-label": "Selecionar cartões para revisar",
								children: queues.map((q) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									"aria-pressed": status === q.id,
									onClick: () => {
										setStatus(q.id);
										setLimit(30);
									},
									children: [
										q.label,
										" ",
										/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: q.rows.length })
									]
								}, q.id))
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "paper-options",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
								className: "paper-filters",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Busca e filtros", query || pdf || filter.subjectId ? " · ativos" : ""] }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flashcards-filters",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Buscar", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
												type: "search",
												value: query,
												placeholder: "Pergunta ou resposta",
												onChange: (e) => {
													setQuery(e.target.value);
													setLimit(30);
												}
											})] }),
											/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Disciplina", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												value: filter.subjectId ?? "",
												onChange: (e) => discipline(e.target.value),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "",
													children: "Todas as disciplinas"
												}), state.subjects.map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: s.id,
													children: s.name
												}, s.id))]
											})] }),
											/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Material", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												value: pdf,
												onChange: (e) => {
													setPdf(e.target.value);
													setLimit(30);
												},
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: "",
													children: "Todos os materiais"
												}), sources.map(([id, title]) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: id,
													children: title
												}, id))]
											})] })
										]
									}),
									(query || pdf || filter.subjectId) && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										className: "text-action",
										onClick: () => {
											setQuery("");
											discipline("");
										},
										children: "Limpar filtros"
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
								className: "fc-advanced",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Planejamento e desempenho" }),
									/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
										variant: "outline",
										disabled: !cards.length || busy,
										onClick: () => setReviewing(cards.map((c) => c.id)),
										children: [
											"Planejar revisão (",
											cards.length,
											")"
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx(LearningMap, { onReview: setReviewing }),
									/* @__PURE__ */ import_jsx_runtime.jsx(History, {}),
									/* @__PURE__ */ import_jsx_runtime.jsx(RetentionSummary, { refreshKey: state.flashcards })
								]
							})]
						}),
						cards.length ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flashcards-grid",
							children: cards.slice(0, limit).map((card) => {
								const next = nextFlashcardReview(card);
								return /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
									className: "flashcard-tile",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flashcard-tile-top",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx(Tag, {
													tone: card.review_count ? "neutral" : "blue",
													children: card.review_count ? `${card.review_count} ${card.review_count === 1 ? "revisão" : "revisões"}` : "Novo"
												}),
												next !== null && /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: next <= now ? "Pendente" : "Revisão em " + new Intl.DateTimeFormat("pt-BR", {
													dateStyle: "short",
													timeStyle: "short",
													timeZone: "America/Fortaleza"
												}).format(next) }),
												/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: state.subjects.find((s) => s.id === card.subject_id)?.name ?? "Sem disciplina" })
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "flashcard-side-label",
											children: "Pergunta"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: card.front }),
										/* @__PURE__ */ import_jsx_runtime.jsx(MemoryInfo, { m: card.memory }),
										recurring[card.id] && /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
											className: "ep-coach",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: [recurring[card.id], " erros nas últimas 5 tentativas"] }),
												/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "O enunciado pode estar dificultando a revisão." }),
												/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													type: "button",
													variant: "outline",
													disabled: busy,
													onClick: () => setEditing(card),
													children: "Simplificar ou dividir"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
													/* @__PURE__ */ import_jsx_runtime.jsxs("summary", { children: ["Reestudar ", card.source_kind === "import" ? "resposta" : "trecho"] }),
													/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: card.source_text || card.back }),
													/* @__PURE__ */ import_jsx_runtime.jsx(Source, { card })
												] })
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
											className: "flashcard-answer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Ver resposta" }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: card.back })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("details", {
											className: "fc-origin",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: card.source_kind === "import" ? "Cartão importado" : "Origem · página " + card.source_page }), /* @__PURE__ */ import_jsx_runtime.jsx(Source, { card })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flashcard-actions",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
												variant: "outline",
												size: "sm",
												disabled: busy,
												onClick: () => setReviewing([card.id]),
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 15 }), "Revisar"]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs(LibraryMenu, {
												label: "Mais opções do flashcard",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														disabled: busy,
														onClick: () => setGuided([card.id]),
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { size: 16 }), "Praticar por escrito"]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														disabled: busy,
														onClick: () => setEditing(card),
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { size: 16 }), "Editar cartão"]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														className: "danger",
														disabled: busy,
														onClick: () => setDeleting(card),
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 16 }), "Excluir cartão"]
													})
												]
											})]
										})
									]
								}, card.id);
							})
						}) : /* @__PURE__ */ import_jsx_runtime.jsx(Empty, {
							icon: Layers,
							title: narrowed ? "Nenhum cartão nesta seleção" : "Você ainda não tem flashcards",
							description: narrowed ? "Tente outra busca ou limpe os filtros para ver todos os cartões." : "Crie um cartão a partir de um grifo ou importe uma coleção.",
							action: narrowed ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								variant: "outline",
								onClick: clearSelection,
								children: "Limpar filtros"
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								"data-function": "content",
								variant: "outline",
								onClick: () => navigate("pdf"),
								children: ["Abrir leitor de PDF", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 16 })]
							})
						}),
						cards.length > limit && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							onClick: () => setLimit((n) => n + 30),
							children: "Mostrar mais cartões"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flashcards-export",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
								className: "text-action",
								href: "/api/export?" + params,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { size: 15 }), "Exportar cartões em CSV"]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "A busca e a fila selecionada não limitam a exportação." })]
						})
					]
				})
			}),
			importOpen && /* @__PURE__ */ import_jsx_runtime.jsx(ImportFlashcards, { onClose: () => setImportOpen(false) }),
			editing && /* @__PURE__ */ import_jsx_runtime.jsx(FlashcardEditor, {
				record: editing,
				onClose: () => setEditing(null)
			}),
			deleting && /* @__PURE__ */ import_jsx_runtime.jsx(DeleteFlashcard, {
				record: deleting,
				onClose: () => setDeleting(null)
			}),
			guided && /* @__PURE__ */ import_jsx_runtime.jsx(ReviewFlashcards, {
				guided: true,
				ids: guided,
				onClose: () => setGuided(null)
			}),
			boost && /* @__PURE__ */ import_jsx_runtime.jsx(ReviewFlashcards, {
				quick: true,
				ids: boost,
				onClose: () => begin(null)
			}),
			reviewing && /* @__PURE__ */ import_jsx_runtime.jsx(ReviewFlashcards, {
				ids: reviewing,
				onClose: () => setReviewing(null)
			})
		]
	});
}
function DeleteFlashcard({ record, onClose }) {
	const { state, mutate, busy } = useApp(), [error, setError] = import_react.useState(""), stale = state.flashcards.find((c) => c.id === record.id)?.revision !== record.revision;
	return /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
		title: "Excluir flashcard",
		onClose: () => {
			if (!busy) onClose();
		},
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
				className: "confirm-copy",
				children: [
					"Excluir o cartão ",
					/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: record.front }),
					"? ",
					record.source_kind !== "import" && "A marcação no PDF será preservada."
				]
			}),
			stale && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				children: "O cartão mudou. Feche e confira a versão atual antes de excluir."
			}),
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "form-footer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "outline",
					disabled: busy,
					onClick: onClose,
					children: "Cancelar"
				}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "destructive",
					disabled: busy || stale,
					onClick: async () => {
						if (await mutate({
							action: "deleteFlashcard",
							id: record.id,
							data: { revision: record.revision }
						}, "Flashcard excluído.")) onClose();
						else setError("Não foi possível excluir. Tente novamente.");
					},
					children: "Excluir cartão"
				})]
			})
		]
	});
}
function ResumeRounds({ onlyQuick = false, fallback }) {
	const { state, userId, busy } = useApp();
	const [active, setActive] = import_react.useState(null);
	const rounds = import_react.useMemo(() => {
		if (active) return [];
		try {
			const available = new Set(state.flashcards.map((c) => c.id));
			return (onlyQuick ? [[true, false]] : [
				[true, false],
				[false, false],
				[false, true]
			]).flatMap(([quick, guided]) => {
				const round = recoverRound(readRound(localStorage, userId, quick, guided), available);
				return round ? [{
					quick,
					round
				}] : [];
			});
		} catch {
			return [];
		}
	}, [
		active,
		onlyQuick,
		state.flashcards,
		userId
	]);
	if (active) return /* @__PURE__ */ import_jsx_runtime.jsx(ReviewFlashcards, {
		quick: active.quick,
		guided: active.round.guided,
		initial: active.round,
		ids: active.round.list,
		onClose: () => setActive(null)
	});
	if (!rounds.length) return fallback ?? null;
	if (!onlyQuick) {
		const [first, ...others] = rounds;
		const label = (r) => r.quick ? "Revisão rápida" : r.round.guided ? "Prática escrita" : "Revisão";
		const pending = (r) => r.round.list.length - Object.keys(r.round.answers ?? {}).length;
		return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "ep-next",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: label(first) }), /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
				pending(first),
				" ",
				pending(first) === 1 ? "cartão restante" : "cartões restantes"
			] })] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				disabled: busy,
				onClick: () => setActive(first),
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 16 }), "Continuar sessão"]
			})]
		}), (others.length > 0 || fallback) && /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
			className: "fc-others",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Outras opções de revisão" }),
				fallback,
				others.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
					disabled: busy,
					variant: "outline",
					onClick: () => setActive(r),
					children: [
						label(r),
						" · ",
						pending(r)
					]
				}, label(r)))
			]
		})] });
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(import_jsx_runtime.Fragment, { children: rounds.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
		disabled: busy,
		variant: "outline",
		onClick: () => setActive(r),
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 16 }),
			r.quick ? "Retomar revisão rápida" : r.round.guided ? "Retomar prática escrita" : "Retomar revisão",
			" · ",
			r.round.list.length - Object.keys(r.round.answers ?? {}).length
		]
	}, String(r.quick) + String(r.round.guided))) });
}
function ReviewFlashcards({ ids, onClose, guided = false, quick = false, initial }) {
	const { state, busy, userId } = useApp();
	const [pool] = import_react.useState(() => ids.map((id) => ({
		key: "c:" + id,
		id
	})));
	const [saved] = import_react.useState(() => {
		try {
			const last = recoverRound(readRound(localStorage, userId, quick, guided), new Set(state.flashcards.map((c) => c.id)));
			return last?.guided === guided ? last : null;
		} catch {
			return null;
		}
	});
	const [round, run] = import_react.useState(() => initial ?? (quick || ids.length === 1 ? {
		list: ids,
		opt: {
			...defaults,
			strategy: quick ? "smart" : "original",
			retention: state.learning?.retention ?? 90
		},
		seed: quick ? Math.floor(Math.random() * 1e6) + 1 : 0,
		guided
	} : null));
	const [study, read] = import_react.useState(false);
	function start(list, opt, reading = false) {
		read(reading);
		run({
			list,
			opt,
			seed: Math.floor(Math.random() * 1e6) + 1,
			guided
		});
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		tone: "practice",
		title: guided ? "Prática por escrito" : "Revisar flashcards",
		onClose: () => {
			if (!busy) onClose();
		},
		children: round ? /* @__PURE__ */ import_jsx_runtime.jsx(CardRound, {
			round,
			study,
			start,
			quick,
			onClose
		}, round.seed) : /* @__PURE__ */ import_jsx_runtime.jsx(Setup, {
			items: pool,
			exit: onClose,
			start: (list, opt) => start(list.map((i) => i.id), opt),
			resume: saved ? () => run(saved) : void 0
		})
	});
}
function CardRound({ round, study, start, quick, onClose }) {
	const { state, busy, userId } = useApp();
	const { list, opt, seed, guided } = round;
	const [index, go] = import_react.useState(round.index ?? 0), [paused, pause] = import_react.useState(false);
	const [answers, rate] = import_react.useState(round.answers ?? {});
	const [end, finish] = import_react.useState(false);
	const done = index >= list.length || end;
	const clock = usePracticeTime(!done && !paused && !busy, round.seconds ?? 0);
	const expired = opt.minutes > 0 && clock.seconds >= opt.minutes * 60;
	import_react.useEffect(() => {
		if (expired && !busy) finish(true);
	}, [expired, busy]);
	const card = import_react.useMemo(() => state.flashcards.find((c) => c.id === list[index]), [
		state.flashcards,
		list,
		index
	]);
	const { remaining, count } = import_react.useMemo(() => reviewProgress(list, answers), [list, answers]);
	const question = import_react.useMemo(() => card && !study ? promptFor(opt.format, index, card.source_text, card, seed) : null, [
		card,
		study,
		opt.format,
		index,
		seed
	]);
	const checkpoint = Math.floor(clock.seconds / 15), seconds = import_react.useRef(clock.seconds);
	seconds.current = clock.seconds;
	import_react.useEffect(() => {
		if (study || !seed) return;
		try {
			if (done) saveRound(localStorage, userId, quick, guided, remaining.length ? JSON.stringify({
				...round,
				list: remaining,
				index: 0,
				answers: {},
				seconds: 0
			}) : null);
			else {
				function save() {
					try {
						saveRound(localStorage, userId, quick, guided, JSON.stringify({
							...round,
							index,
							answers,
							seconds: seconds.current
						}));
					} catch {}
				}
				save();
				window.addEventListener("pagehide", save);
				return () => {
					window.removeEventListener("pagehide", save);
					save();
				};
			}
		} catch {}
	}, [
		index,
		answers,
		done,
		userId,
		quick,
		guided,
		remaining,
		study,
		round,
		paused,
		checkpoint,
		seed
	]);
	const redo = (hard) => start(list.filter((id) => answers[id] === "again" || hard && answers[id] === "hard"), {
		...opt,
		minutes: 0
	}, hard);
	if (done) return study ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
		onClick: onClose,
		children: "Concluir reestudo"
	}) : /* @__PURE__ */ import_jsx_runtime.jsx(Report, {
		seconds: clock.seconds,
		total: list.length,
		answers,
		expired,
		exit: onClose,
		study: () => redo(true),
		repeat: () => redo(false),
		children: remaining.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
			onClick: () => start(remaining, opt),
			children: [
				"Retomar não avaliados (",
				remaining.length,
				")"
			]
		})
	});
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "paper-review-head",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
					className: "round-count",
					children: [
						index + 1,
						" / ",
						list.length,
						" · ",
						duration(opt.minutes ? Math.max(0, opt.minutes * 60 - clock.seconds) : clock.seconds)
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "sr-only",
					role: "status",
					children: busy ? "Salvando…" : "Cartão " + (index + 1) + " de " + list.length
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "fc-completion",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("progress", {
						className: "fc-progress",
						"aria-label": study ? "Cartão em leitura" : "Cartões avaliados",
						value: study ? index + 1 : count,
						max: list.length
					}), !study && /* @__PURE__ */ import_jsx_runtime.jsxs("small", { children: [
						count,
						" ",
						count === 1 ? "avaliado" : "avaliados"
					] })]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					"aria-label": paused ? "Continuar revisão" : "Pausar revisão",
					disabled: busy,
					onClick: () => pause(!paused),
					children: paused ? /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 20 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 20 })
				})
			]
		}),
		paused && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
			onClick: () => pause(false),
			children: "Retomar revisão"
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx("div", {
			hidden: paused,
			children: !card ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Cartão indisponível." }), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
				onClick: () => go((i) => i + 1),
				children: "Avançar"
			})] }) : study ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "ep-report",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: card.front }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: card.back }),
					card.source_text && card.source_text !== card.back && /* @__PURE__ */ import_jsx_runtime.jsx("blockquote", { children: card.source_text }),
					/* @__PURE__ */ import_jsx_runtime.jsx(Source, {
						card,
						onOpen: onClose
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						onClick: () => go((i) => i + 1),
						children: "Avançar"
					})
				]
			}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [(opt.strategy === "smart" || opt.strategy === "due") && /* @__PURE__ */ import_jsx_runtime.jsx(Reason, { memory: card.memory }), /* @__PURE__ */ import_jsx_runtime.jsx(ReviewCard, {
				card,
				question,
				guided,
				onSkip: () => go((i) => i + 1),
				onRated: (grade) => {
					rate((old) => ({
						...old,
						[card.id]: grade
					}));
					go((i) => i + 1);
				}
			}, card.id)] })
		})
	] });
}
function ReviewCard({ card, question, onRated, onSkip, guided }) {
	const { state, navigate, mutate, busy, userId, serverOffset } = useApp(), [hint, setHint] = import_react.useState(false), [draft, setDraft] = import_react.useState(""), [snapshot, setSnapshot] = import_react.useState(card), [revealed, setRevealed] = import_react.useState(false), [operation, setOperation] = import_react.useState(() => crypto.randomUUID()), [error, setError] = import_react.useState(""), stale = snapshot.revision !== card.revision;
	const stars = useFavorites("card");
	const marked = stars.ids.includes(card.id);
	const saving = import_react.useRef(false);
	async function rate(grade) {
		if (saving.current || busy || stale || !revealed) return;
		saving.current = true;
		try {
			const result = grade === "again" ? "forgot" : "remembered";
			setError("");
			if (await mutate({
				action: "reviewFlashcard",
				id: card.id,
				data: {
					revision: snapshot.revision,
					operation_id: operation,
					result,
					grade
				}
			}, "")) {
				recordRetention(userId, snapshot.last_reviewed_at, Date.now() + serverOffset, result, hint);
				onRated(grade);
			} else setError("Não foi possível salvar esta revisão. Tente novamente ou carregue a versão atual se o cartão mudou.");
		} catch {
			setError("Não foi possível confirmar a avaliação. Tente novamente.");
		} finally {
			saving.current = false;
		}
	}
	const surface = import_react.useRef(null);
	import_react.useEffect(() => {
		const element = surface.current;
		const dialog = element?.closest("dialog");
		if (dialog) dialog.scrollTop = 0;
		if (dialog?.open && !guided) element?.focus({ preventScroll: true });
	}, [guided]);
	const swipe = import_react.useRef(null);
	const category = state.subjects.find((s) => s.id === card.subject_id)?.name;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "flashcard-review",
		onKeyDown: (e) => {
			if (e.defaultPrevented || e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest("input,textarea,select,summary,a,button,[contenteditable]")) return;
			if (e.code !== "Space" && !(revealed && /^[1-4]$/.test(e.key))) return;
			e.preventDefault();
			if (e.repeat || busy || stale || saving.current || !window.getSelection()?.isCollapsed) return;
			if (e.code === "Space") setRevealed(!revealed);
			else rate(grades[Number(e.key) - 1].id);
		},
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "paper-question",
				ref: surface,
				tabIndex: -1,
				role: "group",
				"aria-labelledby": "review-prompt",
				onTouchStart: (e) => {
					const t = e.touches[0];
					swipe.current = e.touches.length === 1 && !e.target.closest("button,input,textarea,details") ? {
						x: t.clientX,
						y: t.clientY
					} : null;
				},
				onTouchCancel: () => {
					swipe.current = null;
				},
				onTouchEnd: (e) => {
					const origin = swipe.current;
					swipe.current = null;
					if (!origin || busy || stale || saving.current || e.touches.length || window.getSelection()?.isCollapsed === false) return;
					const t = e.changedTouches[0], dx = t.clientX - origin.x;
					if (Math.abs(dx) > 90 && Math.abs(t.clientY - origin.y) < 35) {
						if (!revealed) setRevealed(true);
						else if (dx < 0 && !guided) onSkip();
						else setRevealed(false);
					}
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						className: "paper-bookmark",
						"aria-label": "Favorito",
						"aria-pressed": marked,
						onClick: () => stars.set(card.id, !marked),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Bookmark, {
							size: 22,
							fill: marked ? "currentColor" : "none"
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "flashcard-side-label",
						children: category || card.source_title || "Flashcards"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
						id: "review-prompt",
						children: question.front
					}),
					stale && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "form-warning",
						role: "alert",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Este cartão mudou em outra aba. Confira a versão atual antes de responder." }), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "outline",
							onClick: () => {
								setSnapshot(card);
								setDraft("");
								setRevealed(false);
								setHint(false);
								setOperation(crypto.randomUUID());
								setError("");
							},
							children: "Carregar versão atual"
						})]
					}),
					guided && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "fc-written",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
							htmlFor: "fc-written-answer",
							children: "Sua resposta"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							id: "fc-written-answer",
							rows: 4,
							maxLength: 6e3,
							value: draft,
							readOnly: revealed,
							onChange: (e) => setDraft(e.target.value),
							placeholder: "Explique com suas palavras, sem consultar o material."
						})]
					}),
					revealed && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flashcard-revealed",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							"data-short": question.back.length < 65,
							children: question.back
						})
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("details", {
						className: "fc-origin",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: card.source_kind === "import" ? "Cartão importado" : "Fonte e trecho original" }),
							card.pdf_id && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								className: "text-action",
								onClick: () => navigate("pdf", {
									id: card.pdf_id,
									page: card.source_page,
									mark: card.annotation_id ?? void 0
								}),
								children: [
									"Ver no PDF · p. ",
									card.source_page,
									" ↗"
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx(Source, {
								card,
								hideReader: true
							})
						]
					})] })
				]
			}),
			revealed ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "flashcard-rating",
				role: "group",
				"aria-label": "Avaliar resposta",
				"aria-busy": busy,
				children: grades.map((g, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					"aria-keyshortcuts": String(i + 1),
					disabled: busy || stale,
					onClick: () => void rate(g.id),
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("kbd", {
						"aria-hidden": "true",
						children: i + 1
					}), g.label] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: preview(card.memory, g.id, card.retention, Date.now() + serverOffset) })]
				}, g.id))
			}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "form-note",
					children: ["Tente responder de memória antes de revelar.", !guided && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "fc-key-tip",
						children: " Espaço para revelar · 1 a 4 para avaliar."
					})]
				}),
				snapshot.source_kind !== "import" && (hint ? /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "form-note",
					children: [
						"Pista: ",
						snapshot.source_title,
						" · página ",
						snapshot.source_page
					]
				}) : /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					variant: "outline",
					disabled: busy || stale,
					onClick: () => setHint(true),
					children: "Ver pista de origem"
				})),
				/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					disabled: busy || stale,
					onClick: () => {
						setRevealed(true);
						surface.current?.focus({ preventScroll: true });
					},
					children: guided ? draft.trim() ? "Comparar respostas" : "Não sei — ver referência" : "Revelar resposta"
				})
			] }),
			error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				className: "text-action",
				onClick: onSkip,
				disabled: busy,
				children: ["Pular sem registrar", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 15 })]
			})
		]
	});
}
export { FlashcardEditor, Flashcards, ResumeRounds, ReviewFlashcards, MemoryInfo as a, Setup as c, useReviewTime as d, grades as f, removeRetention as i, duration as l, LibraryMenu as n, Reason as o, recordRetention as r, Report as s, selectFlashcards as t, usePracticeTime as u };
