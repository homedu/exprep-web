import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { styles as tw } from "../styles.js";
import { arraysEqualUnordered, cn } from "../../../../utils/utils.js";
import { showSimpleInputModal } from "../../utils/ShowSimpleInputModal.jsx";
import { showConfirmModal } from "../../utils/ShowConfirmModal.jsx";
import { useNet } from "../../useNet.js";
import { X } from "lucide-react";

/**
 * 标签容器
 * @param {string[]} skills    标签字符串数组（即 selSkills）
 * @param {(skill: string, index: number) => void} onRemove  点击删除时触发，告知被删除的标签及其下标
 */
function TagContainer({ skills = [], onRemove, className = "" }) {
    return (
        <div
            className={`flex flex-wrap items-center gap-2 min-h-10 p-2 rounded-sm bg-[#FAFAFA] ${className}`}
        >
            {skills.map((skill, index) => (
                <span
                    key={skill}
                    className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 text-sm rounded-full bg-blue-100 text-blue-700"
                >
                    {skill}
                    <button
                        type="button"
                        aria-label={`删除 ${skill}`}
                        onClick={() => onRemove?.(skill, index)}
                        className="flex items-center justify-center w-4 h-4 rounded-full text-blue-500 hover:bg-blue-200 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                        <X size={12} />
                    </button>
                </span>
            ))}
        </div>
    );
}

export function QuizEditor_Skills({
    user = "",
    quiz = "",
    skills = [],
    setSkills = null,
    onSkillNewFail = null,
    sig_submit = 0
}) {

    const { loading, connError, api } = useNet();

    ////////////////////////////////////////////////////////////////////////

    const { data: LIST_SKILL = [], refetch: refetch_ls } = useQuery({
        queryKey: ['LIST_SKILL', user, quiz],
        queryFn: () => api.list_skill(user, quiz),
        staleTime: 0,
        gcTime: 0,
    });

    const [listSkillOpt, setListSkillOpt] = useState([]); // page options ( may add or remove )

    useEffect(() => {
        LIST_SKILL?.length > 0 && setListSkillOpt(LIST_SKILL)
    }, [LIST_SKILL])

    useEffect(() => {
        (async () => {
            if (sig_submit) {
                setSelectedSkills([]) // 提交后清空前端已选择
                await refetch_ls() // 提交后读取后台重新刷新 SKILL_LIST
            }
        })()
    }, [sig_submit])

    ////////////////////////////////////////////////////////////////////////

    const [selSkill, setSelSkill] = useState("");   // current ready to select skill
    const [selectedSkills, setSelectedSkills] = useState([]); // selected skills

    useEffect(() => {
        skills.length > 0 && !arraysEqualUnordered(skills, selectedSkills) && setSelectedSkills(skills) // IN
    }, [skills])

    useEffect(() => {
        !arraysEqualUnordered(skills, selectedSkills) && setSkills?.(selectedSkills) // OUT
    }, [selectedSkills])

    const handleRemove = (skill, index) => {
        // console.log("被删除的标签：", skill, "下标：", index);
        setSelectedSkills((prev) => prev.filter(s => s !== skill));
    };

    return (
        <>
            <div className="shrink-0 flex items-center gap-3 mt-5">

                <label className={cn(tw.label, "font-bold")}>技能</label>

                <select
                    value={selSkill}
                    onChange={(e) => { setSelSkill(e.target.value) }}
                    disabled={connError || loading || !quiz?.trim()}
                    className={cn(tw.input, "w-80 rounded-sm disabled:opacity-50 disabled:cursor-not-allowed")}
                >
                    <option value=''>选择技能类别</option>
                    {listSkillOpt?.filter(s => LIST_SKILL?.includes(s)).sort().map(s => (<option key={s} value={s} className="bg-green-100">{s}</option>))}
                    {listSkillOpt?.filter(s => !LIST_SKILL?.includes(s)).sort().map(s => (<option key={s} value={s} className="bg-blue-100">{s}</option>))}
                </select>

                <button
                    disabled={!quiz?.trim() || !selSkill.trim() || selectedSkills.includes(selSkill)}
                    className={cn(tw.button, tw.primaryButton, "bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed")}
                    onClick={() => {
                        setSelectedSkills((prev) => [...prev, selSkill]) // 提交前的所有选择 !
                        setSelSkill("")
                    }}
                >
                    添加
                </button>

                <button
                    disabled={!quiz?.trim()}
                    className={cn(tw.button, tw.primaryButton, "bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed")}
                    onClick={async () => {
                        let skill = await showSimpleInputModal({ title: "新建技能类别", label: "" });
                        if (!skill) return
                        skill = skill.replace(/[\s-]+/g, '-');
                        if (listSkillOpt?.includes(skill)) { // 前端已经包含，也不可再添加
                            onSkillNewFail?.(`${skill} already in list`);
                            return;
                        }
                        setListSkillOpt([skill, ...listSkillOpt]); // 仅仅前端更改，后端未变
                        setSelSkill(skill)
                    }}
                >
                    新建
                </button>

                <button
                    onClick={
                        async () => {
                            if (await showConfirmModal({ title: "Deleting Skill ?", text: `${selSkill}` })) {
                                setListSkillOpt(prev => prev.filter(item => item !== selSkill))
                            }
                        }
                    }
                    disabled={!quiz?.trim() || !selSkill.trim() || selectedSkills.includes(selSkill) || LIST_SKILL?.includes(selSkill)}
                    className={cn(tw.button, tw.primaryButton, " ml-auto bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed")}
                >
                    删除
                </button>

            </div>
            {selectedSkills.length > 0 && <TagContainer skills={selectedSkills} onRemove={handleRemove} className="mt-2 ml-9" />}
        </>
    )
}