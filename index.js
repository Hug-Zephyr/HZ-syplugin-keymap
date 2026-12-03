const { Plugin } = require("siyuan");

// copy from siyuan
const sendGlobalShortcut = (app) => {
  const hotkeys = [window.siyuan.config.keymap.general.toggleWin.custom];
  app.plugins.forEach(plugin => {
      plugin.commands.forEach(command => {
          if (command.globalCallback) {
              hotkeys.push(command.customHotkey);
          }
      });
  });
  ipcRenderer.send(Constants.SIYUAN_HOTKEY, {
      languages: window.siyuan.languages["_trayMenu"],
      hotkeys
  });
};

/// END

module.exports = class KeymapPlugin extends Plugin {
  onload() {
    this.addScript();
  }

  async addScript() {
    const arr = (await this.loadData("script.json")) || [];
    const keys = [];
    if (arr.length === 0) {
      await this.saveData("script.json", [
        {
          langKey: "hello world",
          script: "console.log('hello world')",
        },
      ]);
      return;
    }
    // 在遍历之前，读取对应文件内容
    for (const conf of arr) {
      if (conf.file) {
        conf.script = await this.loadData(conf.file);
      }
      if (!conf.script || "" == conf.script) {
        conf.fail_flag = true;
        console.log("读取失败, 跳过", conf);
      }
    }
    arr.forEach((conf) => {
      if (conf.fail_flag) {
        console.log("跳过", conf);
        return;
      }
      keys.push(conf.langKey);
      this.addCommand({
        langKey: conf.langKey,
        hotkey: conf.hotkey || '',
        callback: () => {
          eval(conf.script);
        },
      });
    });
    let shouldUpdate = false;
    for (const key of keys) {
      if (!this.i18n[key]) {
        shouldUpdate = true;
      }
    }
    if (!shouldUpdate) {
      return;
    }
    const formData = new FormData();
    formData.append(
      "path",
      `/data/plugins/${this.name}/i18n/${window.siyuan.config.lang}.json`
    );
    formData.append("isDir", "false");
    const content = JSON.stringify(
      [...new Set(keys)].reduce((obj, item) => {
        obj[item] = item;
        return obj;
      }, { ...this.i18n })
    );
    const file = new File(
      [
        new Blob([content], {
          type: "application/json",
        }),
      ],
      `${window.siyuan.config.lang}.json`
    );
    formData.append("file", file);
    fetch("/api/file/putFile", {
      method: "POST",
      body: formData,
    }).then((res) => {
      if (res.ok) {
        window.location.reload();
      }
    });
  }

  changeKeyMap() {
    window.siyuan.config.keymap = data;
    fetch("/api/setting/setKeymap", {
        body: JSON.stringify(data),
        method: 'POST'
    }, () => {
        sendGlobalShortcut(app);
    });
  }
};
