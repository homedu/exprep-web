import { useState, useEffect, useMemo } from "react";
import "../../utils/util_str.js";
import { getNatsConnection } from "../../net/natsClient.js";
import {
    check_user,
    count_qa,
    delete_group_ref,
    delete_question,
    delete_quiz,
    fetch_group_ref,
    fetch_prevnext_qid,
    fetch_question,
    fetch_question_note,
    fetch_rate_on_question,
    fetch_quiz,
    list_group,
    list_group_ref,
    list_quiz,
    list_skill,
    make_quiz,
    new_quiz,
    rate_question,
    record_answer,
    save_group_ref,
    save_question_note,
    fetch_question_prompt,
    save_question_prompt,
} from "../../net/handlers.js";

export function useNet() {
    const [status, setStatus] = useState("连接中...");
    const [loading, setLoading] = useState(true);
    const [connError, setConnError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function initNats() {
            try {
                const nc = await getNatsConnection();
                if (cancelled) return;
                setStatus("已连接 NATS");
                setConnError(null);
                setLoading(false);

                (async () => {
                    try {
                        for await (const statusEvent of nc.status()) {
                            if (cancelled) break;
                            setStatus(`连接状态: ${statusEvent.type}`);
                            if (statusEvent.type === "disconnect" || statusEvent.type === "error") {
                                setLoading(true);
                            }
                            if (statusEvent.type === "reconnect") {
                                setLoading(false);
                                setConnError(null);
                            }
                        }
                    } catch (err) {
                        if (!cancelled) {
                            setStatus("连接监听中断");
                            setConnError(err);
                            setLoading(true);
                        }
                    }
                })();
            } catch (err) {
                if (!cancelled) {
                    setStatus("连接失败");
                    setConnError(err);
                    setLoading(false);
                }
            }
        }

        initNats();

        return () => {
            cancelled = true;
            // 注意：连接是单例，组件卸载不代表要关闭连接 —— 别的组件可能还在用。
            // 只有在确定整个应用退出 / 彻底离开该功能模块时才调用 closeNats()。
            // closeNats();
        };
    }, []);

    const api = useMemo(() => {
        const netAPIs = {
            check_user,
            list_quiz,
            count_qa,
            fetch_question,
            delete_question,
            rate_question,
            fetch_rate_on_question,
            fetch_prevnext_qid,
            fetch_quiz,
            record_answer,
            make_quiz,
            new_quiz,
            delete_quiz,
            save_group_ref,
            fetch_group_ref,
            list_group,
            list_group_ref,
            list_skill,
            delete_group_ref,
            fetch_question_note,
            save_question_note,
            fetch_question_prompt,
            save_question_prompt,
        };
        return Object.fromEntries(
            Object.entries(netAPIs).map(([key, fn]) => [
                key,
                async (...args) => {
                    setLoading(true);
                    try {
                        return await fn(...args);
                    } finally {
                        setLoading(false);
                    }
                },
            ])
        );
    }, []);
    return { status, loading, connError, api };
}

if (import.meta.hot) {
    import.meta.hot.accept();
    import.meta.hot.dispose(() => {
        console.log("Cleaning up useNet...");
    });
}