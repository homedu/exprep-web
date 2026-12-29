import NS from "../config/nats-sub.json";
import { hasProperty } from "../utils/utils.js";
import "../utils/util_arr.js";
import "../utils/util_str.js";
import * as DefErr from "./defErr.js";
import {
    describeErrorN,
    getNatsConnection,
    reqNATS,
    closeNats,
    NatsConnectError,
    NatsNotConnectedError,
    NatsRequestTimeoutError,
    NatsNoRespondersError,
    NatsRequestFailedError,
    NatsResponseParseError,
} from "./natsClient.js";
import {
    fetchFile,
    FetchFileInvalidPathError,
    FetchFileTimeoutError,
    FetchFileNetworkError,
    FetchFileNotFoundError,
    FetchFileHttpError,
    FetchFileReadError,
    describeErrorF,
} from "./fetchClient.js";

// 把两个 client 抛出的分类错误翻译成人可读的中文提示，用于 message / UI 展示
function describeError(err) {
    const errN = describeErrorN(err);
    const errF = describeErrorF(err);
    return errN ? errN : (errF ? errF : err?.message ?? String(err))
}

export const check_user = async (user) => {
    const payload = user;
    try {
        const result = await reqNATS(NS.USER_CHECK, payload, { timeout: 10000 });
        if (Array.isArray(result)) return result
        if (result == true || result == false) return JSON.parse(result);
        throw new NatsResponseParseError("返回格式错误", JSON.stringify(result));
    } catch (err) {
        throw new DefErr.UserCheckError(
            `查询用户/列表失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await check_user("*USER-LIST*"))
// console.log(await check_user("qmiao"))

///////////////////////////////////////////////////////////////////////////////////

export const list_quiz = async (user) => {
    const payload = user;
    try {
        if (!payload) return [];
        const result = await reqNATS(NS.QUIZ_LIST, payload, { timeout: 10000 });
        if (Array.isArray(result)) return result;
        throw new NatsResponseParseError("返回非数组,格式错误", JSON.stringify(result));
    } catch (err) {
        throw new DefErr.QuizListError(
            `获取题目列表失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await list_quiz("haolin"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_question = async (user, quiz, qid) => {
    const payload = { user, quiz, qid };
    try {
        return await reqNATS(NS.QUESTION_FETCH, payload, { timeout: 10000 });
    } catch (err) {
        throw new DefErr.QuestionSearchError(
            `搜索题目失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await fetch_question("qmiao", "AZ-900", "53ee6d5b-a294-4e85-b59a-1469928cd6e4"))

///////////////////////////////////////////////////////////////////////////////////

export const delete_question = async (user, quiz, qid) => {
    const payload = { user, quiz, qid };
    try {
        return await reqNATS(NS.QUESTION_DELETE, payload, { timeout: 10000 });
    } catch (err) {
        throw new DefErr.QuestionDeleteError(
            `题目删除失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await delete_question("qmiao", "AZ-900", "53ee6d5b-a294-4e85-b59a-1469928cd6e5"))

///////////////////////////////////////////////////////////////////////////////////

export const rate_question = async (user, quiz, qid, rating, evalMode) => {
    const payload = { user, quiz, qid, rating, evalMode };
    try {
        return await reqNATS(NS.QUESTION_RATE, payload, { timeout: 10000 });
    } catch (err) {
        throw new DefErr.QuestionRateError(
            `题目权重标注失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await rate_question("qmiao", "AZ-900", "53ee6d5b-a294-4e85-b59a-1469928cd6e4", 3, "SUB"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_rate_on_question = async (user, quiz, qid = 0) => {
    const subject = qid == 0 ? NS.QUESTIONS_RATE_FETCH : NS.QUESTION_RATE_FETCH;
    const payload = qid == 0 ? { user, quiz } : { user, quiz, qid };
    try {
        return await reqNATS(subject, payload, { timeout: 10000 });
    } catch (err) {
        throw new DefErr.QuestionRateFetchError(
            `获取题目重要度失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await fetch_rate_on_question("qmiao", "AZ-900", "53ee6d5b-a294-4e85-b59a-1469928cd6e4"))
// console.log(await fetch_rate_on_question("qmiao", "AZ-900"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_prevnext_qid = async (user, quiz, qid) => {
    const payload = { user, quiz, qid };
    try {
        return await reqNATS(NS.QID_PREVNEXT, payload, { timeout: 10000 });
    } catch (err) {
        throw new DefErr.QuestionPrevNextError(
            `获取前置、后置题目ID失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await fetch_prevnext_qid("qmiao", "AZ-900", "53ee6d5b-a294-4e85-b59a-1469928cd6e4"))

///////////////////////////////////////////////////////////////////////////////////

export const count_qa = async (user, quiz, count_type = "raw") => {
    const payload = { user, quiz };
    try {
        const result = await reqNATS(NS.QA_COUNT, payload, { timeout: 10000 });
        if (quiz === "*ALL*") {
            return result;
        }
        if (count_type === "raw") {
            return result?.[quiz];
        }
        if (result && !hasProperty(result[quiz], count_type)) {
            throw new NatsResponseParseError(
                `Invalid field '${count_type}', cannot be found in response JSON`,
                JSON.stringify(result?.[quiz])
            );
        };
        return result[quiz][count_type];
    } catch (err) {
        throw new DefErr.QACountError(
            `获取考题记录失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await count_qa("qmiao", "*ALL*"))
// console.log(await count_qa("qmiao", "AZ-900"))
// console.log(await count_qa("qmiao", "AZ-900", "question_obj_count"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_quiz = async (user, quiz, count) => {
    const payload = { user, quiz, count };
    let path = "";

    // 1) 通过 NATS 请求获取文件路径
    try {
        const result = await reqNATS(NS.QUIZ_FETCH, payload, { timeout: 10000 });
        if (result === null || !result.path) {
            // 请求成功但响应内容不符合预期，也算作一种"响应格式错误"
            throw new NatsResponseParseError(
                "响应中缺少 path 字段",
                JSON.stringify(result)
            );
        }
        path = result.path;
    } catch (err) {
        throw new DefErr.QuizFetchError(
            `获取题目路径失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }

    console.log("-->", path)

    // 2) 用拿到的 path 去 Caddy 拉取实际文件内容
    try {
        return await fetchFile(path);
    } catch (err) {
        throw new DefErr.QuizFetchError(
            `拉取题目文件失败: ${describeError(err)}`,
            "fetch",
            { cause: err }
        );
    }
}

// console.log(await fetch_quiz("qmiao", "AZ-900", "2"))

///////////////////////////////////////////////////////////////////////////////////

export const record_answer = async (user, quiz, ids_correct, ids_incorrect, ids_blank) => {
    const payload = {
        user,
        quiz,
        correct: ids_correct,
        incorrect: ids_incorrect,
        blank: ids_blank,
    };
    try {
        const result = await reqNATS(NS.ANS_REC, payload, { timeout: 10000 });
        if (result === null || !result.status) {
            // 请求成功但响应内容不符合预期，也算作一种"响应格式错误"
            throw new NatsResponseParseError(
                "响应中缺少 status 字段",
                JSON.stringify(result)
            );
        }
        return result;
    } catch (err) {
        throw new DefErr.AnswerRecordError(
            `记录答题结果失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// r = await record_answer("qmiao", "AZ-900",
//     ["a8dce777-37a1-417a-b5f3-3c283e12c102"],
//     ["008b9620-7ac7-4b17-9a4f-3e178c6a0c08", "008b9620-7ac7-4b17-9a4f-3e178c6a0c18"],
//     ["53ee6d5b-a294-4e85-b59a-1469928cd6e4"]
// )
// console.log(r)

///////////////////////////////////////////////////////////////////////////////////

export const new_quiz = async (user, quiz) => {
    const payload = { user, quiz }
    try {
        const result = await reqNATS(NS.QUIZ_NEW, payload, { timeout: 10000 });
        if (result === null || !result.status) {
            throw new NatsResponseParseError(
                "响应中缺少 status 字段",
                JSON.stringify(result)
            );
        }
        return result.status;
    } catch (err) {
        throw new DefErr.QuizNewError(
            `新建题库失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await new_quiz("qmiao", "AZ-800"))

///////////////////////////////////////////////////////////////////////////////////

export const delete_quiz = async (user, quiz) => {
    const payload = { user, quiz }
    try {
        const result = await reqNATS(NS.QUIZ_DELETE, payload, { timeout: 10000 });
        if (result === null || !result.status) {
            throw new NatsResponseParseError(
                "响应中缺少 status 字段",
                JSON.stringify(result)
            );
        }
        return result.status;
    } catch (err) {
        throw new DefErr.QuizDeleteError(
            `删除题库失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await delete_quiz("qmiao", "AZ-700"))

///////////////////////////////////////////////////////////////////////////////////

export const make_quiz = async (user, quiz, qid, type, group, question, options, answers, skills, question_field_type, eval_mode) => {
    if (!qid.isValidGuid()) {
        qid = "";               // backend will make an id for empty qid
    }
    if (!Array.isArray(options)) {
        throw new DefErr.QuizMakeError("选项必须是数组", "validate");
    }
    if (!Array.isArray(answers)) {
        throw new DefErr.QuizMakeError("答案必须是数组", "validate");
    }
    if (!Array.isArray(skills)) {
        throw new DefErr.QuizMakeError("技能必须是数组", "validate");
    }
    const payload = {
        user,
        quiz,
        question_id: qid,
        question_type: type,
        group,
        question: question.toLiteral(),
        options,
        answers,
        skills,
        question_field_type,
        eval_mode
    };
    try {
        const result = await reqNATS(NS.QUIZ_MAKE, payload, { timeout: 10000 });
        if (result === null || !result.status) {
            throw new NatsResponseParseError(
                "响应中缺少 status 字段",
                JSON.stringify(result)
            );
        }
        return result.question_id;
    } catch (err) {
        throw new DefErr.QuizMakeError(
            `上传题目失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// r = await make_quiz("qmiao", "AZ-800", "", "SS", "A-GRP",
//     "question1", ["OPT-1", "OPT-2", "OPT-33"], ["OPT-3"],
//     ["S1", "S2"], "TXT", "OBJ")
// console.log(r)

///////////////////////////////////////////////////////////////////////////////////

export const fetch_group_ref = async (user, quiz, group, ...other_groups) => {
    const subject = other_groups.length ? NS.GROUPS_REF_FETCH : NS.GROUP_REF_FETCH;
    const payload = other_groups.length ? { user, quiz, groups: [group, ...other_groups] } : { user, quiz, group }
    try {
        const result = await reqNATS(subject, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'content')) {
            throw new NatsResponseParseError(
                "响应中缺少 status 或 content 字段",
                JSON.stringify(result)
            );
        }
        return result.content; // both subjects have .content
    } catch (err) {
        throw new DefErr.GroupRefFetchError(
            `组引用内容获取失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await fetch_group_ref("qmiao", "AZ-900", "GROUP", "GTEST"))

///////////////////////////////////////////////////////////////////////////////////

export const delete_group_ref = async (user, quiz, group) => {
    const payload = { user, quiz, group };
    try {
        const result = await reqNATS(NS.GROUP_REF_DELETE, payload, { timeout: 10000 });
        if (result === null || !result.status) {
            throw new NatsResponseParseError(
                "响应中缺少 status 字段",
                JSON.stringify(result)
            );
        }
        return result;
    } catch (err) {
        throw new DefErr.GroupRefDeleteError(
            `组引用内容删除失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await delete_group_ref("qmiao", "AZ-900", "sdw"))

///////////////////////////////////////////////////////////////////////////////////

export const save_group_ref = async (user, quiz, group, content) => {
    const payload = {
        user, quiz, group,
        content: content.toLiteral(),
    };
    try {
        const result = await reqNATS(NS.GROUP_REF_SAVE, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'path')) {
            throw new NatsResponseParseError(
                "响应中缺少 status 或 path 字段",
                JSON.stringify(result)
            );
        }
        return result.path;
    } catch (err) {
        throw new DefErr.GroupRefSaveError(
            `组引用内容上传失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await save_group_ref("qmiao", "AZ-900", "sdw", "<p>LSDJOIE</p>"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_question_note = async (user, quiz, qid) => {
    const payload = { user, quiz, qid };
    try {
        const result = await reqNATS(NS.QUESTION_NOTE_FETCH, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'note')) {
            throw new NatsResponseParseError(
                "响应中缺少 status 或 note 字段",
                JSON.stringify(result)
            );
        }
        return result.note; // both subjects have .content
    } catch (err) {
        throw new DefErr.QuestionNoteFetchError(
            `题笔记获取失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await fetch_question_note("qmiao", "AZ-900", "a8dce777-37a1-417a-b5f3-3c283e12c102"))

///////////////////////////////////////////////////////////////////////////////////

export const save_question_note = async (user, quiz, qid, note) => {
    const payload = {
        user, quiz, qid,
        note: note.toLiteral(),
    }
    try {
        const result = await reqNATS(NS.QUESTION_NOTE_SAVE, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'path')) {
            throw new NatsResponseParseError(
                "响应中缺少 status 或 path 字段",
                JSON.stringify(result)
            );
        }
        return result.path;
    } catch (err) {
        throw new DefErr.QuestionNoteSaveError(
            `题笔记上传失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await save_question_note("qmiao", "AZ-900", "c29cd93e-d4b0-433f-8de5-7b587c17b9bd", "NOTE-TEST-122"))

///////////////////////////////////////////////////////////////////////////////////

export const list_group = async (user, quiz) => {
    const payload = { user, quiz }
    try {
        const result = await reqNATS(NS.GROUP_LIST, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'groups')) {
            throw new NatsResponseParseError(
                "响应中缺少 status 或 groups 字段",
                JSON.stringify(result)
            );
        }
        return result.groups;
    } catch (err) {
        throw new DefErr.GroupListError(
            `获取组列表失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await list_group("qmiao", "AZ-900"))

///////////////////////////////////////////////////////////////////////////////////

export const list_group_ref = async (user, quiz) => {
    const payload = { user, quiz }
    try {
        const result = await reqNATS(NS.GROUP_REF_LIST, payload, { timeout: 10000 });
        if (!Array.isArray(result)) {
            throw new NatsResponseParseError(
                "应返回数组",
                JSON.stringify(result)
            );
        }
        return result;
    } catch (err) {
        throw new DefErr.GroupRefListError(
            `获取组引用列表失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await list_group_ref("qmiao", "AZ-800"))

///////////////////////////////////////////////////////////////////////////////////

export const list_skill = async (user, quiz) => {
    const payload = { user, quiz }
    try {
        const result = await reqNATS(NS.SKILL_LIST, payload, { timeout: 10000 });
        if (result === null || !result.status || !Object.hasOwn(result, 'skills')) {
            throw new NatsResponseParseError("响应中缺少 status 或 skills 字段", JSON.stringify(result));
        }
        if (!Array.isArray(result.skills)) throw new NatsResponseParseError("返回格式错误", JSON.stringify(result));
        return result.skills.decodeUnicodeEscapes()
    } catch (err) {
        throw new DefErr.SkillListError(
            `获取技能列表失败: ${describeError(err)}`,
            "request",
            { cause: err }
        );
    }
}

// console.log(await list_skill("qmiao", "AZ-900"))

///////////////////////////////////////////////////////////////////////////////////

export const fetch_question_prompt = async (user, quiz, qid) => {
    return "TODO:"
}

///////////////////////////////////////////////////////////////////////////////////

export const save_question_prompt = async (user, quiz, qid) => {
    return "TODO:"
}

///////////////////////////////////////////////////////////////////////////////////

// await closeNats();
