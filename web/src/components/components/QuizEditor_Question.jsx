import { cn } from "../../../../utils/utils.js";
import "../../../../utils/util_str.js";
import { styles as tw } from "../styles.js";
import RichTextEditor from "../../utils/RichTextEditor.jsx";

export function QuizEditor_Question({
    keepQuestion = false,
    question = "",
    setKeepQuestion = null,
    setQuestion = null,
    QType = {},
    evalMode = "OBJ",
    setEvalMode = null,
}) {
    return (
        <div className="relative mt-4">
            {/* 用一个 absolute flex 容器包裹两个 label，自动横向排列 */}
            <div className="absolute right-0 -top-1 z-10 flex items-center gap-5">
                <label
                    className={cn(
                        tw.label,
                        "font-bold items-center",
                        QType.OPT ? "hidden" : "flex", // 避免 flex 和 hidden 类名冲突
                        (QType.OPT || QType.WR) ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                    )}
                >
                    <span className="me-2">主观题</span>
                    <input
                        type="checkbox"
                        name="subjective-answer"
                        disabled={QType.OPT || QType.WR} // 选择题只能是客观题；写作题只能是主观题；两种情况都不可更改
                        checked={evalMode === "SUB"} // IN
                        onChange={e => setEvalMode?.(QType.FI && e.target.checked ? "SUB" : "OBJ")} // 只可针对填空题设置主客观 // OUT
                    />
                </label>
                <label className={cn(tw.label, "font-bold flex items-center cursor-pointer")}>
                    <span className="me-1">提交后保留内容</span>
                    <input
                        type="checkbox"
                        name="keep-question"
                        checked={keepQuestion} // IN
                        onChange={e => setKeepQuestion?.(e.target.checked)} // OUT
                    />
                </label>
            </div>
            <RichTextEditor
                className={tw.textarea}
                value={question} // IN
                onChange={e => setQuestion?.(e.target.value.trim())} // OUT
                onBlur={e => setQuestion?.(e.target.value.trim())} // OUT
                placeholder="输入题目内容"
                rows={3}
            />
        </div>
    );
}
