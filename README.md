# 香港科技大学 CSE 研究脉络拓扑图

[打开图谱](https://clzzzz5777.github.io/hkust-cse-research-topology/) · [直接进入浅色全景](https://clzzzz5777.github.io/hkust-cse-research-topology/#topology) · [3D 星图](https://clzzzz5777.github.io/hkust-cse-research-topology/#atlas) · [资料管理](https://clzzzz5777.github.io/hkust-cse-research-topology/#manage)

![浅色研究全景](screenshots/topology.jpg)

## 从方向查到资料

首次打开首页，三维研究星图播放约 3 秒，随后进入浅色全景。可直接进入全景或留在 3D 星图。系统开启减少动态效果时跳过开场。

- 点学科看方向。点「数据库与数据管理」，并排查看教授、项目与成果、相关应用。姓名与项目在同一方向下表示归类。选择 GEM 后，周晓方旁显示「论文作者」。点「关联依据」和「资料来源」可核对角色和论文出处。
- 学科与方向是两级阅读入口。8 个学科和 14 个技术分支为本图归纳，保留资料中原有的 20 个方向。全景的代表条目和位置只用于排版。点加号数字或方向名称看其余条目，点击左上角标题回到全景。
- 桌面全景支持拖动画布、加减号、触控板缩放和适合窗口。手机先显示学科和方向，再按「教授」「项目与成果」「应用场景」切换。3D 星图支持拖动旋转、右键平移、滚轮与双指操作，可演示、复位和导出当前图像。
- 用搜索框或 ⌘ K / Ctrl K 定位中文、英文、课题或技术关键词。教授名录和项目与成果页单独保留筛选条件。选择学生团队项目可找到 AeroRelief，学生团队科研与评测工具可找到 Toolathlon。
- 覆盖以 [HKUST-CSE 研究脉络](https://yehongxu1.github.io/hkust-cse-research-atlas/) 和交接资料为限，含关联院系。原始 52 位人员、36 组课题与成果中，学生团队项目、企业线索、研究课题、工具和论文按材料标识。公开成果、联系方式、基金储备和投资状态各自核对。

[数据库方向](screenshots/database.jpg) · [论文来源](screenshots/source.jpg) · [学生项目](screenshots/aero.jpg) · [手机全景](screenshots/mobile.jpg) · [旋转后视角](screenshots/rotation.jpg)

## 日常补录

1. 「资料管理」中选「添加教授」或「添加项目」。先选主方向，按需补其他方向。企业、论文、学生项目分别选择对应类型。
2. 对关联人填写其具体角色和资料出处。暂时缺少来源的独立记录可先保存为待核验。个人核验状态由录入人维护。
3. 保存后会刷新，点名称进入图谱。本机补录可搜索、编辑及删除，删除时同步清除相应关联。公开基础条目只读。
4. 本机补录保存在当前浏览器、当前站点的 localStorage 中，清除站点数据会丢失。定期导出 JSON 备份。换浏览器或换设备时打开资料管理并导入备份，先查看待合并数量再确认。遇到同名或版本冲突时保留现有记录。
5. 发布站点只包含公开基线与页面代码。本机录入不会自动发布。导出文件含个人补录信息，分享前请核对内容。公开版和离线版分开保存。

![资料管理](screenshots/manage.jpg)

## 运行与更新

可直接双击 [离线单页](downloads/HKUST-CSE-3D.html)，或解压 [完整包](downloads/HKUST-CSE-3D.zip) 后打开包内同名单页。若本地文件存储受限，可在项目根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，再访问 <http://127.0.0.1:8000/>。

公开数据位于 data/，运行 `python3 tools/build_layers.py` 生成 atlas-data.js。taxonomy.js 维护学科映射，orbit-applications.js 维护应用依据。records.js 校验和合并本机补录，atlas-index.js 构建统一检索索引。topology.js、scene.js、directory.js 和 editor.js 分别控制全景、星图、名录及录入。shell.js 维护导航、详情与检索。

更新后运行 `python3 tools/package.py` 重建下载文件。GitHub Pages 从 main 分支根目录发布。数据核对与测试范围见 [QA.txt](QA.txt)。
