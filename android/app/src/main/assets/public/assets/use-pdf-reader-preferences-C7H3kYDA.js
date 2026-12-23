import { Xt as __toESM, Yt as require_react } from "./index-B3mWQTZy.js";
import { m as pdfReaderPreferencesKey, u as parsePdfReaderPreferences } from "./pdf-annotations-2VarKZUE.js";
// components/estudapro/use-pdf-reader-preferences.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function usePdfReaderPreferences(userId) {
	const [preferences, setPreferences] = import_react.useState(() => parsePdfReaderPreferences(null));
	const [preferenceError, setError] = import_react.useState("");
	import_react.useEffect(() => {
		setError("");
		try {
			setPreferences(parsePdfReaderPreferences(localStorage.getItem(pdfReaderPreferencesKey(userId))));
		} catch {
			setPreferences(parsePdfReaderPreferences(null));
			setError("As preferências ficarão disponíveis apenas nesta sessão.");
		}
	}, [userId]);
	function updatePreferences(next) {
		setPreferences(next);
		try {
			localStorage.setItem(pdfReaderPreferencesKey(userId), JSON.stringify(next));
			setError("");
		} catch {
			setError("Não foi possível guardar as preferências neste navegador. As marcações continuam salvas na sua conta.");
		}
	}
	return {
		preferences,
		updatePreferences,
		preferenceError
	};
}
export { usePdfReaderPreferences as t };
