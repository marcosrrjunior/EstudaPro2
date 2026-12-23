export function focusDurationKey(userId:string,sessionId:string){return 'estudapro:focus-duration:'+encodeURIComponent(userId)+':'+encodeURIComponent(sessionId)}
export function validFocusDuration(value:unknown,fallback=25){return typeof value==='number'&&Number.isFinite(value)&&value>=1&&value<=720?value:fallback}
