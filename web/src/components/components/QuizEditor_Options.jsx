import { useState, useEffect } from "react";
import { cn } from "../../../../utils/utils.js"
import "../../../../utils/util_str.js";
import { styles as tw } from "../styles.js";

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
    QType = QType.OPT,
    options = [],
    setOptions = null,
    fillCount = 0,
    keepOptions = false,
    setKeepOptions = null,
    sig_OptCountFromFetch = 0
}) {

    const handleOptionTextChange = (index, text, toTrim = false) => {
        const isEmpty = !text.trim();
        setOptions((prev) =>
            prev.map((opt, i) => {
                if (i === index) {
                    // 当前项：文本为空时同步取消"正确"
                    return { ...opt, text: toTrim ? text.trim() : text, isCorrect: isEmpty ? false : opt.isCorrect };
                }
                if (isEmpty && i > index) {
                    // 当前项被清空：后面的选项全部清空
                    return { ...opt, text: "", isCorrect: false };
                }
                return opt;
            })
        );
    };

    const handleOptionCheck = (index) => {
        setOptions((prev) =>
            prev.map((opt, i) => {
                // radio 模式下，当前选项无法被取消勾选；下面逻辑无法执行
                if (QType.SS) {
                    return i === index ? { ...opt, isCorrect: !opt.isCorrect } : { ...opt, isCorrect: false };
                }
                return i === index ? { ...opt, isCorrect: !opt.isCorrect } : opt;
            })
        );
    };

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
        <>
            <div className="flex items-center gap-4 mt-5">
                <label className={cn(tw.label, "block font-bold")}>
                    {QType.FI || QType.WR ? "答案（该项内容即为对应空位的参考答案）" : "选项（勾选表示该项为正确答案）"}
                </label>
                <div className="ml-auto">
                    <label className={cn(tw.label, "font-bold me-1")}>选项/答案数量</label>
                    <input
                        type="number"
                        min={MIN_OPTION_COUNT}
                        max={MAX_OPTION_COUNT}
                        value={Math.max(optCount, MIN_OPTION_COUNT)}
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
                        className={cn(tw.input, "w-12 h-7.5 mb-0.5 text-center")}
                    />
                </div>
                <label className={cn(tw.label, "block font-bold")}>
                    <span className="me-1">提交后保留内容</span>
                    <input
                        type='checkbox'
                        name="keep-options"
                        checked={keepOptions}
                        onChange={(e) => setKeepOptions?.(e.target.checked)}
                    />
                </label>
            </div>

            <div className={tw.optionsList}>
                {options.map((opt, index) => {

                    let canEdit = false;
                    if (QType.OPT) canEdit = options.slice(0, index).every((o) => o.text.trim()); // 选择题：前面所有选项都已填写，当前行才可编辑；
                    if (QType.FI) canEdit = index < fillCount; // 填空题：根据下划线判断
                    if (QType.WR) canEdit = index === 0; // 作文题: 仅第一项可以编辑

                    return (
                        <div key={index} className={tw.optionRow}>
                            <span className={tw.optionIndex}>{String.fromCharCode(65 + index)}</span>
                            <textarea
                                className={tw.optionInput}
                                value={opt.text}
                                disabled={!canEdit}
                                onChange={(e) => handleOptionTextChange(index, e.target.value)}
                                onBlur={(e) => handleOptionTextChange(index, e.target.value, true)}
                                placeholder={canEdit ?
                                    (QType.OPT ? `选项 ${index + 1} 内容` : (QType.FI ? `第 ${index + 1} 空格处答案内容` : "参考样文")) :
                                    (QType.OPT ? `先填写选项 ${String.fromCharCode(64 + index)}` : (QType.FI ? "匹配题目中的待填空'____'" : ""))}
                            />
                            <label className={tw.checkLabel(!opt.text.trim())} title={opt.text.trim() ? "" : "先填写选项内容"}>
                                <input
                                    type={QType.SS ? 'radio' : 'checkbox'}
                                    name="correct-option"
                                    checked={QType.FI || QType.WR ? true : opt.isCorrect}
                                    disabled={!opt.text.trim()}
                                    onChange={() => handleOptionCheck(index)}
                                />
                                <span className="ml-1">正确</span>
                            </label>
                        </div>
                    );
                })}
            </div>

        </>
    )
}
