# 香港科技大学 CSE 研究脉络拓扑图

在浏览器中探索研究领域、方向、人员及成果。材料收录 8 个展示领域、20 个研究方向、52 个人员条目和 36 组课题与成果。领域是用于阅读的归类，联系或基金入储状态需要各自的依据。

打开 GitHub Pages 网站后，点「人工智能与多模态 → 计算机视觉 → mSTAR」可查阅论文及作者关系。也可以搜索 GEM，进入数据库与数据管理方向。

![三层交互图谱的全景](screenshots/overview.png)

## 本地使用

下载 [离线版压缩包](downloads/HKUST-CSE-3D.zip)，解压后用浏览器打开 HKUST-CSE-3D.html。开发预览可在这个仓库的根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，再打开 http://127.0.0.1:8000/ 。

- [启动与数据说明](START.txt)
- [浏览器验收记录](QA.txt)
- [原始研究脉络](https://yehongxu1.github.io/hkust-cse-research-atlas/)

## 更新与发布

GitHub Pages 从 main 分支的根目录发布。主入口是 index.html，本地脚本、样式和数据均使用相对路径。

在 data/ 维护资料，运行 `python3 tools/build_layers.py` 重建页面数据，再运行 `python3 tools/package.py` 更新离线下载。
