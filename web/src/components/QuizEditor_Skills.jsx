import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import path from "path";
import { styles as tw } from "./styles.js";
import { arraysEqualUnordered, cn, joinUrl } from "../../../utils/utils.js";
import { showSimpleInputModal } from "../utils/ShowSimpleInputModal.jsx";
import { showConfirmModal } from "../utils/ShowConfirmModal.jsx";
import { showWangEditorModal, makeUploadConfig } from "../utils/ShowWangEditorModal.jsx";
import { IP_SVR_UPLOAD } from "../../../config/ip.js";
import { useNatsFetch } from "../useNatsFetch.js";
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
    onSkillSelFail = null,
    sig_submit = 0
}) {

    const { loading, connError,
        list_skill,
    } = useNatsFetch();

    ////////////////////////////////////////////////////////////////////////

    const { data: LIST_SKILL = [], refetch: refetch_ls } = useQuery({
        queryKey: ['LIST_SKILL', user, quiz],
        queryFn: () => list_skill(user, quiz),
        staleTime: 0,
        gcTime: 0,
    });

    const { data: LIST_SKILL_REF = [], refetch: refetch_lsr } = useQuery({
        queryKey: ['LIST_SKILL_REF', user, quiz],
        queryFn: () => null, // list_skill_ref(user, quiz),
        staleTime: 0,
        gcTime: 0,
    });

    const [listSkill, setListSkill] = useState([]); // page options ( may add or remove )
    const [listSkillRef, setListSkillRef] = useState(LIST_SKILL_REF);

    useEffect(() => {
        setListSkill(LIST_SKILL)
        setListSkillRef(LIST_SKILL_REF)
    }, [LIST_SKILL, LIST_SKILL_REF])

    useEffect(() => {
        (async () => {
            sig_submit && await refetch_ls()
            sig_submit && await refetch_lsr()
        })()
    }, [sig_submit])

    ////////////////////////////////////////////////////////////////////////

    const [selSkill, setSelSkill] = useState("");   // current selected skill
    const [selSkills, setSelSkills] = useState([]); // selected skills

    useEffect(() => {
        !arraysEqualUnordered(skills, selSkills) && setSelSkills(skills) // IN
    }, [skills])

    useEffect(() => {
        !arraysEqualUnordered(skills, selSkills) && setSkills?.(selSkills) // OUT
    }, [selSkills])

    const handleRemove = (skill, index) => {
        console.log("被删除的标签：", skill, "下标：", index);
        setSelSkills((prev) => prev.filter((s) => s !== skill));
    };

    return (
        <>
            <div className="shrink-0 flex items-center gap-3 mt-5">

                <label className={cn(tw.label, "font-bold")}>技能</label>

                <select
                    value={selSkill}
                    onChange={(e) => { setSelSkill(e.target.value) }}
                    disabled={connError || loading || !quiz?.trim()}
                    className={cn(tw.input, "w-75 rounded-sm disabled:opacity-50 disabled:cursor-not-allowed")}
                >
                    <option value=''>选择技能类别</option>
                    {LIST_SKILL?.sort().map((s) => (<option key={s} value={s} className="bg-green-100">{s}</option>))}
                    {/* {LIST_GROUP_REF?.filter((g) => !LIST_GROUP.includes(g)).sort().map((g) => (<option key={g} value={g} className="bg-blue-100">{g}</option>))} */}
                    {/* {listGroup?.filter((g) => !LIST_GROUP.includes(g) && !LIST_GROUP_REF.includes(g)).sort().map((g) => (<option key={g} value={g}>{g}</option>))} */}
                </select>

                <button
                    disabled={!quiz?.trim()}
                    className={cn(tw.button, tw.primaryButton, "bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed")}
                    onClick={() => {
                        if (selSkills.includes(selSkill)) {
                            onSkillSelFail(`${selSkill} already exists`)
                        } else {
                            setSelSkills((prev) => [selSkill, ...prev])
                        }
                        setSelSkill("")
                    }}
                >
                    添加
                </button>

                {/* <button
                disabled={!quiz?.trim()}
                className={cn(tw.button, tw.primaryButton, "bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed")}
                onClick={async () => {
                    let grp = await showSimpleInputModal({ title: "新建题目组", label: "" });
                    if (!grp) return
                    grp = grp.replace(/[\s-]+/g, '-');
                    if (listGroup?.includes(grp) || listGroupRef?.includes(grp)) { // 即便前端已经包含，也不可再添加
                        onGroupNewFail?.(`${grp} exists already`);
                        return;
                    }
                    setListGroup([grp, ...listGroup]); // 仅仅前端更改，后端未变
                    setGroup(grp); // Send 'Group' OUT
                }}
            >
                新建
            </button>

            <button onClick={async () => {
                const content = await fetch_group_ref(user, quiz, group)
                const dir_image = path.join(user, quiz, "GC", group, "image");
                const dir_video = path.join(user, quiz, "GC", group, "video");
                const result = await showWangEditorModal({
                    title: group,
                    defaultValue: content,
                    editorConfig: makeUploadConfig(joinUrl(IP_SVR_UPLOAD), { dir_image, dir_video }),
                });
                if (result !== null) {
                    await save_group_ref(user, quiz, group, result.html);
                    await refetch_lg();
                    await refetch_lgr();
                }
            }}
                disabled={!quiz?.trim() || !group.trim()}
                className={cn(tw.button, tw.primaryButton, "bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed")}
            >
                编辑
            </button>

            <button
                onClick={
                    async () => {
                        if (await showConfirmModal({ title: "Deleting Group Reference ?", text: `${group}` })) {
                            if (LIST_GROUP?.includes(group)) {
                                onGroupDelFail?.(`${group} 被引用中, 不能删除`);
                                return;
                            }
                            try {
                                await delete_group_ref(user, quiz, group);
                                await refetch_lg();
                                await refetch_lgr();
                                setGroup(""); // Send 'Group' OUT
                                onGroupDelOk?.(`${group} 删除成功`);
                            } catch (err) {
                                onGroupDelFatal?.(`${group} 删除失败`);
                            }
                        }
                    }
                }
                disabled={!quiz?.trim() || !group.trim()}
                className={cn(tw.button, tw.primaryButton, " ml-auto bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed")}
            >
                删除
            </button> */}

            </div>
            {selSkills.length > 0 && <TagContainer skills={selSkills} onRemove={handleRemove} className="mt-2 ml-9" />}
        </>
    )
}