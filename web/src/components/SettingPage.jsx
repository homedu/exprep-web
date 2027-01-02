import SettingPage_Prompt from "./components/SettingPage_Prompt"

export default function SettingPage({
    user = "",
    selectedSetting = "",
}) {
    const componentMap = {
        prompt_templates: () => {
            return (<SettingPage_Prompt />)
        },
        account: () => {
            return (<></>)
        }
    }
    return componentMap[selectedSetting]?.();
}
