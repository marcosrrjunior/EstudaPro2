import { B as FolderOpen, C as Brain, O as ChevronRight, Q as MessagesSquare, T as CheckCircle2, Wt as require_jsx_runtime, X as LoaderCircle, Xt as __toESM, Yt as require_react, f as useApp, tt as Moon, x as BookOpen } from "./index-B3mWQTZy.js";
import { i as levels, n as useTutorProfile } from "./tutor-profile-DDH03AVd.js";
import { t as usePdfReaderPreferences } from "./use-pdf-reader-preferences-C7H3kYDA.js";
import { t as defaults } from "./practice-ClUQ-2Q1.js";
// components/estudapro/nvidia-test.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var help = {
	quiet: "Somente quando solicitado.",
	subtle: "Sinal discreto para praticar.",
	active: "Convite após 30 segundos.",
	guided: "Prática guiada após 8 segundos."
};
function NvidiaTest() {
	const [checking, wait] = import_react.useState(false), [message, status] = import_react.useState(""), [ok, success] = import_react.useState(false);
	const request = import_react.useRef(null);
	import_react.useEffect(() => () => request.current?.abort(), []);
	async function test() {
		if (request.current) return;
		const ctl = new AbortController();
		request.current = ctl;
		wait(true);
		status("");
		success(false);
		try {
			const r = await fetch("/api/pdf-tutor", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal: ctl.signal,
				body: JSON.stringify({ mode: "probe" })
			});
			const d = await r.json();
			if (!ctl.signal.aborted) {
				success(!!d.ok && r.ok);
				status(d.ok && r.ok ? "A IA respondeu ao teste." : d.error || "Sem resposta. Tente novamente.");
			}
		} catch {
			if (!ctl.signal.aborted) status("Falha de conexão. Verifique a rede e tente novamente.");
		} finally {
			request.current = null;
			wait(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "tc-test",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
			disabled: checking,
			onClick: () => void test(),
			children: [checking ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {}) : ok ? /* @__PURE__ */ import_jsx_runtime.jsx(CheckCircle2, {}) : null, checking ? "Testando…" : "Testar conexão com a IA"]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("small", {
			role: "status",
			children: message || "Usa uma consulta curta, sem enviar o PDF."
		})]
	});
}
// components/estudapro/preferences.tsx
function Toggle({ label, value, set }) {
	return /* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: [label, /* @__PURE__ */ import_jsx_runtime.jsx("input", {
		type: "checkbox",
		role: "switch",
		checked: value,
		onChange: (e) => set(e.target.checked)
	})] });
}
function Preferences({ dark, reduce, change, manage }) {
	const { userId, state, busy, mutate } = useApp();
	const { preferences, updatePreferences, preferenceError } = usePdfReaderPreferences(userId);
	const tutor = useTutorProfile("", 0);
	const [error, fail] = import_react.useState(false);
	const opt = {
		...defaults,
		...state.learning?.options
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "ep-prefs",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "paper-heading",
				children: /* @__PURE__ */ import_jsx_runtime.jsx("h1", { children: "Configurações" })
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Moon, {}), "Aparência"] }),
				/* @__PURE__ */ import_jsx_runtime.jsx(Toggle, {
					label: "Modo escuro",
					value: dark,
					set: (v) => change("dark", v)
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Toggle, {
					label: "Reduzir transparências",
					value: reduce,
					set: (v) => change("reduce", v)
				})
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, {}), "Biblioteca e leitura"] }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: manage,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { size: 18 }),
						"Organizar disciplinas",
						/* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, { size: 18 })
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Toggle, {
					label: "Ocultar navegação após 2 segundos",
					value: preferences.controlsHidden,
					set: (controlsHidden) => updatePreferences({
						...preferences,
						controlsHidden
					})
				}),
				preferenceError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					role: "alert",
					children: preferenceError
				})
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Brain, {}), "Revisões"] }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Retenção de cartões e grifos", /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
					disabled: busy,
					value: opt.retention,
					onChange: (e) => void mutate({
						action: "learningOptions",
						data: {
							...opt,
							retention: Number(e.target.value)
						}
					}, "Meta de retenção salva."),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "85",
							children: "85% · Econômica"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "90",
							children: "90% · Equilibrada"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "95",
							children: "95% · Intensiva"
						})
					]
				})] }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Uma meta maior antecipa as revisões em todos os dispositivos da conta." })
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessagesSquare, {}), "Recursos experimentais"] }),
				/* @__PURE__ */ import_jsx_runtime.jsx(Toggle, {
					label: "Tutor experimental",
					value: tutor.enabled,
					set: (v) => fail(!tutor.enable(v))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Perguntas e pistas no leitor e nos Cadernos. Preferência desta conta neste navegador." }),
				tutor.enabled && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Intervenção", /* @__PURE__ */ import_jsx_runtime.jsx("select", {
						value: tutor.level,
						onChange: (e) => fail(!tutor.change(e.target.value)),
						children: Object.entries(levels).map(([id, label]) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: id,
							children: label
						}, id))
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: help[tutor.level] }),
					/* @__PURE__ */ import_jsx_runtime.jsx(NvidiaTest, {})
				] }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Quando ativado, o Tutor envia até 9.000 caracteres da página à IA após 6 segundos de leitura. No modo Silencioso, só ao abrir o Tutor." }),
				error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					role: "alert",
					children: "Não foi possível salvar neste navegador."
				})
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, {}), "Estudar offline"] }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Em um dispositivo pessoal, salve PDFs, grifos e cartões com uma senha local. Abra o modo offline para sincronizar ao reconectar." }),
				/* @__PURE__ */ import_jsx_runtime.jsx("a", {
					className: "text-action",
					href: "/offline.html",
					children: "Preparar ou abrir cópia offline →"
				})
			] }),
			/* @__PURE__ */ import_jsx_runtime.jsx(LegacyCleanup, { user: userId }, userId)
		]
	});
}
function LegacyCleanup({ user }) {
	const [message, msg] = import_react.useState(""), [busy, setBusy] = import_react.useState(false), [backup, setBackup] = import_react.useState(""), [verified, verify] = import_react.useState(false);
	async function run(apply = false) {
		setBusy(true);
		verify(false);
		msg("");
		try {
			const res = await fetch("/api/actions", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(apply ? {
					action: "retireLegacy",
					data: {
						confirmation: "LIMPAR",
						snapshot: JSON.parse(backup)
					}
				} : { action: "previewLegacy" })
			});
			const result = await res.json();
			if (!res.ok) {
				msg(result.error);
				return;
			}
			if (apply) {
				try {
					for (const row of JSON.parse(backup).records.study_sessions) localStorage.removeItem("estudapro:focus-duration:" + encodeURIComponent(user) + ":" + encodeURIComponent(row.id));
					localStorage.removeItem("estudapro:focus:" + encodeURIComponent(user));
				} catch {}
				setBackup("");
				msg(result.count + " registros antigos removidos.");
				return;
			}
			setBackup("");
			if (!result.count) {
				msg("Não há registros antigos para limpar.");
				return;
			}
			const text = JSON.stringify(result.snapshot), a = document.createElement("a");
			a.download = "EstudaPro-planejamento-antigo.json";
			a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
			a.click();
			setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
			setBackup(text);
			msg(result.count + " registros encontrados. Confirme a cópia selecionando o arquivo baixado.");
		} catch {
			msg("Não foi possível confirmar o resultado. Consulte os registros novamente.");
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx("section", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [
		/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Planejamento antigo" }),
		/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "Remova editais, vínculos com disciplinas, planos, metas e sessões pausadas do antigo cronômetro. As disciplinas e os materiais permanecem. A exclusão é permanente." }),
		/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			disabled: busy,
			onClick: () => run(),
			children: "Consultar e baixar cópia"
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx("p", {
			role: "status",
			children: message
		}),
		backup && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", { children: ["Verificar cópia JSON", /* @__PURE__ */ import_jsx_runtime.jsx("input", {
			disabled: busy,
			type: "file",
			accept: ".json",
			onChange: async (e) => {
				verify(false);
				const file = e.target.files?.[0];
				const ok = file && file.size < 15e4 && await file.text().catch(() => "") === backup;
				verify(!!ok);
				msg(ok ? "Cópia verificada." : "Selecione a cópia correspondente.");
			}
		}, backup.length)] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
			disabled: busy || !verified,
			onClick: () => run(true),
			children: "Excluir registros antigos"
		})] })
	] }) });
}
export { Preferences as default };
