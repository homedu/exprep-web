import { cn } from "../../../../utils/utils.js"
import { styles as tw } from "../styles.js";
import "../../../../utils/util_str.js";

export function QuizEditor_QType({
    selectedQuestionType = "",
    setSelectedQuestionType = null,
    setEvalMode = null,
}) {
    return (
        <div className="shrink-0 flex items-center gap-3 mt-5">
            <label className={cn(tw.label, "font-bold")}>题型</label>
            <select
                value={selectedQuestionType} // IN
                onChange={(e) => {
                    setSelectedQuestionType?.(e.target.value) // OUT
                    if (e.target.value === 'WR') { // 写作题肯定是主观题
                        setEvalMode?.("SUB") // OUT
                    }
                }}
                className={cn(tw.input, "w-45 rounded-sm disabled:opacity-50 disabled:cursor-not-allowed")}
            >
                <>
                    <option value='' disabled hidden>题型</option>
                    <option value='SS'>单选题</option>
                    <option value='MS'>多选题</option>
                    <option value='FI'>填空题</option>
                    <option value='WR'>写作题</option>
                </>
            </select>
        </div>
    )
}