import { cn } from "../../../utils/utils.js"
import { styles as tw } from "./styles.js";
import "../../../utils/util_str.js";
import { ArrowIcon } from "../icons.js";
import { useNatsFetch } from "../useNatsFetch.js";
import { showConfirmModal } from "../utils/ShowConfirmModal.jsx";

export function QuizEditor_Search({
    user = "",
    quiz = "",
    qid = "",
    setQid = null,
    setQnum = null,
    onQuestionDelOk = null,
    onQuestionDelFail = null,
}) {

    const { delete_question, fetch_prevnext_qid } = useNatsFetch();

    const qid_prevnext_fetch = async (user, quiz, qid, pn) => {
        const r = await fetch_prevnext_qid(user, quiz, qid);
        if (r.success === true && r.status === "found") {
            if (["P", "p", "U", "u"].some(p => p === pn)) {
                setQid(r.prev.id)
                setQnum(r.prev.line)
            }
            if (["N", "n", "D", "d"].some(n => n === pn)) {
                setQid(r.next.id)
                setQnum(r.next.line)
            }
        }
    }

    const question_delete = async (user, quiz, qid) => {
        try {
            const result = await delete_question(user, quiz, qid.trim());
            if (result.status === "success") {
                onQuestionDelOk?.();
            } else if (result.status === "failure") {
                onQuestionDelFail?.();
            }
        } catch (err) {
            onQuestionDelFail?.();
        }
    };

    return (
        <div className="flex items-center gap-2 mt-5">
            <div className="flex items-center gap-2">
                <label className={cn(tw.label, "font-bold", "mr-1.5")}>查找</label>
                <input
                    type="text"
                    value={qid}
                    disabled={!quiz?.trim()}
                    onChange={(e) => setQid(e.target.value)}
                    placeholder="Question ID"
                    className={cn(tw.input, "w-80 disabled:opacity-50 disabled:cursor-not-allowed")}
                />
                {["U", "D"].map((e, i) => {
                    return (
                        <button
                            key={i}
                            onClick={async () => { await qid_prevnext_fetch?.(user, quiz, qid, e) }}
                            disabled={!quiz?.trim() || !qid.isValidGuid()}
                            className="cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ArrowIcon direction={e} className="w-5 h-5 text-gray-600 hover:text-black" />
                        </button>
                    )
                })}
            </div>

            <button
                onClick={
                    async () => {
                        if (await showConfirmModal({ title: "Deleting Question ?", text: `${qid}` })) {
                            await question_delete?.(user, quiz, qid)
                        }
                    }
                }
                disabled={!quiz?.trim() || !qid.trim().isValidGuid()}
                className={cn(tw.button, tw.primaryButton, "bg-red-500 ml-auto disabled:opacity-50 disabled:cursor-not-allowed")}
            >
                删除
            </button>
        </div>
    )
}