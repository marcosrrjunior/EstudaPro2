const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/pdf-document-reader-MfDMW6mB.js","assets/index-B3mWQTZy.js","assets/index-DX4NQOUu.css","assets/pdf-annotations-2VarKZUE.js","assets/practice-ClUQ-2Q1.js","assets/notebook-review-CXYjj8We.js","assets/flashcards-Dg8pBmH6.js","assets/flashcards-Cp7x94HU.css","assets/tutor-profile-DDH03AVd.js","assets/notebook-review-CU4txVwr.css","assets/use-pdf-reader-preferences-C7H3kYDA.js","assets/pdf-document-reader-BnNyifQF.css","assets/samsung-notes-Yt-aQjiy.js"])))=>i.map(i=>d[i]);
import { At as Upload, B as FolderOpen, Ct as Star, I as FileText, K as LayoutGrid, L as Files, Tt as Trash2, Ut as useFavorites, V as FolderPlus, Wt as require_jsx_runtime, X as LoaderCircle, Xt as __toESM, Y as List, Yt as require_react, _t as Search, a as Field, bt as SlidersHorizontal, c as Modal, d as Button, dt as Plus, f as useApp, i as Empty, j as Download, jt as X, l as Panel, lt as Pencil, m as AlertCircle, n as indexLibrary, o as FilePicker, r as matchesDocument, s as Loading, t as __vitePreload, v as ArrowRight, yt as ShieldCheck, z as FolderInput } from "./index-B3mWQTZy.js";
import { d as prioritize } from "./practice-ClUQ-2Q1.js";
import { ResumeRounds, ReviewFlashcards, d as useReviewTime, n as LibraryMenu, t as selectFlashcards } from "./flashcards-Dg8pBmH6.js";
// lib/library-colors.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function folderTone(id) {
	let hash = 0;
	for (const character of id) hash = hash * 31 + character.charCodeAt(0) >>> 0;
	return [
		"blue",
		"violet",
		"teal",
		"amber",
		"rose",
		"indigo"
	][hash % 6];
}
// components/estudapro/paper-cover.tsx
var import_jsx_runtime = require_jsx_runtime();
var queue = Promise.resolve();
var cache = /* @__PURE__ */ new Map();
function PaperCover({ pdf, user }) {
	const ref = import_react.useRef(null), [image, setImage] = import_react.useState("");
	import_react.useEffect(() => {
		const node = ref.current;
		if (!node) return;
		const key = user + ":" + pdf.id + ":" + pdf.created_at;
		let canvas;
		let live = true, task;
		const observer = new IntersectionObserver((entries) => {
			if (!entries.some((e) => e.isIntersecting)) return;
			observer.disconnect();
			queue = queue.then(async () => {
				if (!live) return;
				const hit = cache.get(key);
				if (hit) {
					setImage(hit);
					return;
				}
				try {
					const lib = await __vitePreload(() => import("./pdf-DUSP6y3l.js"), []);
					if (!live) return;
					lib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs?compat=1&v=" + lib.version;
					task = lib.getDocument({
						url: "/api/pdfs/" + pdf.id + "/content",
						withCredentials: true,
						disableAutoFetch: true,
						disableStream: true,
						enableXfa: false,
						cMapUrl: "/pdfjs/cmaps/",
						cMapPacked: true,
						standardFontDataUrl: "/pdfjs/standard_fonts/",
						canvasMaxAreaInBytes: 4194304
					});
					const page = await (await task.promise).getPage(1);
					if (!live) return;
					const size = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: Math.min(360 / size.width, 520 / size.height) });
					canvas = document.createElement("canvas");
					canvas.width = viewport.width;
					canvas.height = viewport.height;
					await page.render({
						canvas,
						viewport
					}).promise;
					if (!live) return;
					const url = canvas.toDataURL("image/webp", .84);
					if (cache.size >= 32) cache.delete(cache.keys().next().value);
					cache.set(key, url);
					setImage(url);
				} catch {} finally {
					if (canvas) {
						canvas.width = canvas.height = 0;
						canvas = void 0;
					}
					await task?.destroy().catch(() => {});
					task = void 0;
				}
			});
		}, { rootMargin: "80px" });
		observer.observe(node);
		return () => {
			live = false;
			observer.disconnect();
			task?.destroy().catch(() => {});
			task = void 0;
		};
	}, [
		pdf.id,
		pdf.created_at,
		user
	]);
	return /* @__PURE__ */ import_jsx_runtime.jsx("span", {
		className: "paper-cover",
		"aria-hidden": "true",
		"data-folder-tone": folderTone(pdf.id),
		ref,
		children: image ? /* @__PURE__ */ import_jsx_runtime.jsx("img", {
			alt: "",
			loading: "lazy",
			decoding: "async",
			src: image
		}) : /* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: pdf.title })
	});
}
function ReadingProgress({ pdf }) {
	const value = pdf.total_pages ? Math.min(100, Math.round(100 * pdf.current_page / pdf.total_pages)) : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
		className: "paper-progress",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("progress", {
				"aria-label": "Progresso de leitura",
				value,
				max: 100
			}),
			value,
			"%"
		]
	});
}
// components/estudapro/pdf-folders.tsx
async function saveFolder(command) {
	const response = await fetch("/api/pdf-folders", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(command)
	});
	const data = await response.json();
	if (!response.ok) throw new Error(data.error ?? "Não foi possível salvar a organização.");
}
function PdfFolderBrowser({ index, data, scope, onScope, documents, onSaved, moving, onMoveClose }) {
	const [editor, setEditor] = import_react.useState(null), [name, setName] = import_react.useState(""), [error, setError] = import_react.useState(""), [busy, setBusy] = import_react.useState(false), [target, setTarget] = import_react.useState("");
	const { userId } = useApp();
	const key = "paper:folders:" + userId;
	const [tones, paint] = import_react.useState({});
	import_react.useEffect(() => {
		try {
			paint(JSON.parse(localStorage.getItem(key) || "{}") || {});
		} catch {}
	}, [key]);
	const lock = import_react.useRef(false);
	const { placement, counts, unfiled } = index;
	import_react.useEffect(() => {
		setError("");
		setTarget(moving ? placement.get(moving.id) ?? "" : "");
	}, [moving, placement]);
	const count = (id) => counts.get(id) ?? 0;
	const countLabel = (id) => {
		const n = count(id);
		return n === 0 ? "Pasta vazia" : n === 1 ? "1 documento" : n + " documentos";
	};
	const active = moving ? {
		op: "move",
		document: moving
	} : editor;
	function close() {
		if (lock.current) return;
		setEditor(null);
		onMoveClose();
		setError("");
		setTarget("");
	}
	function edit(value) {
		setError("");
		setName(value.op === "rename" ? value.folder.name : "");
		setEditor(value);
	}
	async function save() {
		if (!active || lock.current) return;
		lock.current = true;
		setBusy(true);
		setError("");
		try {
			if (active.op === "create") await saveFolder({
				op: "create",
				id: active.id,
				name
			});
			else if (active.op === "move") await saveFolder({
				op: "move",
				pdf_id: active.document.id,
				folder_id: target || null
			});
			else await saveFolder({
				op: active.op,
				id: active.folder.id,
				revision: active.folder.revision,
				...active.op === "rename" ? { name } : {}
			});
			await onSaved();
			if (active.op === "create") onScope(active.id);
			if (active.op === "delete" && scope === active.folder.id) onScope("home");
			setEditor(null);
			onMoveClose();
			setTarget("");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Não foi possível salvar.");
		} finally {
			lock.current = false;
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "pdf-folders",
		"aria-label": "Organização dos documentos",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "pdf-folder-navigation",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Pastas" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("nav", {
						"aria-label": "Localização na biblioteca",
						children: [
							{
								id: "home",
								label: "Recentes",
								icon: FolderOpen
							},
							{
								id: "all",
								label: "Todos os documentos",
								icon: Files
							},
							{
								id: "none",
								label: `Sem pasta (${unfiled})`,
								icon: FolderInput
							}
						].map((item) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							"aria-current": scope === item.id ? "page" : void 0,
							onClick: () => onScope(item.id),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(item.icon, { size: 17 }), item.label]
						}, item.id))
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
						variant: "outline",
						onClick: () => edit({
							op: "create",
							id: crypto.randomUUID()
						}),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderPlus, { size: 17 }), "Nova pasta"]
					})
				]
			}),
			data.folders.length ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "pdf-folder-grid",
				children: [...data.folders].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true })).map((folder) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
					className: "pdf-folder-card",
					"data-empty": count(folder.id) === 0,
					"data-folder-tone": tones[folder.id] || folderTone(folder.id),
					onDragOver: (e) => {
						if (e.dataTransfer.types.includes("application/x-estudapro")) e.preventDefault();
					},
					onDrop: (e) => {
						e.preventDefault();
						const id = e.dataTransfer.getData("application/x-estudapro");
						const document = documents.find((d) => d.id === id);
						if (document && !lock.current) {
							setTarget(folder.id);
							edit({
								op: "move",
								document
							});
						}
					},
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						className: "pdf-folder-open",
						"aria-current": scope === folder.id ? "page" : void 0,
						onClick: () => onScope(folder.id),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { size: 18 }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: folder.name }), /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: countLabel(folder.id) })] })]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs(LibraryMenu, {
						label: "Opções da pasta " + folder.name,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "paper-tones",
								children: [
									"blue",
									"violet",
									"teal",
									"amber",
									"rose"
								].map((tone, i) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									"data-folder-tone": tone,
									"aria-pressed": (tones[folder.id] || folderTone(folder.id)) === tone,
									"aria-label": [
										"Azul",
										"Roxo",
										"Verde",
										"Laranja",
										"Rosa"
									][i],
									onClick: () => {
										const next = {
											...tones,
											[folder.id]: tone
										};
										paint(next);
										try {
											localStorage.setItem(key, JSON.stringify(next));
										} catch {}
									}
								}, tone))
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								"aria-label": "Renomear pasta " + folder.name,
								onClick: () => edit({
									op: "rename",
									folder
								}),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { size: 16 }), "Renomear"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								className: "danger",
								"aria-label": "Excluir pasta " + folder.name,
								onClick: () => edit({
									op: "delete",
									folder
								}),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 16 }), "Excluir pasta"]
							})
						]
					})]
				}, folder.id))
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-note",
				children: "Crie uma pasta para reunir suas apostilas por assunto, curso ou disciplina."
			}),
			active && /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
				title: active.op === "create" ? "Nova pasta" : active.op === "rename" ? "Renomear pasta" : active.op === "delete" ? "Excluir pasta" : "Mover documento",
				onClose: close,
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: (event) => {
						event.preventDefault();
						save();
					},
					children: [
						(active.op === "create" || active.op === "rename") && /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
							label: "Nome da pasta",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								"data-dialog-focus": true,
								required: true,
								maxLength: 100,
								value: name,
								onChange: (event) => setName(event.target.value),
								disabled: busy,
								placeholder: "Ex.: Direito Constitucional"
							})
						}),
						active.op === "delete" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
							"Excluir a pasta ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: active.folder.name }),
							"? Os PDFs voltarão para ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "Sem pasta" }),
							". Os arquivos, marcações, flashcards e cadernos serão preservados."
						] }),
						active.op === "move" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: active.document.title }), /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
							label: "Pasta de destino",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
								value: target,
								onChange: (event) => setTarget(event.target.value),
								disabled: busy,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: "",
									children: "Sem pasta"
								}), data.folders.map((folder) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: folder.id,
									children: folder.name
								}, folder.id))]
							})
						})] }),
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
								onClick: close,
								children: "Cancelar"
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								type: "submit",
								variant: active.op === "delete" ? "destructive" : "default",
								disabled: busy || (active.op === "create" || active.op === "rename") && !name.trim(),
								children: busy ? "Salvando…" : active.op === "delete" ? "Excluir somente a pasta" : active.op === "move" ? "Mover documento" : "Salvar pasta"
							})]
						})
					]
				})
			})
		]
	});
}
// lib/today-study.ts
function resumablePdf(documents, state, filter) {
	return documents.filter((doc) => doc.total_pages > 0 && (!filter.subjectId || doc.subject_id === filter.subjectId) && (!filter.examId || state.examSubjects.some((link) => link.exam_id === filter.examId && link.subject_id === doc.subject_id))).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
}
// components/estudapro/case-practice.tsx
var law = "https://www.planalto.gov.br/ccivil_03/leis/l9784.htm";
var examples = [{
	id: "a",
	prompt: "Um órgão federal autorizou, há duas semanas, o uso temporário de uma sala. Ao rever o processo, constatou que a autorização violava uma proibição legal. Considere o vício insanável. Qual medida cabe? Qual fato decide o caso e por que a medida alternativa não se aplica?",
	source: law,
	reference: "Lei nº 9.784/1999, art. 53. Cabe anulação: o fato decisivo é a ilegalidade insanável do ato. Revogação pressupõe um ato válido que deixou de ser conveniente ou oportuno."
}, {
	id: "b",
	prompt: "Um órgão federal autorizou validamente o uso temporário de uma sala. Antes do início do uso, surgiu uma necessidade de serviço incompatível com a autorização. Admita que ela é revogável e que não há direito adquirido afetado. Qual medida cabe? Qual fato decide o caso e por que a medida alternativa não se aplica?",
	source: law,
	reference: "Lei nº 9.784/1999, art. 53. Cabe revogação por conveniência ou oportunidade, respeitados os direitos adquiridos. O ato era válido; o que mudou foi a necessidade administrativa. Sem vício de legalidade, não cabe anulação pelo motivo descrito."
}];
var fields = [
	["rule", "Identifiquei a medida adequada"],
	["basis", "Justifiquei a regra aplicável"],
	["facts", "Apliquei a regra ao fato decisivo"]
];
function CasePractice({ userId, onClose }) {
	const key = "estudapro:cases:" + encodeURIComponent(userId);
	const [history, setHistory] = import_react.useState([]), [exercise, setExercise] = import_react.useState(null), [custom, setCustom] = import_react.useState(false), [answer, setAnswer] = import_react.useState(""), [revealed, setRevealed] = import_react.useState(false), [saved, setSaved] = import_react.useState(false), [error, setError] = import_react.useState(""), [score, setScore] = import_react.useState({
		rule: false,
		basis: false,
		facts: false
	});
	import_react.useEffect(() => {
		try {
			const rows = JSON.parse(localStorage.getItem(key) ?? "[]");
			if (Array.isArray(rows)) setHistory(rows.filter((r) => r && typeof r.id === "string" && typeof r.date === "string" && fields.every(([f]) => typeof r[f] === "boolean")));
		} catch {}
	}, [key]);
	function start(next) {
		setExercise(next);
		setAnswer("");
		setRevealed(false);
		setSaved(false);
		setError("");
		setScore({
			rule: false,
			basis: false,
			facts: false
		});
	}
	function save() {
		if (!exercise || saved) return;
		const next = [...history, {
			id: exercise.id,
			date: (/* @__PURE__ */ new Date()).toISOString(),
			...score
		}].slice(-100);
		try {
			localStorage.setItem(key, JSON.stringify(next));
			setHistory(next);
			setSaved(true);
		} catch {
			setError("Não foi possível gravar o resultado neste navegador.");
		}
	}
	const next = examples.find((item) => !history.some((row) => row.id === item.id));
	return /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
		wide: true,
		title: "Treinar um caso",
		onClose,
		children: [
			!exercise && !custom && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-note",
					children: "Direito Administrativo · casos simulados. Registros neste navegador, separados dos flashcards."
				}),
				history.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
					"Nas últimas ",
					history.length,
					" tentativas: medida ",
					history.filter((r) => r.rule).length,
					"/",
					history.length,
					", fundamento ",
					history.filter((r) => r.basis).length,
					"/",
					history.length,
					", aplicação aos fatos ",
					history.filter((r) => r.facts).length,
					"/",
					history.length,
					"."
				] }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						onClick: () => setCustom(true),
						children: "Usar caso próprio"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						onClick: () => start(next ?? examples[0]),
						children: next ? "Iniciar caso" : "Repraticar caso"
					})]
				})
			] }),
			!exercise && custom && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: (event) => {
					event.preventDefault();
					const data = new FormData(event.currentTarget);
					const prompt = String(data.get("prompt")).trim(), reference = String(data.get("reference")).trim(), source = String(data.get("source")).trim();
					if (prompt && reference && source) start({
						id: crypto.randomUUID(),
						prompt,
						reference,
						source
					});
				},
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: "Enunciado",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							name: "prompt",
							required: true,
							maxLength: 5e3,
							rows: 4
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: "Espelho de correção",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							name: "reference",
							required: true,
							maxLength: 5e3,
							rows: 4
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: "Fonte (link ou referência)",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							name: "source",
							required: true,
							maxLength: 300
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "submit",
						children: "Iniciar prática"
					})
				]
			}),
			exercise && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: "Enunciado" }),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					style: {
						whiteSpace: "pre-wrap",
						overflowWrap: "anywhere"
					},
					children: exercise.prompt
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Sua resposta",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
						rows: 5,
						value: answer,
						maxLength: 6e3,
						readOnly: revealed,
						onChange: (e) => setAnswer(e.target.value)
					})
				}),
				!revealed ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "form-footer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						onClick: () => setRevealed(true),
						children: answer.trim() ? "Conferir espelho" : "Não consegui — conferir espelho"
					})
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h3", { children: "Espelho de correção" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						style: {
							whiteSpace: "pre-wrap",
							overflowWrap: "anywhere"
						},
						children: exercise.reference
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: exercise.source === law ? /* @__PURE__ */ import_jsx_runtime.jsx("a", {
						href: law,
						target: "_blank",
						rel: "noreferrer",
						children: "Fonte oficial: Lei nº 9.784/1999, art. 53"
					}) : "Fonte: " + exercise.source }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("fieldset", {
						disabled: saved,
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("legend", { children: "Marque o que você demonstrou na resposta" }), fields.map(([id, label]) => /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							style: {
								display: "block",
								paddingBlock: 6
							},
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "checkbox",
									checked: score[id],
									onChange: (e) => setScore({
										...score,
										[id]: e.target.checked
									})
								}),
								" ",
								label
							]
						}, id))]
					}),
					error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						role: "alert",
						children: error
					}),
					saved && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						role: "status",
						children: ["Autoavaliação registrada. ", exercise.id === "a" ? "Compare com um caso que muda o fato decisivo." : ""]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "form-footer",
						children: !saved ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							onClick: save,
							children: "Registrar autoavaliação"
						}) : exercise.id === "a" ? /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							onClick: () => start(examples[1]),
							children: "Treinar caso de contraste"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							onClick: () => {
								setExercise(null);
								setCustom(false);
							},
							children: "Voltar aos casos"
						})
					})
				] })
			] })
		]
	});
}
// lib/pdf-types.ts
var MAX_PDF_BYTES = 20971520;
// components/estudapro/pdf-reader.tsx
var DocumentReader = import_react.lazy(() => __vitePreload(() => import("./pdf-document-reader-MfDMW6mB.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11])));
var sizeLabel = (bytes) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(bytes / 1024 / 1024) + " MB";
function PdfReader({ request }) {
	const { state, filter, setFilter, refresh, navigate, userId } = useApp();
	const [documents, setDocuments] = import_react.useState([]), [selected, setSelected] = import_react.useState(request?.id ?? null), [sourcePage, setSourcePage] = import_react.useState(request?.page);
	const [loading, setLoading] = import_react.useState(true), [error, setError] = import_react.useState(""), [query, setQuery] = import_react.useState("");
	const [filtersOpen, toggleFilters] = import_react.useState(false);
	const [sort, setSort] = import_react.useState("recent"), searchRef = import_react.useRef(null);
	const [editingDocument, setEditingDocument] = import_react.useState(null), [libraryNotice, setLibraryNotice] = import_react.useState("");
	const [uploadOpen, setUploadOpen] = import_react.useState(false), [deleting, setDeleting] = import_react.useState(null), [busy, setBusy] = import_react.useState(false);
	const [folders, setFolders] = import_react.useState({
		folders: [],
		placements: []
	}), [scope, setScope] = import_react.useState("home"), [moving, setMoving] = import_react.useState(null);
	const [caseOpen, setCaseOpen] = import_react.useState(false);
	const [quickReview, setQuickReview] = import_react.useState(null);
	const storage = "paper:pdfs:" + userId;
	const [grid, gridSet] = import_react.useState(true), [onlyFav, filterFav] = import_react.useState(false);
	import_react.useEffect(() => {
		try {
			gridSet(localStorage.getItem(storage + "view") !== "list");
		} catch {}
	}, [storage]);
	function persist(key, value) {
		try {
			localStorage.setItem(key, value);
		} catch {
			setLibraryNotice("Preferência aplicada nesta sessão.");
		}
	}
	const mounted = import_react.useRef(true);
	const load = import_react.useCallback(async (strict = false) => {
		try {
			const [response, folderResponse] = await Promise.all([fetch("/api/pdfs", { cache: "no-store" }), fetch("/api/pdf-folders", { cache: "no-store" })]);
			const folderData = await folderResponse.json();
			if (!folderResponse.ok) throw new Error(folderData.error ?? "Não foi possível carregar as pastas.");
			const data = await response.json();
			if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar seus PDFs.");
			if (mounted.current) {
				setDocuments(data.documents);
				setFolders(folderData);
				setError("");
			}
		} catch (error) {
			if (mounted.current) setError(error instanceof Error ? error.message : "Não foi possível carregar seus PDFs.");
			if (strict) throw error;
		} finally {
			if (mounted.current) setLoading(false);
		}
	}, []);
	import_react.useEffect(() => {
		mounted.current = true;
		load();
		return () => {
			mounted.current = false;
		};
	}, [load]);
	import_react.useEffect(() => {
		if (selected) window.scrollTo({
			top: 0,
			left: 0
		});
	}, [selected]);
	const update = import_react.useCallback((document) => setDocuments((rows) => rows.map((row) => row.id === document.id ? document : row)), []);
	import_react.useEffect(() => {
		const synced = (event) => {
			const { owner, doc } = event.detail;
			if (owner === userId) setDocuments((rows) => rows.map((r) => r.id === doc.id && r.revision < doc.revision ? doc : r));
		};
		window.addEventListener("ep:position", synced);
		return () => window.removeEventListener("ep:position", synced);
	}, [userId]);
	const [mark, setMark] = import_react.useState(request?.mark);
	import_react.useEffect(() => {
		setMark(request?.mark);
		setConsult(void 0);
		setSelected(request?.id ?? null);
		setSourcePage(request?.page);
	}, [request]);
	const [consult, setConsult] = import_react.useState();
	const [initialY, setInitialY] = import_react.useState();
	function openDocument(id, page, y) {
		setConsult(void 0);
		const open = () => {
			libraryY.current = window.scrollY;
			setMark(void 0);
			setSourcePage(page);
			setInitialY(y);
			setSelected(id);
		};
		if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(open);
		else open();
	}
	const libraryY = import_react.useRef(null);
	import_react.useEffect(() => {
		if (selected || loading || libraryY.current === null) return;
		const frame = requestAnimationFrame(() => {
			if (libraryY.current !== null) window.scrollTo({
				top: libraryY.current,
				behavior: "instant"
			});
			libraryY.current = null;
		});
		return () => cancelAnimationFrame(frame);
	}, [selected, loading]);
	const active = documents.find((document) => document.id === selected);
	import_react.useEffect(() => {
		if (selected) return;
		const search = (event) => {
			const target = event.target;
			if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || target instanceof Element && target.closest("input,textarea,select,[contenteditable=\"true\"]")) return;
			event.preventDefault();
			searchRef.current?.focus();
		};
		window.addEventListener("keydown", search);
		return () => window.removeEventListener("keydown", search);
	}, [selected]);
	import_react.useEffect(() => {
		if (!loading && ![
			"home",
			"all",
			"none"
		].includes(scope) && !folders.folders.some((folder) => folder.id === scope)) setScope("home");
	}, [
		loading,
		scope,
		folders.folders
	]);
	const index = import_react.useMemo(() => indexLibrary(documents, folders.placements), [documents, folders.placements]);
	const { placement } = index;
	const { ids: favorites, set: syncFavorite } = useFavorites("pdf");
	const favoriteSet = import_react.useMemo(() => new Set(favorites), [favorites]);
	const term = query.trim().toLocaleLowerCase("pt-BR");
	const filterCount = Number(onlyFav) + Number(!!filter.subjectId) + Number(!!filter.examId);
	const filtered = !!term || filterCount > 0;
	function clearLibraryFilters() {
		setQuery("");
		filterFav(false);
		setFilter({});
		searchRef.current?.focus({ preventScroll: true });
	}
	const rows = import_react.useMemo(() => documents.filter((doc) => matchesDocument(doc, scope, placement, favoriteSet, onlyFav, filter.subjectId, term) && (!filter.examId || !!doc.subject_id && state.examSubjects.some((link) => link.exam_id === filter.examId && link.subject_id === doc.subject_id))).sort((a, b) => sort === "name" ? a.title.localeCompare(b.title, "pt-BR", { numeric: true }) : b.updated_at.localeCompare(a.updated_at)), [
		documents,
		scope,
		placement,
		favoriteSet,
		onlyFav,
		filter.subjectId,
		filter.examId,
		term,
		state.examSubjects,
		sort
	]);
	const resume = resumablePdf(rows, state, filter);
	const reviewTime = useReviewTime();
	const visibleIds = new Set(rows.map((row) => row.id));
	const candidates = active ? [] : selectFlashcards(state, filter).filter((card) => (scope === "home" || scope === "all") && !term && !onlyFav || !!card.pdf_id && visibleIds.has(card.pdf_id));
	const quickCards = prioritize(candidates, (c) => c.memory, state.learning?.retention ?? 90, reviewTime).slice(0, 5);
	if (loading && selected && !active && !error) return /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { area: "page" });
	if (active) return /* @__PURE__ */ import_jsx_runtime.jsx(import_react.Suspense, {
		fallback: /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { area: "page" }),
		children: /* @__PURE__ */ import_jsx_runtime.jsx(DocumentReader, {
			document: active,
			documents,
			consult,
			mark,
			switchDocument: (id, book, reverse, target) => {
				const next = documents.find((d) => d.id === id);
				if (!next) return;
				const origin = consult?.origin ?? active.id;
				if (id === origin) setConsult(void 0);
				else setConsult({
					origin,
					book: next.subject_id === active.subject_id ? book : "",
					reverse
				});
				setMark(target?.id);
				setSourcePage(target?.page);
				setInitialY(void 0);
				setSelected(id);
			},
			initialPage: sourcePage,
			initialY,
			onUpdate: update,
			onClose: () => {
				setConsult(void 0);
				setSelected(null);
				setSourcePage(void 0);
				setInitialY(void 0);
				load();
			}
		}, active.id)
	});
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "pdf-library-layout library-explorer",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "paper-heading",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", { children: "Meus PDFs" }), /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
					onClick: () => setUploadOpen(true),
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 18 }), "Adicionar PDF"]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "library-toolbar",
				role: "search",
				"aria-label": "Pesquisar e organizar PDFs",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "library-query",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
							size: 18,
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "search",
							ref: searchRef,
							"aria-keyshortcuts": "/",
							title: "Atalho: / para buscar",
							"aria-label": "Buscar PDFs pelo título nesta localização",
							placeholder: "Buscar PDFs",
							value: query,
							onChange: (event) => setQuery(event.target.value)
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						className: "paper-toggle library-filter-toggle",
						"aria-expanded": filtersOpen,
						"aria-controls": "pdf-library-filters",
						onClick: () => toggleFilters(!filtersOpen),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(SlidersHorizontal, { size: 18 }),
							"Filtros",
							filterCount > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: filterCount })
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						id: "pdf-library-filters",
						"data-open": filtersOpen,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
								"aria-label": "Filtrar por disciplina",
								value: filter.subjectId ?? "",
								onChange: (event) => setFilter({
									...filter,
									subjectId: event.target.value || void 0
								}),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: "",
									children: "Todas as disciplinas"
								}), state.subjects.map((subject) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: subject.id,
									children: subject.name
								}, subject.id))]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								className: "paper-toggle",
								"aria-pressed": onlyFav,
								onClick: () => filterFav(!onlyFav),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Star, {
									size: 16,
									fill: onlyFav ? "currentColor" : "none"
								}), "Favoritos"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
								className: "library-sort",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Ordenar por" }), /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
									"aria-label": "Ordenar documentos",
									value: sort,
									onChange: (event) => setSort(event.target.value),
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: "recent",
										children: "Mais recentes"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: "name",
										children: "Nome (A–Z)"
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "paper-switch",
						role: "group",
						"aria-label": "Exibição dos documentos",
						children: [true, false].map((mode) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							"aria-label": mode ? "Grade" : "Lista",
							"aria-pressed": mode === grid,
							onClick: () => {
								gridSet(mode);
								persist(storage + "view", mode ? "grid" : "list");
							},
							children: mode ? /* @__PURE__ */ import_jsx_runtime.jsx(LayoutGrid, { size: 19 }) : /* @__PURE__ */ import_jsx_runtime.jsx(List, { size: 19 })
						}, String(mode)))
					})
				]
			}),
			filtered && rows.length > 0 && !loading && !error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "library-results",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
					role: "status",
					"aria-atomic": "true",
					children: [
						rows.length === 1 ? "1 documento" : rows.length + " documentos",
						filter.subjectId ? " · " + (state.subjects.find((s) => s.id === filter.subjectId)?.name ?? "Disciplina indisponível") : "",
						onlyFav ? " · Favoritos" : ""
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					className: "text-action",
					onClick: clearLibraryFilters,
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(X, { size: 15 }), "Limpar filtros"]
				})]
			}),
			scope === "home" && !term && !onlyFav && resume && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				className: "paper-resume",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", { children: "Continuar lendo" }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					onClick: () => openDocument(resume.id),
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(PaperCover, {
							pdf: resume,
							user: userId
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							resume.subject_id && /* @__PURE__ */ import_jsx_runtime.jsx("small", {
								className: "resume-subject",
								children: state.subjects.find((s) => s.id === resume.subject_id)?.name
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: resume.title }),
							/* @__PURE__ */ import_jsx_runtime.jsx("small", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "resume-page",
								children: [
									"Página ",
									resume.current_page,
									" de ",
									resume.total_pages
								]
							}) }),
							/* @__PURE__ */ import_jsx_runtime.jsx(ReadingProgress, { pdf: resume })
						] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("b", { children: ["Continuar ", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { size: 17 })] })
					]
				})]
			}),
			caseOpen && /* @__PURE__ */ import_jsx_runtime.jsx(CasePractice, {
				userId,
				onClose: () => setCaseOpen(false)
			}),
			quickReview && /* @__PURE__ */ import_jsx_runtime.jsx(ReviewFlashcards, {
				quick: true,
				ids: quickReview,
				onClose: () => setQuickReview(null)
			}),
			!loading && selected && !active && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "form-warning",
				role: "status",
				children: "Este PDF não está disponível na sua biblioteca."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "library-workspace",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("aside", {
					className: "library-folder-sidebar",
					children: !loading && /* @__PURE__ */ import_jsx_runtime.jsx(PdfFolderBrowser, {
						index,
						data: folders,
						scope,
						onScope: (value) => {
							setScope(value);
							setQuery("");
						},
						documents,
						moving,
						onMoveClose: () => setMoving(null),
						onSaved: () => load(true)
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "library-documents-main",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("nav", {
							className: "library-breadcrumb",
							"aria-label": "Caminho da biblioteca",
							children: scope === "home" ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								"aria-current": "location",
								children: "Meus PDFs"
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									className: "text-action",
									onClick: () => {
										setScope("home");
										setQuery("");
									},
									children: "Meus PDFs"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									"aria-hidden": "true",
									children: "/"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									"aria-current": "location",
									children: scope === "all" ? "Todos os documentos" : scope === "none" ? "Sem pasta" : folders.folders.find((folder) => folder.id === scope)?.name ?? "Pasta"
								})
							] })
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "library-list-heading",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("h2", { children: [
								onlyFav ? "Favoritos" : scope === "home" ? "Documentos" : scope === "none" ? "Documentos sem pasta" : folders.folders.find((folder) => folder.id === scope)?.name ?? "Documentos",
								" ",
								!filtered && /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: rows.length })
							] })
						}),
						libraryNotice && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "status",
							className: "form-note",
							children: libraryNotice
						}),
						error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "sync-warning",
							role: "alert",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(AlertCircle, { size: 18 }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: error }),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => void load(),
									children: "Tentar novamente"
								})
							]
						}),
						loading ? /* @__PURE__ */ import_jsx_runtime.jsx(Loading, { area: "pdf" }) : rows.length ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "library-document-list",
							"data-grid": grid,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "library-column-labels",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Nome" }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Tamanho" }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Leitura" }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Ações" })
								]
							}), rows.map((document) => {
								const subject = state.subjects.find((subject) => subject.id === document.subject_id);
								const folderName = folders.folders.find((folder) => folder.id === placement.get(document.id))?.name;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
									className: "library-document-row",
									draggable: true,
									onDragStart: (e) => {
										e.dataTransfer.setData("application/x-estudapro", document.id);
										e.dataTransfer.effectAllowed = "move";
									},
									children: [
										grid && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											className: "paper-book",
											"aria-label": "Abrir " + document.title,
											onClick: () => openDocument(document.id),
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(PaperCover, {
												pdf: document,
												user: userId
											}), /* @__PURE__ */ import_jsx_runtime.jsx(ReadingProgress, { pdf: document })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "library-file-symbol",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileText, { size: 24 }), /* @__PURE__ */ import_jsx_runtime.jsx("small", { children: "PDF" })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "library-document-info",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													className: "library-document-title",
													onClick: () => openDocument(document.id),
													title: document.title,
													children: [favoriteSet.has(document.id) && /* @__PURE__ */ import_jsx_runtime.jsx(Star, {
														className: "saved-star",
														size: 15,
														fill: "currentColor",
														"aria-label": "Favorito"
													}), document.title]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "library-subject-badge",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "material-subject-dot",
														style: { background: subject?.color ?? "var(--muted)" },
														"aria-hidden": "true"
													}), subject?.name ?? "Sem disciplina"]
												}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "library-inline-size",
													children: [" · ", sizeLabel(document.bytes)]
												})] }),
												(scope === "all" || scope === "home") && folderName && folderName.trim().localeCompare(subject?.name.trim() ?? "", "pt-BR", { sensitivity: "base" }) !== 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("small", {
													className: "library-folder-badge",
													"data-folder-tone": folderTone(placement.get(document.id) ?? ""),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { size: 13 }), folderName ?? "Sem pasta"]
												})
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "library-size-column",
											children: sizeLabel(document.bytes)
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "library-document-position",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: document.total_pages ? `Página ${document.current_page} de ${document.total_pages}` : "Ainda não aberto" }), !!document.total_pages && /* @__PURE__ */ import_jsx_runtime.jsx("progress", {
												"aria-label": "Posição no PDF",
												value: document.current_page,
												max: document.total_pages
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
											variant: "outline",
											onClick: () => openDocument(document.id),
											children: document.total_pages ? "Continuar" : "Ler PDF"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs(LibraryMenu, {
											label: "Opções de " + document.title,
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													onClick: () => syncFavorite(document.id, !favoriteSet.has(document.id)),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(Star, { size: 17 }), favoriteSet.has(document.id) ? "Desfavoritar" : "Favoritar"]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													onClick: () => setMoving(document),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderInput, { size: 17 }), "Mover para pasta"]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													onClick: () => setEditingDocument(document),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { size: 17 }), "Editar informações"]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
													href: `/api/pdfs/${document.id}/content?download=1`,
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { size: 17 }), "Baixar original"]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													className: "danger",
													onClick: () => setDeleting(document),
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 17 }), "Excluir PDF"]
												})
											]
										})
									]
								}, document.id);
							})]
						}) : error ? null : filtered ? /* @__PURE__ */ import_jsx_runtime.jsx(Panel, { children: /* @__PURE__ */ import_jsx_runtime.jsx(Empty, {
							icon: Search,
							title: onlyFav && !term && !filter.subjectId ? "Nenhum favorito nesta localização" : "Nenhum documento encontrado",
							description: "Tente outra busca ou limpe os filtros para ver os documentos.",
							action: /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								variant: "outline",
								onClick: clearLibraryFilters,
								children: "Limpar filtros"
							})
						}) }) : /* @__PURE__ */ import_jsx_runtime.jsx(Panel, { children: /* @__PURE__ */ import_jsx_runtime.jsx(Empty, {
							icon: FolderOpen,
							title: documents.length ? "Nenhum documento aqui" : "Seu próximo estudo pode começar em uma página",
							description: documents.length ? "Adicione um PDF nesta pasta ou use Todos os documentos para mover arquivos existentes." : "Adicione uma apostila, edital ou outro material em PDF. Seus arquivos e sua posição de leitura ficam salvos na conta.",
							action: !documents.length ? /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								onClick: () => setUploadOpen(true),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { size: 17 }), "Adicionar meu primeiro PDF"]
							}) : void 0
						}) }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "paper-extras",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(ResumeRounds, { onlyQuick: true }, String(!!quickReview)),
								quickCards.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
									variant: "outline",
									onClick: () => setQuickReview(quickCards.map((card) => card.id)),
									children: [
										quickCards[0].memory ? "Revisar agora" : "Estudar novos cartões",
										" · ",
										quickCards.length
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									variant: "outline",
									onClick: () => setCaseOpen(true),
									children: "Treinar um caso"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("footer", {
							className: "library-footnote",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, { size: 15 }), "Biblioteca privada · até 20 MB por PDF"] }), /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Sobre a leitura" }), /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "A posição indica a última página aberta, não a conclusão do conteúdo. Desfazer/refazer mantém até 50 ações desta abertura. O cronômetro acompanha a leitura neste navegador." })] })]
						})
					]
				})]
			}),
			editingDocument && /* @__PURE__ */ import_jsx_runtime.jsx(EditPdfMetadata, {
				document: editingDocument,
				onClose: () => setEditingDocument(null),
				onSaved: (document) => {
					update(document);
					setEditingDocument(null);
					setLibraryNotice("Informações atualizadas. Se o material não aparecer, confira a busca, a pasta e o filtro de disciplina.");
				}
			}, editingDocument.id),
			uploadOpen && /* @__PURE__ */ import_jsx_runtime.jsx(UploadPdf, {
				documents,
				onClose: () => setUploadOpen(false),
				onUploaded: (document, page, y) => {
					setDocuments((rows) => [document, ...rows.filter((row) => row.id !== document.id)]);
					setUploadOpen(false);
					if (folders.folders.some((folder) => folder.id === scope)) saveFolder({
						op: "move",
						pdf_id: document.id,
						folder_id: scope
					}).then(() => {
						setFolders((data) => ({
							...data,
							placements: [...data.placements.filter((item) => item.pdf_id !== document.id), {
								pdf_id: document.id,
								folder_id: scope
							}]
						}));
						openDocument(document.id, page, y);
					}).catch(() => {
						setScope("none");
						setError("O PDF foi enviado, mas não pôde ser colocado na pasta. Ele está em Sem pasta; use Mover para tentar novamente.");
					});
					else openDocument(document.id, page, y);
				}
			}),
			deleting && /* @__PURE__ */ import_jsx_runtime.jsxs(Modal, {
				title: "Excluir PDF",
				onClose: () => {
					if (!busy) setDeleting(null);
				},
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "confirm-copy",
					children: [
						"Excluir ",
						/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: deleting.title }),
						", a posição salva e todas as anotações? Os flashcards já criados e as sessões de estudo serão preservados."
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "outline",
						disabled: busy,
						onClick: () => setDeleting(null),
						children: "Cancelar"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						variant: "destructive",
						disabled: busy,
						onClick: async () => {
							setBusy(true);
							try {
								const response = await fetch("/api/pdfs/" + deleting.id, { method: "DELETE" });
								const data = await response.json();
								if (!response.ok) throw new Error(data.error);
								setDocuments((rows) => rows.filter((row) => row.id !== deleting.id));
								setDeleting(null);
								refresh().catch(() => setError("PDF excluído. Atualize a página para conferir as referências dos flashcards."));
							} catch (error) {
								setError(error instanceof Error ? error.message : "Não foi possível excluir.");
								setDeleting(null);
							} finally {
								setBusy(false);
							}
						},
						children: busy ? "Excluindo…" : "Excluir PDF"
					})]
				})]
			})
		]
	});
}
function EditPdfMetadata({ document: initial, onClose, onSaved }) {
	const { state } = useApp();
	const [title, setTitle] = import_react.useState(initial.title), [subject, setSubject] = import_react.useState(initial.subject_id ?? ""), [revision, setRevision] = import_react.useState(initial.revision);
	const [busy, setBusy] = import_react.useState(false), [error, setError] = import_react.useState(""), [conflict, setConflict] = import_react.useState(null);
	const lock = import_react.useRef(false);
	async function submit(event) {
		event.preventDefault();
		if (lock.current || conflict || !title.trim()) return;
		lock.current = true;
		setBusy(true);
		setError("");
		try {
			const response = await fetch("/api/pdfs/" + initial.id, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					action: "metadata",
					title: title.trim(),
					subject_id: subject || null,
					revision
				})
			});
			const data = await response.json();
			if (response.status === 409 && data.document) setConflict(data.document);
			if (!response.ok || !data.document) throw new Error(data.error ?? "Não foi possível salvar as informações.");
			onSaved(data.document);
		} catch (error) {
			setError(error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente.");
		} finally {
			lock.current = false;
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		title: "Editar informações do PDF",
		description: "Atualize o título e a disciplina sem reenviar o arquivo.",
		onClose: () => {
			if (!lock.current) onClose();
		},
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: submit,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Título do material",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						"data-dialog-focus": true,
						required: true,
						maxLength: 180,
						value: title,
						disabled: busy,
						onChange: (event) => setTitle(event.target.value)
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Disciplina (opcional)",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
						value: subject,
						disabled: busy,
						onChange: (event) => setSubject(event.target.value),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: "",
								children: "Sem disciplina"
							}),
							subject && !state.subjects.some((item) => item.id === subject) && /* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: subject,
								children: "Disciplina indisponível — escolha outra"
							}),
							state.subjects.map((item) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: item.id,
								children: item.name
							}, item.id))
						]
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "form-note",
					children: [
						"Arquivo original: ",
						initial.original_name,
						". A página salva, as marcações e os flashcards serão mantidos. Os flashcards já criados conservam sua disciplina e referência originais."
					]
				}),
				error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: error
				}),
				conflict && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					type: "button",
					variant: "outline",
					onClick: () => {
						setTitle(conflict.title);
						setSubject(conflict.subject_id ?? "");
						setRevision(conflict.revision);
						setConflict(null);
						setError("Versão atual carregada. Confira os campos antes de salvar.");
					},
					children: "Carregar versão atual"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy,
						onClick: onClose,
						children: "Cancelar"
					}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "submit",
						disabled: busy || !!conflict || !title.trim(),
						children: busy ? "Salvando…" : "Salvar alterações"
					})]
				})
			]
		})
	});
}
function UploadPdf({ documents, onClose, onUploaded }) {
	const { state, filter, userId } = useApp();
	const [notes, setNotes] = import_react.useState(null);
	const [progress, setProgress] = import_react.useState("");
	const existing = notes && documents.find((d) => d.id === notes.id);
	const [file, setFile] = import_react.useState(null), [title, setTitle] = import_react.useState(""), [subject, setSubject] = import_react.useState(filter.subjectId ?? "");
	const [error, setError] = import_react.useState(""), [busy, setBusy] = import_react.useState(false), [uploadId, setUploadId] = import_react.useState(() => crypto.randomUUID());
	const lock = import_react.useRef(false);
	async function submit(event) {
		event.preventDefault();
		if (lock.current || !file || existing && notes?.items.length === 0) return;
		lock.current = true;
		setBusy(true);
		setError("");
		try {
			const response = await fetch("/api/pdfs?uploadId=" + uploadId, {
				method: "POST",
				headers: {
					"Content-Type": "application/pdf",
					"X-File-Name": encodeURIComponent(file.name),
					"X-Pdf-Title": encodeURIComponent(title),
					"X-Subject-Id": subject
				},
				body: file
			});
			const data = await response.json();
			if (!response.ok) throw new Error(data.error ?? "Não foi possível enviar o PDF.");
			if (notes) for (let i = 0; i < notes.items.length;) {
				const batch = notes.items.slice(i, i + 40);
				while (batch.length > 1 && new Blob([JSON.stringify(batch)]).size > 54e3) batch.pop();
				setProgress("Salvando grifos: " + i + " de " + notes.items.length + "…");
				const saved = await fetch("/api/pdfs/" + data.document.id + "/annotations?import=samsung", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(notes.native ? {
						items: batch,
						refs: batch.map((m) => notes.native[m.id])
					} : batch)
				});
				if (!saved.ok) throw Error((await saved.json()).error || "PDF salvo. Tente novamente para completar os grifos.");
				i += batch.length;
			}
			const first = notes?.items[0];
			if (first && first.kind === "highlight") {
				setProgress("Conferindo os grifos salvos…");
				const missing = new Set(notes.items.map((item) => item.id));
				let after = null;
				let target;
				do {
					const check = await fetch("/api/pdfs/" + data.document.id + "/annotations" + (after ? "?after=" + encodeURIComponent(after) : ""), { cache: "no-store" });
					if (!check.ok) throw Error("Não foi possível confirmar os grifos. Tente importar novamente.");
					const batch = await check.json();
					for (const item of batch.annotations) {
						if (item.kind !== "highlight") continue;
						missing.delete(item.id);
						if (item.id === first.id) target = {
							page: item.page,
							y: item.rects[0].y
						};
					}
					after = batch.next;
				} while (after && missing.size);
				if (missing.size || !target) throw Error("O PDF foi salvo, mas faltam grifos. Repita a importação para completar.");
				onUploaded(data.document, target.page, target.y);
			} else onUploaded(data.document);
		} catch (error) {
			setError(error instanceof Error ? error.message : "Não foi possível enviar. Tente novamente.");
		} finally {
			lock.current = false;
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx(Modal, {
		title: "Adicionar PDF",
		description: "O arquivo ficará disponível somente na sua conta.",
		onClose: () => {
			if (!busy) onClose();
		},
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: submit,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "pdf-upload-area",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { size: 27 }), /* @__PURE__ */ import_jsx_runtime.jsx(Field, {
						label: "PDF, Samsung Notes ou pacote EstudaPro",
						hint: "PDF até 20 MB · Samsung Notes (.sdocx) ou pacote EstudaPro (.zip) até 40 MB.",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(FilePicker, {
							name: file?.name,
							children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "file",
								accept: "application/pdf,.pdf,.sdocx,.zip,application/zip",
								required: true,
								disabled: busy,
								onChange: async (event) => {
									const next = event.target.files?.[0];
									setError("");
									setFile(null);
									setUploadId(crypto.randomUUID());
									if (!next) return;
									setNotes(null);
									setProgress("");
									if (/\.(sdocx|zip)$/i.test(next.name)) {
										setBusy(true);
										setProgress("Lendo Samsung Notes…");
										try {
											const { importSamsung } = await __vitePreload(async () => {
												const { importSamsung } = await import("./samsung-notes-Yt-aQjiy.js");
												return { importSamsung };
											}, __vite__mapDeps([12,3,4,1,2]));
											const result = await importSamsung(next, userId, setProgress);
											const found = documents.find((d) => d.id === result.id);
											setNotes(result);
											setUploadId(result.id);
											setFile(result.original);
											setTitle(found?.title ?? result.original.name.slice(0, -4).slice(0, 180));
											if (found) setSubject(found.subject_id ?? "");
										} catch (e) {
											setError(e instanceof Error ? e.message : "Não foi possível ler a nota.");
										} finally {
											setBusy(false);
											setProgress("");
										}
										return;
									}
									if (!/\.pdf$/i.test(next.name)) {
										setError("Selecione um arquivo com extensão .pdf.");
										return;
									}
									if (next.size > 20971520) {
										setError("O limite é 20 MB por PDF.");
										return;
									}
									setFile(next);
									setTitle(next.name.replace(/\.pdf$/i, "").slice(0, 180));
								}
							})
						})
					})]
				}),
				file && !notes && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
					type: "button",
					variant: "outline",
					disabled: busy,
					onClick: async () => {
						setBusy(true);
						setError("");
						try {
							const { importNative } = await __vitePreload(async () => {
								const { importNative } = await import("./samsung-notes-Yt-aQjiy.js");
								return { importNative };
							}, __vite__mapDeps([12,3,4,1,2]));
							const result = await importNative(file, userId, setProgress);
							if (!result.items.length) {
								setError("Nenhum grifo de texto compatível. Você ainda pode enviar o PDF original.");
								return;
							}
							setNotes(result);
							setUploadId(result.id);
							const found = documents.find((d) => d.id === result.id);
							if (found) {
								setTitle(found.title);
								setSubject(found.subject_id || "");
							}
						} catch (e) {
							setError(e instanceof Error ? e.message : "Falha ao procurar grifos.");
						} finally {
							setBusy(false);
							setProgress("");
						}
					},
					children: "Reconhecer grifos do PDF"
				}),
				notes && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					className: "samsung-preview",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [
							"Importação · ",
							notes.items.length,
							" ",
							notes.items.length === 1 ? "grifo" : "grifos",
							" com texto"
						] }),
						notes.items.length ? /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
							"O leitor abrirá no primeiro grifo, na página ",
							notes.items[0].page,
							"."
						] }) : /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							role: "alert",
							children: [notes.skipped ? "Os traços foram detectados, mas não foi possível associá-los ao texto." : "Nenhum traço de marca-texto compatível foi encontrado nesta nota.", existing ? " O PDF já está na biblioteca. Nenhum dado será alterado. Selecione outra nota." : " Apenas o PDF original será salvo."]
						}),
						notes.items.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("p", { children: existing ? "PDF já importado. Novos grifos serão adicionados e espaços indevidos em grifos não editados poderão ser corrigidos." : "Será salvo o PDF original com os grifos reconhecidos. Escrita livre não será importada." }),
						notes.skipped > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [notes.skipped, " marcações sem texto utilizável ficarão de fora."] }),
						notes.items.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("details", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("summary", { children: "Conferir trechos e cores" }), /* @__PURE__ */ import_jsx_runtime.jsx("ol", { children: notes.items.map((item) => item.kind === "highlight" && /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							style: { borderLeft: "5px solid " + item.color },
							children: [
								"Pág. ",
								item.page,
								" · ",
								item.quote
							]
						}, item.id)) })] })
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Título do material",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						value: title,
						onChange: (event) => setTitle(event.target.value),
						required: true,
						maxLength: 180,
						disabled: busy || !!existing,
						placeholder: "Ex.: Direito Constitucional"
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx(Field, {
					label: "Disciplina (opcional)",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
						value: subject,
						onChange: (event) => setSubject(event.target.value),
						disabled: busy || !!existing,
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "",
							children: "Sem disciplina"
						}), state.subjects.map((subject) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: subject.id,
							children: subject.name
						}, subject.id))]
					})
				}),
				error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "form-warning",
					role: "alert",
					children: error
				}),
				busy && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "pdf-upload-status",
					role: "status",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
						className: "spin",
						size: 17
					}), progress || "Enviando PDF…"]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "form-footer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
						type: "button",
						variant: "outline",
						disabled: busy,
						onClick: onClose,
						children: "Cancelar"
					}), !(existing && notes?.items.length === 0) && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
						type: "submit",
						disabled: busy || !file || !title.trim(),
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { size: 16 }), busy ? "Aguarde…" : existing ? "Atualizar grifos" : notes ? notes.items.length ? "Importar e abrir" : "Abrir sem grifos" : "Enviar e abrir"]
					})]
				})
			]
		})
	});
}
export { PdfReader, MAX_PDF_BYTES as t };
