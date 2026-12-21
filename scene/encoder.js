export async function withEncoder(mode, signal, supported, attempt, fallback) {
    signal.throwIfAborted();
    if (mode !== "software") {
        const ready = mode === "hardware" || await supported().catch(() => false);
        signal.throwIfAborted();
        if (ready) {
            try {
                return await attempt("prefer-hardware");
            }
            catch (error) {
                signal.throwIfAborted();
                if (!(error instanceof EncoderFailure))
                    throw error;
                fallback();
            }
        }
    }
    signal.throwIfAborted();
    return attempt("prefer-software");
}
export class EncoderFailure extends Error {
    constructor(reason) { super(reason instanceof Error ? reason.message : String(reason), { cause: reason }); }
}
export function encoderPreference() {
    try {
        const mode = localStorage.getItem("video-encoder");
        if (mode === "hardware" || mode === "software")
            return mode;
    }
    catch { /* Storage can be disabled by policy. */ }
    return "auto";
}
