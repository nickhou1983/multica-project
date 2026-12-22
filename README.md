# Multica 实验手册

这是一份面向初次使用 Multica 的中文上手指南。你会先交给 Agent 一个不改代码的任务，再把任务归入项目，并练习如何验收结果。最后可在测试仓库里走一遍 PR 交付。前三个实验不需要连接 GitHub。

## 游玩《余光协议》

公元 2500 年，维修信使弧灯要穿过七个赛博朋克街区，把晨光信标送回城市中枢。游戏使用原生 HTML、CSS、JavaScript 和 Canvas，无需安装依赖；用桌面浏览器打开 [`game/index.html`](game/index.html) 即可离线游玩。

- **移动：** `A` / `D` 或方向键 `←` / `→`。**跳跃：** `Space`、`W` 或 `↑`。**连射：** 按住 `J` 或 `X`。
- 击败守门机后踏入出口；第七关击败中枢并抵达出口即通关。踩空会消耗一格护盾并回到安全地面；护盾耗尽后可以重试当前关。按 `Esc` 暂停或继续。
- **复验：** 在已激活的 Python 虚拟环境中运行 `python -m pip install playwright`、`python -m playwright install chromium`，然后运行 `python game/test_playthrough.py`。

## 开始前

- 登录 [Multica](https://multica.ai)，选择有权创建 Issue 的练习工作区。已有团队工作区时，先确认哪处适合做实验。
- 准备一个有权调用的 Agent，以及它绑定的在线 Runtime。没有可用 Agent 时，按[官方快速入门](https://multica.ai/docs/cloud-quickstart)连接电脑，并在 **Team → Agents** 中创建。使用本地 Runtime 时，先在执行机器上安装并登录受支持的 AI 编码工具；Multica Desktop 不会替你安装这些工具。
- 全程使用示例数据，不粘贴令牌、客户数据或私密日志。不要让练习任务访问生产环境或修改权限。
- 下文使用英文界面名称；不同版本的按钮位置可能略有差异。

## 先弄清这几个概念

| 概念 | 在实验里用来做什么 |
| --- | --- |
| 工作区（Workspace） | 成员、Agent、Issue 和项目共同所在的协作空间。 |
| 事项（Issue） | 记录一个任务的目标、负责人、状态、讨论和交付结果。 |
| 项目（Project） | 把同一目标下的多个 Issue 放在一起，可为它们关联共享资源，例如仓库。 |
| Agent | 可以接任务的 AI 协作者。指令定义它的职责；Skill 则提供可以复用的做事方法。 |
| Runtime | 实际执行任务的环境。Agent 是谁在做，Runtime 是在哪里做。 |
| Run | Agent 的一次执行。同一个 Issue 可以有多次 Run；Run 完成不代表 Issue 已验收。 |

快速问答用 **Chat**；需要负责人、验收标准和共享记录时用 **Issue**。需要别的 Agent 在原 Issue 上帮忙时可用 `@` 提及，但发送前要看触发预览：提及可能启动一次新 Run。多个成员和 Agent 需要由队长统一协调时，再考虑 **Squad**；需要按时间或外部事件启动工作时，再考虑 **Autopilot**。基础实验不需要配置这些高级功能。

## 实验 1：完成第一个 Issue

**目标：** 从任务描述走到可核验的 Agent 交付，不访问仓库。

1. 在 **Team → Runtimes** 确认对应环境在线。选择一个你有权调用的 Agent。
2. 选择 **New issue**。如果使用 **Create with agent**，从 **Created by** 选择该 Agent；如果手动创建，填写标题 `[实验] 整理会议行动项`，并将 Issue 分配给它。若选择了不自动启动的状态，按工作区的流程启动任务。
3. 把这段任务输入 Issue：

   ```text
   请只根据以下虚构记录整理行动项：
   小林周三提交演示大纲；小周负责预订会议室，日期未定。

   只在 Issue 中回复，不访问仓库、不修改文件。
   验收：输出两条行动项，每条包含任务、负责人和截止时间。
   未给出的截止时间写“待确认”，不要猜测。
   ```

4. 打开 Issue 侧栏的 **Execution log**。等这一轮执行结束后，在时间线查看 Agent 的回复。

**验收：** 有一条已完成的 Run 和一条结果评论。回复应列出小林、小周各自的行动项；小林的截止时间是“周三”，小周的是“待确认”。不要仅凭 Run 的完成状态判定输出正确。

## 实验 2：用项目整理任务并练习验收

**目标：** 分清项目归属、执行状态和人工验收。

1. 在 **Work → Projects** 新建 `Multica 入门练习`；没有创建权限时，选择已有的练习项目。
2. 打开实验 1 的 Issue，在属性中设置 **Project**，再回到项目确认能看到该 Issue。这一步不需要再次运行 Agent。
3. 按实验 1 的验收标准核对回复，留下简短结论，例如“已核对：两条行动项齐全，未推测截止日期”。若要只留记录且避免触发 Agent，使用普通评论并检查触发预览；也可使用 `/note`。
4. 如果结果不合格，在同一个 Issue 里写明差异和期望，例如“请把预订会议室的截止日期改为‘待确认’，其余内容保留”。需要 Agent 返工时，再使用界面提供的触发方式。结果通过后，由负责人按看板流程更新 Issue 状态。

**验收：** 项目中能找到这个 Issue，并能在 Issue 内看到原始要求、执行结果和验收结论。若有返工，同一个 Issue 可保留多轮 Run。

## 实验 3：用 CLI 核对 Issue（可选）

**目标：** 不修改状态，只读查看与界面相同的任务信息。

1. 确认 [Multica CLI 已安装并登录](https://multica.ai/docs/cloud-quickstart)，且使用的是练习工作区。
2. 把命令中的 `LAB-1` 换成实验 1 的实际 Issue 编号：

   ```bash
   multica issue get LAB-1 --fields identifier,title,status --output json
   multica issue comment list LAB-1 --roots-only --summary --compact --output json
   ```

**验收：** 第一条命令返回的编号、标题和状态与界面相符；第二条能看到顶层评论摘要。线程里的回复不在这个列表内，可回到界面查看。

## 实验 4：在测试仓库中交付 PR（进阶）

**前置条件：** 你已获准使用一个有首个提交的测试 GitHub 仓库，仓库已连接到 Multica，且 Agent 有开分支和 PR 所需的权限。可将仓库绑定到实验项目，或在任务里明确指定仓库与目标分支。

1. 创建并分配一个新 Issue。说明目标是给测试仓库的 README 增加一段实验说明；约定只改 README、使用独立分支、PR 标题带新 Issue 编号、不自动合并。
2. Agent 交付后，打开 Issue 侧栏的 **Pull requests**，核对 PR 的目标仓库、目标分支及文件改动。如果侧栏没有 PR，先从交付评论打开链接，再核查仓库连接及 PR 标题是否含正确编号。
3. 在 PR 中确认改动只有约定的内容，并按仓库规则验收；实验不要求合并。

**验收：** 可以从 Issue 找到指向测试分支改动的 PR，且改动只涉及 README。没有初始提交时，先由仓库负责人初始化仓库，再练习 PR 流程。

## 常见问题

| 现象 | 先检查什么 |
| --- | --- |
| 找不到 Agent 或不能调用 | 检查当前工作区和 Agent 的访问设置；需要时请负责人确认权限。 |
| Runtime 离线或没检测到工具 | 确认执行电脑在线，Desktop 或 daemon 正在运行，AI 编码工具已安装并登录；在 Runtime 列表刷新检测。 |
| Issue 已分配但没有 Run | 检查当前状态有没有启用自动启动，以及是否存在阻塞依赖。不要反复分配。 |
| Run 一直排队 | 检查 Agent 绑定的 Runtime 是否在线，是否还有执行名额。 |
| Run 已完成但结果不对 | 查看执行日志和交付评论，给出未满足的验收项，再决定是否启动返工。 |

延伸阅读：[官方核心概念](https://multica.ai/docs/concepts) · [Agent 触发方式](https://multica.ai/docs/triggering-agents) · [完整教程](https://multica.ai/docs/tutorial)

*本手册由 AI 辅助编写。*
