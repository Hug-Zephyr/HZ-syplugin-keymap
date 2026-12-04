import { Plugin, showMessage } from "siyuan";
import "./index.scss";

/**
 * script.json 中的一条命令配置。
 * script 与 file 二者取其一：file 指向 storage 目录下的外部脚本文件。
 */
interface IScriptConf {
    langKey: string;
    script?: string;
    file?: string;
}

const SCRIPT_FILE = "script.json";

export default class KeymapPlugin extends Plugin {
    private scriptConfs: IScriptConf[] = [];

    async onload() {
        await this.loadCommands();
        this.registerCommands();
    }

    private async loadCommands() {
        const confs: IScriptConf[] = (await this.loadData(SCRIPT_FILE)) || [];

        if (confs.length === 0) {
            await this.saveData(SCRIPT_FILE, [
                {
                    langKey: "hello world",
                    script: "console.log('hello world')",
                },
            ]);
            this.scriptConfs = [];
            return;
        }

        for (const conf of confs) {
            if (conf.file) {
                conf.script = await this.loadData(conf.file);
            }
        }

        this.scriptConfs = confs.filter((conf) => {
            if (!conf.script) {
                console.log("[keymap] 读取失败, 跳过", conf);
                return false;
            }
            return true;
        });
    }

    private registerCommands() {
        for (const conf of this.scriptConfs) {
            this.addCommand({
                langKey: conf.langKey,
                hotkey: "",
                callback: () => {
                    try {
                        new Function(conf.script)();
                    } catch (e) {
                        console.error("[keymap] 脚本执行失败", conf.langKey, e);
                        showMessage(`快捷键「${conf.langKey}」执行失败: ${e}`);
                    }
                },
            });
        }
    }
}
