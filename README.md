# 小信 21 天打卡

> xk21 0.1.2 · HydroOJ 插件

新版自研插件：小信初赛 21 天打卡（厦门市小学生计算机竞赛 C++）。与 `csp21` 同一套机制，存档键是 `localStorage['xk21_progress_v2']`，比 CSP 那份多一个 `ck`（每日打卡清单的勾选状态，21 天共 680 个判分单元）。页面零外链、完全自包含，体积 1.5 MB。

## 演示视频

> [观看中文配音介绍视频](https://github.com/robinchen12/hydro-addon-xk21/releases/tag/video)（1280×720，约 1 分钟）

## 功能

- 小信初赛 21 天打卡（厦门市小学生计算机竞赛 C++）
- 与 `csp21` 同一套机制，存档键是 `localStorage['xk21_progress_v2']`，比 CSP 那份多一个 `ck`（每日打卡清单的勾选状态，21 天共 680 个判分单元）
- 页面零外链、完全自包含，体积 1.5 MB

## 路由

`/xk21`、`/xk21/api/progress`；顶部菜单「小信21天打卡」

## 安装

```bash
# 1. 放进 Hydro 的 addons 目录
git clone https://github.com/robinchen12/hydro-addon-xk21.git /root/.hydro/addons/xk21

# 2. 登记到 /root/.hydro/addon.json 的 addons 数组
#    形如 "/root/.hydro/addons/xk21"

# 3. 重启
pm2 restart hydrooj
```

## 配置

安装后在「控制面板 → 系统设置」中搜索 `xk21` 对应的配置项。部分插件需要先安装同站点的其他插件（如宠物/课程依赖硬币系统），请按「功能」一节说明准备。

## 兼容

- HydroOJ 5.x Community
- Node.js 18+

## License

MIT，详见 [LICENSE](./LICENSE)
