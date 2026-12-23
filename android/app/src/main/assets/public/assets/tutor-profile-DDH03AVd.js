import { Xt as __toESM, Yt as require_react, f as useApp } from "./index-B3mWQTZy.js";
import { C as stringType, S as objectType, y as enumType } from "./practice-ClUQ-2Q1.js";
// lib/tutor-quick.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function quickTurn(text) {
	const clean = text.replace(/\s+/g, " ").trim().slice(0, 2500);
	const base = {
		answer: "",
		hinted: false
	};
	const lines = clean.split(/(?<=[.!?;])\s+/).map((x) => x.trim()).filter((x) => x.length >= 12 && x.length <= 300 && !x.endsWith("?"));
	const free = (question, hint) => ({
		...base,
		question,
		hint,
		options: [],
		correct: ""
	});
	for (const line of lines) {
		const rule = line.match(/^(.{10,180}?)\s*,?\s+(?:salvo|exceto|a menos que|ressalvad[oa]s?)\s+(.{4,})/i);
		if (rule) return free("Alguém afirma: “" + rule[1].replace(/,$/, "") + "”. Qual ressalva impede aplicar essa regra a todos os casos?", "Procure a condição que limita o alcance da afirmação.");
	}
	for (const line of lines) {
		const time = line.match(/\b(?:\d+|um|dois|três|cinco|dez|quinze|trinta|sessenta|noventa)\s*(?:\([^)]+\)\s*)?(?:dias?|meses|anos?|horas?)\b(?: úteis)?/i);
		if (time) {
			const masked = line.replace(time[0], "___").replace(/,?\s+(?:a contar d|contad[oa]s? d|a partir d|desde ).*$/i, "");
			return free("Qual prazo completa “" + masked + "”" + (masked !== line.replace(time[0], "___") ? " e qual fato inicia a contagem?" : "?"), "Confira o número e a unidade de tempo. Observe se o trecho especifica dias úteis.");
		}
		const actor = line.match(/^(?:compete|cabe|incumbe)\s+(.{3,95}?)\s+([\p{L}]+(?:ar|er|ir)\s+.{5,160})/iu);
		if (actor) return free("A quem compete " + actor[2].replace(/[.;]$/, "") + "?", "Identifique o órgão ou agente indicado antes da ação.");
		const modal = line.match(/\b(poderá|deverá)(?!\p{L})/iu);
		if (modal) return {
			...base,
			question: "O trecho expressa uma faculdade ou um dever? “" + line.replace(modal[0], "___") + "”",
			options: ["Poderá", "Deverá"],
			correct: /poderá/i.test(modal[0]) ? "Poderá" : "Deverá",
			hint: "O agente tem margem de escolha ou precisa agir?"
		};
	}
	for (const line of lines) {
		const def = line.match(/^(.{4,85}?)\s+(decorre de|consiste em|significa|depende de|exige|pressupõe|implica|é)\s+(.{6,})/i);
		if (def) return free("Segundo o texto, como se completa “" + def[1] + " " + def[2] + " ___”?", "Procure o elemento que caracteriza “" + def[1] + "”.");
	}
	const line = lines.find((x) => x.length > 45) || lines[0] || clean.slice(0, 130);
	const words = line.split(" ");
	if (words.length >= 6) return free("Como termina a afirmação “" + words.slice(0, Math.ceil(words.length * .55)).join(" ") + "…”?", "Reconstrua o sentido da frase, sem precisar repeti-la literalmente.");
	return free("Que informação sobre “" + line + "” você consegue recuperar do contexto?", "Se houver pouco texto, selecione um parágrafo no PDF.");
}
// lib/socratic.ts
var levels = {
	quiet: "Silencioso",
	subtle: "Discreto",
	active: "Ativo",
	guided: "Intensivo"
};
var outcomes = {
	complete: "Bem fundamentada",
	partial: "Parcial",
	conflict: "Possível contradição",
	uncertain: "Faltam elementos"
};
var assessment = objectType({
	status: enumType([
		"complete",
		"partial",
		"conflict",
		"uncertain"
	]),
	comment: stringType().trim().min(1).max(800),
	evidence: stringType().trim().min(5).max(550),
	follow: stringType().trim().min(5).max(400)
});
var weak = (m) => m?.grade === "again" || m?.grade === "hard";
function questionSet(text, revisit = false) {
	const q = quickTurn(text);
	const key = q.question.match(/“([^”]+)”/)?.[1] || q.question;
	return [
		(revisit ? "Na retomada: " : "") + q.question,
		q.hint + " Que expressão do PDF fundamenta sua resposta?",
		q.question.includes("Qual ressalva") ? "Dê um exemplo em que a ressalva afaste a regra “" + key + "”." : q.question.startsWith("Qual prazo") ? "No caso “" + key + "”, como você verificaria se a parte agiu a tempo?" : q.options.length ? "Em “" + key + "”, o que mudaria se o outro verbo fosse usado?" : q.question.startsWith("A quem") ? "Se outra autoridade praticasse esse ato, qual trecho você usaria para questionar a competência?" : "Dê um exemplo que complete a ideia de “" + key + "” e explique por que ele se encaixa."
	];
}
function invitation(level, text, important) {
	if (level === "quiet" || text.trim().length < 25) return null;
	if (level === "subtle") return important ? {
		delay: 2500,
		label: "Tutor"
	} : null;
	return {
		delay: level === "guided" ? 8e3 : 3e4,
		label: level === "guided" ? "Praticar em 3 passos" : important ? "Retomar este ponto" : "Tentar uma pergunta"
	};
}
// components/estudapro/tutor-profile.ts
function read(key) {
	try {
		return localStorage.getItem(key) ?? "";
	} catch {
		return "";
	}
}
function useTutorProfile(pdf, page) {
	const { userId } = useApp();
	const base = "estudapro:tutor:" + userId + ":";
	const topic = base + pdf + ":" + page;
	const [version, refresh] = import_react.useState(0);
	import_react.useEffect(() => {
		const update = () => refresh((n) => n + 1);
		window.addEventListener("ep-tutor", update);
		window.addEventListener("storage", update);
		return () => {
			window.removeEventListener("ep-tutor", update);
			window.removeEventListener("storage", update);
		};
	}, []);
	function save(key, value) {
		try {
			localStorage.setItem(key, value);
			window.dispatchEvent(new Event("ep-tutor"));
			return true;
		} catch {
			return false;
		}
	}
	const [pref, last] = import_react.useMemo(() => [read(base + "level"), read(topic)], [
		base,
		topic,
		version
	]);
	const level = Object.hasOwn(levels, pref) ? pref : "subtle";
	const history = Object.hasOwn(outcomes, last) ? last : void 0;
	return {
		enabled: read(base + "experimental") === "true",
		enable: (value) => save(base + "experimental", String(value)),
		level,
		history,
		change: (v) => save(base + "level", v),
		remember: (v) => save(topic, v)
	};
}
function useInvitation(pdf, page, text, important, enabled) {
	const { level, history, enabled: experimental } = useTutorProfile(pdf, page);
	const [notice, set] = import_react.useState();
	const revisit = !!history && history !== "complete";
	import_react.useEffect(() => {
		set(void 0);
		const plan = invitation(level, text, revisit || important);
		if (!experimental || !enabled || !plan || history === "complete" && !important) return;
		let id;
		function schedule() {
			clearTimeout(id);
			set(void 0);
			if (document.hidden || !plan) return;
			id = window.setTimeout(() => set({
				page,
				label: plan.label,
				level
			}), plan.delay);
		}
		schedule();
		document.addEventListener("visibilitychange", schedule);
		return () => {
			clearTimeout(id);
			document.removeEventListener("visibilitychange", schedule);
		};
	}, [
		experimental,
		level,
		page,
		text,
		important,
		enabled,
		revisit,
		history,
		pdf
	]);
	return experimental && enabled && notice?.page === page && notice.level === level ? notice.label : void 0;
}
export { outcomes as a, quickTurn as c, levels as i, useTutorProfile as n, questionSet as o, assessment as r, weak as s, useInvitation as t };
