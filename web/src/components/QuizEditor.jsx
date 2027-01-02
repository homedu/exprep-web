import { useState, useEffect } from "react";
import { cn } from "../../../utils/utils.js"
import "../../../utils/util_str.js";
import { showConfirmModal } from "../utils/ShowConfirmModal.jsx";
import { styles as tw } from "./styles.js";
import { useNet } from "../useNet.js";
import { useAlert } from "../utils/alert/useAlert.js";
import { AlertBanner } from "../utils/alert/AlertBanner.jsx";
import { QuizEditorTitle } from "./QuizTitle.jsx";
import { QuizEditor_Search } from "./components/QuizEditor_Search.jsx";
import { QuizEditor_Group } from "./components/QuizEditor_Group.jsx";
import { QuizEditor_Skills } from "./components/QuizEditor_Skills.jsx";
import { QuizEditor_QType } from "./components/QuizEditor_QType.jsx";
import { QuizEditor_Question } from "./components/QuizEditor_Question.jsx";
import { createEmptyOptions, QuizEditor_Options } from "./components/QuizEditor_Options.jsx";

/**
 * QuestionUploadForm
 * -------------------
 * 选择题录入表单：
 *  - 1 个题干输入框
 *  - 6 个选项输入框，每个选项后有一个"正确答案"复选框
 *  - 提交按钮：整理数据后调用 submit
 *  - 清空按钮：重置所有输入
 */

