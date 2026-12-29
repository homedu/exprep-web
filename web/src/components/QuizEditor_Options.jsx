import { useState, useEffect } from "react";
import { cn } from "../../../utils/utils.js"
import "../../../utils/util_str.js";
import { styles as tw } from "./styles.js";

const MIN_OPTION_COUNT = 4;
const MAX_OPTION_COUNT = 20;
const SET_OPT_COUNT_BY = { MANUAL: false, FETCH: false };

// 生成初始选项数组：[{ text: "", isCorrect: false }, ...]
export const createEmptyOptions = (oc = MIN_OPTION_COUNT) =>
    Array.from(
        { length: Math.max(Number(oc) || MIN_OPTION_COUNT, MIN_OPTION_COUNT) },
        () => ({ text: "", isCorrect: false })
    );

export function QuizEditor_Options({
    options = [],
    setOptions = null,
    sig_OptCountFromFetch = 0
}) {

    const [optCount, setOptCount] = useState(MIN_OPTION_COUNT);
    const [OptCountBy, setOptCountBy] = useState(SET_OPT_COUNT_BY);
    const SetOptCountBy = (by) => {
        if (by in SET_OPT_COUNT_BY) {
            setOptCountBy({ ...SET_OPT_COUNT_BY, [by]: true })
        } else {
            console.warn(`SetOptCountBy: invalid value '${by}'`);
        }
    }

    useEffect(() => {
        setOptCount(sig_OptCountFromFetch);
        SetOptCountBy("FETCH");
    }, [sig_OptCountFromFetch])

    useEffect(() => {
        if (OptCountBy.MANUAL) {
            const newOptions = createEmptyOptions(optCount);
            newOptions.map((opt, index) => {
                if (index < options.length) {
                    newOptions[index] = options[index];
                }
            });
            setOptions?.(newOptions);
        }
    }, [optCount, OptCountBy])

    return (
        <div className="flex items-center gap-2 mt-5">
            <div className="ml-auto">
                <label className={cn(tw.label, "font-bold me-1")}>答案数量</label>
                <input
                    type="number"
                    min={MIN_OPTION_COUNT}
                    max={MAX_OPTION_COUNT}
                    value={optCount}
                    onChange={(e) => {
                        SetOptCountBy("MANUAL");
                        const value = e.target.value;
                        if (value === "") {
                            setOptCount(MIN_OPTION_COUNT); // 允许输入框暂时清空，而不是被 Number('') 强行变成 0
                            return;
                        }
                        const n = Number(value);
                        if (!Number.isNaN(n) && n >= MIN_OPTION_COUNT && n <= MAX_OPTION_COUNT) {
                            setOptCount(n);
                        }
                    }}
                    className={cn(tw.input, "w-12 text-center")}
                />
            </div>
        </div>
    )
}
