# mimotion

![ 刷步数](https://github.com/TonyJiangWJ/mimotion/actions/workflows/run.yml/badge.svg)
[![GitHub forks](https://img.shields.io/github/forks/TonyJiangWJ/mimotion?style=flat-square)](https://github.com/TonyJiangWJ/mimotion/forks)
[![GitHub stars](https://img.shields.io/github/stars/TonyJiangWJ/mimotion?style=flat-square)](https://github.com/TonyJiangWJ/mimotion/stargazers)
[![GitHub issues](https://img.shields.io/github/issues/TonyJiangWJ/mimotion?style=flat-square)](https://github.com/TonyJiangWJ/mimotion/issues)

## 小米运动自动刷步数（支持邮箱登录）

- 小米运动自动刷步数，小米运动APP现已改名 `Zepp Life`，为方便说明，后面还是称其为小米运动。但下载注册时请搜索 `Zepp Life`。
- 注册账号后建议先去以下网站测试自己的账号刷步数是否正常（注意这些网站只是网络上收集的，不保证安全和有效性）：
    - https://steps.hubp.de/ 提示密码错误时可以多试几次 或者切换网络
    - https://bs.yanwan.store/run4/ 验证码001或998
- 如无法刷步数同步到支付宝等，建议重新注册一个新的。

## 新注册账号使用方法

由于新注册账号没有绑定过手环，会导致华米拦截向微信同步步数，此时你需要做的就是绑定一次小米1-7代任意手环即可。如果没有可以参考以下步骤：
- 前往 `https://bs.yanwan.store/run4/` 网站执行一次步数同步
- 该网站会自动为你账号绑定一个虚拟设备（感谢该建站大佬）
- 你可以在你 Zepp Life 中看到这个虚拟的设备
- 然后按照以下步骤进行配置即可成功同步了

### 如果觉得好用，请给一个免费的[star](https://github.com/TonyJiangWJ/mimotion/)吧

## GitHub Actions + Cloudflare Worker 部署指南

### 一、Fork 此仓库，然后创建token

#### 创建小权限的限时token，推荐

- 前往[https://github.com/settings/tokens?type=beta](https://github.com/settings/tokens?type=beta)
  创建个人token，建议使用Fine-grained tokens，避免token泄露导致不必要的麻烦。
- 填写token的名称，用于自己区别干嘛用的。
- 选择token有效期，最大时长为1年。一年后需要重新续期或重建，唯一缺点
- `Repository access` 选择 `Only select repositories` 勾选自己fork后的仓库，下拉可搜索：输入 mimotion 进行检索
- 点击 `Repository permissions` 展开菜单，并勾选以下权限即可，其他的可以不勾选
    - `Contents` Access: `Read and write`，供 GitHub Actions checkout 并保存运行时更新的文件
    - `Metadata` Access: `Read-only` 这个自带的必选

这个 `PAT` 供 GitHub Actions checkout 和保存文件使用。Cloudflare Worker 调度所用的 GitHub token 在下文单独创建。

#### 你也可以创建更大权限的不限时token

- 建议使用上面的小权限token，这个token无法指定某一个仓库的权限，也就是token一旦泄露将有可能导致其他人直接自由访问和修改你的所有仓库代码
- 前往[https://github.com/settings/tokens/new](https://github.com/settings/tokens/new)创建
- 填写token名称，选择有效期
- `Select scopes` 勾选 `repo` 即可

#### 创建完毕后点击最底下的 `Generate token` 即可生成token，复制token并自己保存一下以备后续使用，关闭当前页面后将无法再看到它。

### 二、设置账号密码

#### 前往仓库设置创建变量

- Settings-->Secrets and variables-->Actions-->New repository secret
-
快捷跳转地址 [https://github.com/${你的github用户名}/mimotion/settings/secrets/actions](../../settings/secrets/actions)
- 点击右侧的 `New repository secret` 即可添加Secret

#### 添加名为 **PAT** 的Secret变量，值为第一步申请的token

- `PAT` 的作用是拿来更新随机执行时间以及加密token数据的，为了保证正常使用，一定要配置正确。

#### 添加名为 **AES_KEY** 的Secret变量，请自行创建一个长度为16个字符的字符串作为密钥

- 注意：密钥不要用中文，长度一定要是16个字符，否则可能出错。
- 如果你有多个账号，或者希望程序自动保存登录信息，就需要设置这个 `AES_KEY`。设置之后，程序会用这个密钥把各个账号的登录token信息加密保存起来。**请一定保管好你的密钥，不要泄露。**
- 同时，请确保你已经正确配置了 PAT 密钥，否则程序无法自动保存和提交信息到仓库。
- 第一次配置 `AES_KEY` 后，运行时可能会看到提示：“密钥不正确或者加密内容损坏 放弃token”，**这是正常现象**。因为原来加密文件用的是我的密钥，和你设置的不同，所以会提示不匹配。你直接忽略它，等程序运行完后，就会用你的新密钥生成一份新的加密文件，下次运行就正常了。
- 配置 `AES_KEY` 后，每个人的仓库里面到会保存一份 `encrypted_tokens.data`。每次更新代码时，这个文件会被覆盖。**为了避免丢失你保存的信息，请在更新代码前备份这个文件**，等代码更新完，再把它放回仓库并提交，最后重新运行workflow。

#### 添加名为 **CONFIG** 的Secret变量

- 需要注意Secret变量是密文，提交后无法查看，只能删除或用新值更新，建议本地保存一下自己的配置数据方便后期修改。或者参考步骤八导出配置数据。
- CONFIG的内容：

  ```json
  {
    "USER": "abcxxx@xx.com",
    "PWD": "password",
    "MIN_STEP": "18000",
    "MAX_STEP": "25000",
    "PUSH_PLUS_TOKEN": "",
    "PUSH_PLUS_HOUR": "",
    "PUSH_PLUS_MAX": "30",
    "PUSH_WECHAT_WEBHOOK_KEY": "",
    "TELEGRAM_BOT_TOKEN": "",
    "TELEGRAM_CHAT_ID": "",
    "SLEEP_GAP": "5",
    "USE_CONCURRENT": "False"
  }
  ```

  | 字段名                     | 格式                                                                                                             |
  |-------------------------|----------------------------------------------------------------------------------------------------------------|
  | USER                    | 小米运动登录账号，仅支持小米运动账号对应的手机号或邮箱，不支持小米账号                                                                            |
  | PWD                     | 小米运动登录密码，仅支持小米运动账号对应的密码                                                                                        |
  | MIN_STEP                | 最小步数                                                                                                           |
  | MAX_STEP                | 最大步数，最大步数和最小步数随机范围随着时间线性增加，北京时间22点达到最大值                                                                        |
  | PUSH_PLUS_TOKEN         | 推送加的个人token,申请地址[pushplus](https://www.pushplus.plus/push1.html)，工作流执行完成后推送每个账号的执行状态信息，如没有则不要填写                |
  | PUSH_PLUS_HOUR          | 限制只在某个整点进行pushplus的推送，值为整数，比如设置21，则只在北京时间21点XX分执行时才进行pushplus的消息推送。如不设置或值非数字则每次执行后都会进行推送                       |
  | PUSH_WECHAT_WEBHOOK_KEY | 企业微信推送通知的key，企业微信webhook机器人推送全地址为：https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key={机器人的key}，这里配置{机器人的key} |
  | PUSH_PLUS_MAX           | 设置pushplus最大推送账号详情数，默认为30，超过30个账号将只推送概要信息：多少个成功多少个失败。因为数量太多会导致内容过长无法推送。具体最大值请自行调试                              |
  | TELEGRAM_BOT_TOKEN      | 设置telegram机器人的token，同时需要配置TELEGRAM_CHAT_ID，否则不会执行推送                                                            |
  | TELEGRAM_CHAT_ID        | 设置telegram的chatId，需要同时配置TELEGRAM_BOT_TOKEN，否则无法执行推送。关于这两个值如何获取，请前往官网查看。                                        |
  | SLEEP_GAP               | 多账号执行间隔，单位秒，如果账号比较多可以设置的短一点，默认为5秒                                                                              |
  | USE_CONCURRENT          | 是否使用多线程，实验性功能，未测试是否有效。账号多的可以试试，将它设置为True即可，启用后 `SLEEP_GAP` 将不再生效                                               |

### 三、多账户设置(如用不上请忽略)

- 多账户请用 **#** 分割 然后保存到变量 **USER** 和 **PWD**
- 理论上账户数量不受限制，但是实际要看github actions的资源和华米接口是否有限制，pushplus消息内容应该也有最大长度限制，反正具体上限请自行测试

#### 例如

```json
{
  "USER": "13800138000#13800138001",
  "PWD": "abc123qwe#abcqwe2",
  "MIN_STEP": "18000",
  "MAX_STEP": "25000",
  "PUSH_PLUS_TOKEN": "",
  "PUSH_PLUS_HOUR": ""
}
```

#### 注意 **#** 分隔的账号和密码数量必须匹配，否则将跳过执行

### 四、通过 Cloudflare Worker 设置定时触发

Cloudflare Worker 按时触发新的 GitHub Actions workflow。新 workflow 在 GitHub runner 上运行 `main_cloudflare.py`，再由它调用原有 `main.py`。历史的 `run.yml` 和 `main.py` 保留，不改内容。

#### 1、配置 Worker 和仓库

- 打开 `cloudflare-worker/wrangler.jsonc`，将 `name` 改成你在 Cloudflare 已创建的 Worker 名称，避免部署到另一个 Worker。
- 将 `GITHUB_REPOSITORY` 改为自己 fork 的仓库，格式为 `GitHub用户名/mimotion`。
- 默认工作流文件是 `run_cloudflare.yml`，分支是 `master`。如果仓库默认分支不同，请同步修改 `GITHUB_REF`，并确保新 workflow 中保存文件的步骤也推送到该分支。

#### 2、为 Worker 创建 GitHub 调度令牌

- 创建一个 Fine-grained personal access token，只授权自己的 mimotion 仓库，并授予 `Actions: Read and write` 权限；`Metadata: Read-only` 保持默认即可。
- 在项目根目录执行 `npx wrangler secret put GITHUB_TOKEN --config cloudflare-worker/wrangler.jsonc`，按提示粘贴令牌。也可以在 Cloudflare Worker 的 `Settings -> Variables and Secrets` 中添加名为 `GITHUB_TOKEN` 的 Secret。
- 这个令牌只供 Cloudflare Worker 调用 workflow dispatch API。不要把令牌写进 `wrangler.jsonc` 或提交到仓库。

#### 3、设置执行时间并部署

- 在 `cloudflare-worker/wrangler.jsonc` 的 `triggers.crons` 中修改 cron 表达式，格式为 `分 时 日 月 星期`，时间按 UTC 计算。
- 当前默认值 `32 4,7,10,13 * * *` 对应北京时间每天 `12:32、15:32、18:32、21:32`。例如要在北京时间 `8、10、12、14、16、22` 点执行，可改为 `0 0,2,4,6,8,14 * * *`。
- 执行 `npx wrangler deploy --config cloudflare-worker/wrangler.jsonc` 部署。Cron 配置变更传播到 Cloudflare 网络可能需要最多 15 分钟。
- 在 GitHub Actions 中禁用旧的 `刷步数`（`run.yml`）workflow；保留文件即可。`Cloudflare 刷步数` 的定时调用由 Worker 发起，手动调试仍可从 Actions 执行。
- Worker 会把计划触发时间传给 `main_cloudflare.py`。它临时更新运行时的 `cron_change_time` 记录并在执行后还原，因此 `PUSH_PLUS_HOUR` 仍按计划触发的北京时间判断，旧 Python 文件不需要修改。

Cloudflare Cron Trigger 以 UTC 调度，且 Worker 需要包含 `scheduled()` handler。配置说明见 [Cloudflare Cron Triggers 文档](https://developers.cloudflare.com/workers/configuration/cron-triggers/)。

### 五、手动触发测试工作流

- 前往 Actions，左侧选择 `Cloudflare 刷步数`
  ，快捷链接：[Cloudflare 刷步数](../../actions/workflows/run_cloudflare.yml)
- 新fork的仓库默认未启用工作流，进入Actions后点击 `I understand my workflows, go ahead and enable them`
  启用，然后左侧选择 `Cloudflare 刷步数` 之后，再点击 `enable workflow` 启用工作流。请确保工作流已启用，否则 Worker 无法触发它。
- 点击右侧的`Run workflow`触发执行，触发后刷新即可查看执行记录。验证是否正确配置并执行刷步数。

### 六、感谢列表

本项目基于 `https://github.com/xunichanghuan/mimotion(已被ban)`
和 [https://github.com/huangshihai/mimotion](https://github.com/huangshihai/mimotion) 项目修改，特此感谢

新版本登录需要加密，感谢[https://github.com/hanximeng/Zepp_API/blob/main/index.php](https://github.com/hanximeng/Zepp_API/blob/main/index.php)
里面提供的aes加密密钥。大家可以去给作者点个star

### 七、同步最新代码

- 点击仓库界面上的 `Sync fork`，找不到的话直接Ctrl+F网页查找
- 然后点击 `Update branch` 或者 `Discard xxx commits`等待同步完成即可，如有其他提示请自行按提示操作。请不要提交 **pull request**
- 当配置了 `AES_KEY` 之后，因为每个人的仓库里面到会保存一份 `encrypted_tokens.data`，更新代码会被覆盖。为了避免数据丢失，请提前备份，在更新完成后将它重新提交到仓库中，然后再触发workflow。
- 同步更新后请自己再次仔细阅读README，配置项目修改等请自行对比，更新后因为配置不正确导致无法运行请不要找我

### 八、忘记配置后的处理

- 当长时间没有使用或者忘记了配置，可以通过手动触发工作流来发送配置信息到企业微信通知中，或者telegram机器人，请务必配置在私有的企业微信或telegram群组中，避免密码等敏感信息泄露给别人
- 步骤：
  - 首先配置Secrets：`INSPECT_WECHAT_HOOK_KEY` 配置企业微信机器人的key，具体请参考企业微信机器人文档。
  - telegram配置Secrets：`INSPECT_TELEGRAM_BOT_TOKEN`和`INSPECT_TELEGRAM_CHAT_ID` 配置机器人的token和聊天chatId，具体请参考TelegramBot文档。
  - 然后点击Actions，左侧选择 `提取配置信息` 手动运行它，运行成功后，将配置信息发送到企业微信或telegram中。企业微信或者telegram的推送自己按需选择，如果都不配置，请使用日志打印的方式。
- 如果没有企业微信或telegram，可以配置Secrets: `INSPECT_AES_KEY` 注意是16位的字符串，请勿使用弱密码，避免被人猜到。
  - 在Secrets中配置后，运行上述的Actions，然后在执行结果中查看日志打印的base64字符串。
  - 提取base64字符串后，可以使用在线AES加解密网站进行解密，加密方式为CBC，填充方式为PKCS7，密钥长度128bit，密钥和偏移量（iv）均为INSPECT_AES_KEY
  - 可用网站：https://www.toolhelper.cn/SymmetricEncryption/AES
- 以上两种方式都可以提取 CONFIG，PAT，AES_KEY 三个Secrets配置，请自行选择。

## 注意事项

1. 定时触发由 Cloudflare Worker 的 Cron Trigger 控制。默认每天执行4次；表达式和 UTC/北京时间换算见上文。

2. 多账户的数量和密码请一定要对上 不然无法使用!!!

3. Cloudflare Cron Trigger 的时间按 UTC 设置；北京时间比 UTC 快 8 小时。

4. 如果支付宝没有更新步数，到小米运动->设置->账号->注销账号->清空数据，然后重新登录，重新绑定第三方。建议去开头提到的网站测试账号是否正常

5. 小米运动不会更新步数，只有关联的会同步！！！！！

6. 请各位在使用时Fork[当前仓库](https://github.com/TonyJiangWJ/mimotion/)，防止出现不必要的bug.

7. 请注意，账号不是 [小米账号]，而是 [小米运动/ZeppLife] 的账号。

8. 最大步数和最小步数随着时间增长，10点执行时范围为10/22 \* 18000 ~ 10/22 \* 25000：8181 ~
   11363，以此类推，在北京时间22点达到最大值，即22点执行时随机步数的范围为18000-25000之间。要修改这个范围可以修改CONFIG中的MIN_STEP和MAX_STEP。

9. Worker 会在设置的时间触发 GitHub Actions，但 GitHub runner 可能排队，因此 Python 程序不一定在该分钟立即开始执行。

10. 新版本接口有限制，同ip登录过多账号可能会429，请自行测试。

### 查看执行记录

- 前往 [Actions](../../actions) 可以查看所有工作流的执行历史
    - Cloudflare Worker 和页面上的 `Run workflow` 都通过 `workflow_dispatch` 启动；Worker 的触发记录还可以在 Cloudflare Worker 日志中查看。
- 点击其中一条记录，可以查看执行详情，这里以 `Cloudflare 刷步数` 为例：
    - 详情界面 `Jobs` 可以查看到一个 `build` ，点击它查看执行步骤
    - 执行步骤中主要关注 `开始` ，点击 `开始` 展开详情
    - 展开后便可以查看到执行日志，如果执行成功，则会显示每个账号当前随机的步数是多少
    - 如果执行失败，则需要根据实际情况分析具体失败原因
- 如果 Worker 没有触发 Actions，请先查看 Cloudflare Worker 日志；`401/403` 通常表示 `GITHUB_TOKEN` 权限或有效期有问题，`404` 请检查 `GITHUB_REPOSITORY`、`GITHUB_WORKFLOW_FILE` 和 `GITHUB_REF`。

## 本地开发

复制 `.env.example` 文件为 `.env`，并在 `.env` 中填入你的配置信息
```shell
cp .env.example .env
```
**注意**：`.env` 文件已添加到 .gitignore 中，请不要推送到代码仓库中以免造成数据泄露

创建 python 虚拟环境
```shell
python3 -m venv venv
```

激活虚拟环境
```shell
# Windows
./venv/Script/Activate

# Linux
source ./venv/bin/activate
```

安装依赖
```shell
pip install -r requirements.txt
```

执行脚本修改步数
```shell
python3 main.py
```