export default function QuizEditor({ user, selectedQuiz }) {
    const { alertState, showAlert, hideAlert } = useAlert(6000);
    const { api } = useNet();

    const isQuizReady = !!selectedQuiz && selectedQuiz?.trim() !== "";

    const [selectedQuestionType, setSelectedQuestionType] = useState('SS'); // 'SS', 'MS', 'FI', 'WR'
    const [QType, setQType] = useState({ SS: true, MS: false, FI: false, OPT: true, WR: false });
    const [questionCount, setQuestionCount] = useState(0);
    const [subQuestionCount, setSubQuestionCount] = useState(0);
    const [objQuestionCount, setObjQuestionCount] = useState(0);
    const [qid, setQid] = useState("");
    const [qnum, setQnum] = useState(0);
    const [group, setGroup] = useState("");
    const [question, setQuestion] = useState("");
    const [questionFieldType, setQuestionFieldType] = useState("TXT"); // "TXT" or "BIN"
    const [evalMode, setEvalMode] = useState("OBJ"); // "SUB", "OBJ"
    const [options, setOptions] = useState(createEmptyOptions());
    const [fillCount, setFillCount] = useState(0);
    const [skills, setSkills] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [submittingTm, setSubmittingTm] = useState(0);           // 提交后通知子组件信号时间
    const [optCountFromFetch, setOptCountFromFetch] = useState(0); // 取题后通知子组件选项个数
    const [keepSkills, setKeepSkills] = useState(false);           // 提交后保留选择的技能
    const [keepGroup, setKeepGroup] = useState(false);             // 提交后保留题目组类
    const [keepQType, setKeepQType] = useState(false);             // 提交后保留题目类型
    const [keepQuestion, setKeepQuestion] = useState(false);       // 提交后保留题目内容
    const [keepOptions, setKeepOptions] = useState(false);         // 提交后保留选项内容

    const resetForm = () => {
        setQid("");
        setQnum(0);
        setGroup("");
        setQuestion("");
        setOptions(createEmptyOptions());
        setSkills([]);
    };

    const validate = () => {
        if (!selectedQuestionType) return "请选择题型";
        if (!question.trim()) return "输入题目内容";

        const count = options.filter((opt) => opt.text.trim()).length;

        if (QType.OPT && count < 2) return "至少填写两个选项";
        if (evalMode !== "SUB" && QType.FI && count < 1) return "至少填写一个空格的答案"; // 主观题可以不填写参考答案

        // 填空题选项内容为正确答案
        const correctCount = QType.FI || QType.WR ? count : options.filter((opt) => opt.isCorrect).length;
        if (correctCount === 0) return "至少勾选/填写一个正确答案";
        if (QType.WR && correctCount > 1) return "写作题目最多只能填写一个参考答案";

        const hasGap = options.some((opt, i) => opt.text.trim() && options.slice(0, i).some((o) => !o.text.trim()));
        if (hasGap) return "选项必须从上到下依次填写";

        return null;
    };

    const handleSubmit = async () => {
        if (qid.isValidGuid()) {
            if (!await showConfirmModal({ title: "Updating Question ?", text: `${qid}` })) {
                return;
            }
        }

        const err = validate();
        if (err) {
            showAlert(err)
            return;
        }

        const opts = options.filter((opt) => opt.text.trim()).map((opt) => opt.text);
        const answers = options.filter((opt) => QType.FI || QType.WR ? opt.text.trim() : opt.isCorrect).map((opt) => opt.text);
        const type = selectedQuestionType;

        setSubmitting(true);
        try {
            const id = await api.make_quiz(user, selectedQuiz, qid, type, group, question, opts, answers, skills, questionFieldType, evalMode);
            resetForm();
            updateQACount();
            setSubmittingTm(Date.now()); // tell <Other-Element/>
            await fetchQuestion(user, selectedQuiz, id,
                { question: !keepQuestion, option: !keepOptions, skills: !keepSkills, group: !keepGroup, qtype: !keepQType } // 提交后刷新，某些字段需要清空，方便继续录入下一题
            );
            showAlert(`提交成功! 题目ID: ${id}`, "success");
        } catch (err) {
            showAlert("提交失败!");
        } finally {
            setSubmitting(false);
        }
    };

    const fetchQuestion = async (user, quiz, qid, clearMap) => {
        try {
            const result = await api.fetch_question(user, quiz, qid.trim());
            if (result.status === "success") {

                const fields = result.question_line.split("\t");

                const qType = fields[1];
                const qGroup = fields[2];
                const qGroupIdx = +fields[3];

                const qText = fields[+fields[4]].fromLiteral();
                const qOptions = fields.slice(+fields[5], +fields[6] - 1).filter(o => o.trim()); // "- 1" is skip "A:" 
                const qAnswers = fields.slice(+fields[6], +fields[7] - 1).filter(a => a.trim()); // "- 1" is skip "S:"
                const qSkills = fields.slice(+fields[7]).filter(s => s.trim());
                const qFieldType = fields[8]; // "TXT" or "BIN"

                const ref_id = fields[9];
                const prev_id = fields[10];
                const next_id = fields[11];
                const prompt_id = fields[12];
                const eval_mode = fields[14]; // "SUB" or "OBJ"

                // console.log("Q:", qText);
                // console.log("O:", qOptions);
                // console.log("A:", qAnswers);
                // console.log("S:", qSkills);

                setSelectedQuestionType(clearMap?.qtype ? "SS" : qType);
                setGroup(clearMap?.group ? "" : qGroup);
                setSkills(clearMap?.skills ? [] : qSkills);
                setQuestion(clearMap?.question ? "" : qText);
                setQuestionFieldType(qFieldType || "TXT");
                setEvalMode(eval_mode || "OBJ");

                setOptCountFromFetch(qOptions.length); // signal to <Editor_Options>
                setOptions(createEmptyOptions(qOptions.length).map((opt, index) => ({
                    text: clearMap?.option ? "" : (qOptions[index] || ""),
                    isCorrect: clearMap?.option ? false : (qOptions[index] ? qAnswers.includes(qOptions[index]) : false),
                })));

            } else if (result.status === "failure") {
                resetForm();
                showAlert("搜索失败");
            }
        } catch (err) {
            resetForm();
            showAlert("搜索失败");
        }
    }

    const updateQACount = async () => {
        const qaCount = selectedQuiz ? await api.count_qa(user, selectedQuiz) : {
            question_count: 0,
            question_sub_count: 0,
            question_obj_count: 0,
        };
        setQuestionCount(qaCount.question_count);
        setSubQuestionCount(qaCount.question_sub_count);
        setObjQuestionCount(qaCount.question_obj_count);
        // console.log(`updateQACount: ${qaCount}`);
    }

    // 更换不同的QUIZ，清空页面，刷新不同题库题数
    useEffect(() => {
        (async () => {
            await updateQACount();
            resetForm();
        })();
    }, [selectedQuiz]);

    useEffect(() => {
        setQType({
            SS: selectedQuestionType === 'SS',
            MS: selectedQuestionType === 'MS',
            FI: selectedQuestionType === 'FI',
            WR: selectedQuestionType === 'WR',
            OPT: selectedQuestionType === 'SS' || selectedQuestionType === 'MS'
        })
    }, [selectedQuestionType]);

    useEffect(() => {
        // 变为单选题，只保留第一个正确答案
        if (QType.SS) {
            setOptions((prev) => {
                const correctCount = prev.filter((o) => o.isCorrect).length;
                if (correctCount <= 1) return prev;
                let found = false;
                return prev.map((o) => {
                    if (o.isCorrect && !found) {
                        found = true;
                        return o;
                    }
                    return { ...o, isCorrect: false };
                });
            });
        }
        if (QType.OPT) {
            setEvalMode("OBJ"); // 选择题只能是客观题
            setFillCount(0);    // 选择题的填空数量为 0
        }
        if (QType.FI) {
            const matches = question.match(/_{4,}/g);
            const n = matches ? matches.length : 0;
            setFillCount(n);
        }
        if (QType.WR) {
            setFillCount(1);    // 作文题的填空数量为1
        }
    }, [QType]);

    useEffect(() => {
        if (QType.FI) {
            const matches = question.match(/_{4,}/g);
            const n = matches ? matches.length : 0;
            setFillCount(n);
        } else if (QType.WR) {
            setFillCount(1);
        } else {
            setFillCount(0);
        }
    }, [question]);

    useEffect(() => {
        const func = async () => {
            if (qid === "##") { setQid(`#${questionCount}`) }
            const r = await api.fetch_prevnext_qid(user, selectedQuiz, qid);
            if (r.success === true && r.status === "found") {
                if (!qid.isValidGuid()) {
                    setQid(r.target.id)
                    return
                }
                setQnum(r.target.line)
                await fetchQuestion(user, selectedQuiz, qid)
            }
        }
        if (qid.match(/^#\d+$/)) {
            const timer = setTimeout(() => func(), 1500);
            return () => clearTimeout(timer);
        }
        if (qid.isValidGuid() || qid.isValidGuid(5) || qid === "##") func()
    }, [qid])

    return (
        <div className={tw.container}>

            <AlertBanner alert={alertState} onClose={hideAlert} className={cn(alertState.visible ? "mb-4" : "")} />

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">

                <QuizEditorTitle
                    quiz={selectedQuiz}
                    questionIdx={qnum}
                    questionCount={questionCount}
                    objQuestionCount={objQuestionCount}
                    subQuestionCount={subQuestionCount}
                    groupCount={0} // {listGroup?.length}
                    groupRefCount={0} // {listGroupRef?.length}
                />

                {isQuizReady && (<div>

                    <QuizEditor_Search
                        user={user}
                        quiz={selectedQuiz}
                        qid={qid}
                        setQid={setQid}
                        setQnum={setQnum}
                        onQuestionDelOk={async (msg) => {
                            resetForm();
                            showAlert(msg, "success");
                            updateQACount();
                        }}
                        onQuestionDelFail={(msg) => { resetForm(); showAlert(msg); }}
                        sig_submit={submittingTm}
                    />

                    <QuizEditor_Skills
                        user={user}
                        quiz={selectedQuiz}
                        skills={skills}
                        setSkills={setSkills}
                        onSkillNewFail={(msg) => { showAlert(msg, "warning") }}
                        sig_submit={submittingTm}
                    />

                    <QuizEditor_Group
                        user={user}
                        quiz={selectedQuiz}
                        group={group}
                        setGroup={setGroup}
                        onGroupNewOk={(msg) => { showAlert(msg, "success") }}
                        onGroupDelOk={(msg) => { showAlert(msg, "success") }}
                        onGroupNewFail={(msg) => { showAlert(msg, "warning") }}
                        onGroupDelFail={(msg) => { showAlert(msg, "warning") }}
                        onGroupDelFatal={(msg) => { showAlert(msg) }}
                        sig_submit={submittingTm}
                    />

                    <QuizEditor_QType
                        selectedQuestionType={selectedQuestionType}
                        setSelectedQuestionType={setSelectedQuestionType}
                        setEvalMode={setEvalMode}
                        sig_submit={submittingTm}
                    />

                    <QuizEditor_Question
                        keepQuestion={keepQuestion}
                        question={question}
                        setKeepQuestion={setKeepQuestion}
                        setQuestion={setQuestion}
                        QType={QType}
                        evalMode={evalMode}
                        setEvalMode={setEvalMode}
                        sig_submit={submittingTm}
                    />

                    <QuizEditor_Options
                        QType={QType}
                        options={options}
                        setOptions={setOptions}
                        fillCount={fillCount}
                        keepOptions={keepOptions}
                        setKeepOptions={setKeepOptions}
                        sig_OptCountFromFetch={optCountFromFetch}
                    />

                    <div className="flex items-center mt-1">
                        <div className={cn(tw.buttonRow, "ml-auto")}>
                            <button className={cn(tw.button, tw.primaryButton)} onClick={handleSubmit} disabled={submitting}>
                                {submitting ? "提交中..." : "提交"}
                            </button>
                            <button className={cn(tw.button, tw.secondaryButton)} onClick={resetForm} disabled={submitting}>
                                清空
                            </button>
                        </div>
                    </div>

                </div>)}
            </div>
        </div>
    );
}