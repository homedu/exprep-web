import { useState } from "react";
import { showSimpleInputModal } from "../../utils/ShowSimpleInputModal.jsx";
import { showConfirmModal } from "../../utils/ShowConfirmModal.jsx";

export default function SettingPage_Prompt() {

    const [quiz, setQuiz] = useState("");
    const [questionType, setQuestionType] = useState("");
    const [evalMode, setEvalMode] = useState("");

    // 提示词列表
    const [prompts, setPrompts] = useState([]);

    // 当前选中的提示词 ID
    const [selectedId, setSelectedId] = useState("");

    // 新建提示词
    const handleCreate = async () => {
        const name = await showSimpleInputModal({ title: "输入新提示词名称", label: "" });
        if (!name?.trim()) return;
        const newPrompt = {
            id: crypto.randomUUID(),
            name: name.trim(),
            content: "",
        };
        setPrompts(prev => [...prev, newPrompt]);
        setSelectedId(newPrompt.id);
    };

    // 删除当前提示词
    const handleDelete = async () => {
        if (!selectedId) return;
        const current = prompts.find(item => item.id === selectedId);
        if (!current) return;
        if (await showConfirmModal({ title: "确定删除当前提示词吗？", text: `${current.name}` })) {
            const newPrompts = prompts.filter(item => item.id !== selectedId);
            setPrompts(newPrompts);
            setSelectedId(newPrompts[0]?.id ?? "");
        }
    };

    // 更新当前提示词内容
    const handleContentChange = (value) => {
        setPrompts(prev => prev.map(item => item.id === selectedId ? { ...item, content: value } : item));
    };

    // 清空当前提示词内容
    const handleClear = () => {
        handleContentChange("");
    };

    // 提交到后端
    const handleSubmit = async () => {
        const current = prompts.find(
            item => item.id === selectedId
        );

        if (!current) return;

        const data = {
            quiz,
            questionType,
            evalMode,
            prompt: current,
        };

        // TODO: 在这里编写提交到后端的代码
        // 例如：
        //
        // await fetch("/api/prompts", {
        //     method: "POST",
        //     headers: {
        //         "Content-Type": "application/json",
        //     },
        //     body: JSON.stringify(current),
        // });

        console.log("提交提示词：", current);
    };

    // 当前选中的提示词
    const selectedPrompt = prompts.find(
        item => item.id === selectedId
    );

    return (
        <div className="w-full max-w-4xl mx-auto p-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">

                {/* 标题 */}
                <h1 className="text-xl font-semibold text-gray-800 mb-6"> 提示词设置 </h1>

                {/* 三个关联选择框 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

                    <div className="flex items-center gap-2">
                        <label htmlFor="quiz" className="text-sm font-medium text-gray-700 whitespace-nowrap" > Quiz: </label>
                        <select
                            id="quiz"
                            value={quiz}
                            onChange={(e) => setQuiz(e.target.value)}
                            className="flex-1 min-w-0 h-10 px-3 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">请选择</option>
                            <option value="A">选项 A</option>
                            <option value="B">选项 B</option>
                            <option value="C">选项 C</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <label htmlFor="questionType" className="text-sm font-medium text-gray-700 whitespace-nowrap" > QuestionType: </label>
                        <select
                            id="questionType"
                            value={questionType}
                            onChange={(e) => setQuestionType(e.target.value)}
                            className="flex-1 min-w-0 h-10 px-3 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">请选择</option>
                            <option value="SS">单选</option>
                            <option value="MS">多选</option>
                            <option value="FI">填空</option>
                            <option value="WR">写作</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <label htmlFor="evalMode" className="text-sm font-medium text-gray-700 whitespace-nowrap" > Evaluate:</label>
                        <select
                            id="evalMode"
                            value={evalMode}
                            onChange={(e) => setEvalMode(e.target.value)}
                            className="flex-1 min-w-0 h-10 px-3 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">请选择</option>
                            <option value="OBJ">客观题</option>
                            <option value="SUB">主观题</option>
                        </select>
                    </div>

                </div>

                {/* 选择、新建、删除 */}
                <div className="flex items-center gap-3 mb-5">
                    <select
                        value={selectedId}
                        onChange={(e) => setSelectedId(e.target.value)}
                        className="flex-1 min-w-0 h-10 px-3 border border-gray-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="" disabled> 请选择提示词 </option>
                        {prompts.map(item => (<option key={item.id} value={item.id}> {item.name} </option>))}
                    </select>
                    <button
                        type="button"
                        onClick={handleCreate}
                        className="h-10 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 whitespace-nowrap"
                    >
                        新建
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={!selectedId}
                        className="h-10 px-4 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                        删除
                    </button>
                </div>

                {/* 多行文本编辑框 */}
                <textarea
                    value={selectedPrompt?.content ?? ""}
                    onChange={(e) => handleContentChange(e.target.value)}
                    disabled={!selectedPrompt}
                    placeholder={selectedPrompt ? "请输入提示词内容..." : "请先新建或选择一个提示词"}
                    className="w-full h-80 p-4 border border-gray-300 rounded-lg resize-y outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
                />

                {/* 底部按钮 */}
                <div className="flex justify-end gap-3 mt-5">
                    <button
                        type="button"
                        onClick={handleClear}
                        disabled={!selectedPrompt}
                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        清空
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!selectedPrompt}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        提交
                    </button>

                </div>
            </div>
        </div>
    );
}