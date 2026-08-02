export type Locale = "zh" | "hk" | "en";

type Dict = Record<string, string>;

const zh: Dict = {
  // 站点
  "site.desc": "个人博客：展示视频教程与作品集，支持站内直接播放。",

  // 导航
  "nav.home": "首页",
  "nav.contact": "留言联系",
  "nav.about": "关于",
  "nav.resources": "资源工具",
  "nav.works": "作品",
  "nav.worksAll": "全部作品",
  "nav.worksVideo": "视频",
  "nav.worksArticle": "文章",
  "nav.publish": "发布作品",
  "nav.manage": "管理作品",
  "nav.login": "登录",
  "nav.logout": "退出",

  // 首页
  "home.heroTitle": "你好，我是 Brion",
  "home.heroDesc":
    "专注 PR/AE 与 ComfyUI 开源插件开发、AI、剪辑与全栈技术自学分享。本站仅记录个人创作、开源工具与剪辑学习心得，内容仅供同好交流学习。",
  "home.viewWorks": "查看作品",
  "home.latestWorks": "最新作品",
  "home.viewAll": "查看全部 →",
  "home.empty": "暂无作品。",
  "home.avatarAlt": "头像",

  // 关于
  "about.tagline": "PR/AE 开源插件开发者 · 全栈 · 剪辑思维",
  "about.desc":
    "你好，我是 Brion，专注 PR/AE 与 ComfyUI 开源插件开发、AI、剪辑与全栈技术自学分享。本站仅记录个人创作、开源工具与剪辑学习心得，不提供任何有偿服务、不接单、无商务合作渠道，内容仅供同好交流学习。",
  "about.biz1Title": "🎬 技术流剪辑",
  "about.biz1Desc": "剪辑自学笔记，分享叙事镜头、画面剪辑的个人学习思路",
  "about.biz2Title": "🧩 AE / PR 脚本插件",
  "about.biz2Desc": "个人独立开发的开源剪辑插件，免费开源分享，仅用于技术交流",
  "about.biz3Title": "🤖 AI 全栈开发",
  "about.biz3Desc": "Web、AI 全栈自学记录，分享自制工具源码与开发实操心得",
  "about.biz4Title": "🎓 剪辑学习教程",
  "about.biz4Desc": "免费剪辑实操笔记、插件使用教学，记录个人创作学习方法",
  "about.contactTitle": "同好交流渠道",
  "about.contactDesc":
    "以下仅为技术学习交流渠道，不承接任何剪辑、开发类商业订单，无付费咨询服务，欢迎技术爱好者一起交流学习。",
  "about.email": "📩 邮箱：1940905115@qq.com",
  "about.qq": "💬 QQ：1940905115",
  "about.contactMail": "邮箱",

  // 页脚
  "footer.github": "GitHub",
  "footer.bilibili": "B站",
  "footer.x": "X",
  "footer.youtube": "YouTube",
  "footer.douyin": "抖音",
  "footer.kuaishou": "快手",
  "footer.runninghub": "RunningHub",

  // 资源工具
  "resources.title": "资源工具",
  "resources.desc": "整理分享海外与国内常用的工具、平台与网站，涵盖 AI、跨境、自媒体、剪辑等领域。",

  // 留言联系
  "contact.title": "留言联系",
  "contact.desc":
    "你可以在这里给我发送留言，提交表单后弹出提交成功弹窗；提交后的留言我后台可以查看，我能在线回复这条消息，双方可以在线对话交流。表单提交时会同步发送邮件到我的个人邮箱，我的邮箱能完整收到用户填写的全部内容。",
  "contact.nickLabel": "昵称",
  "contact.nickPh": "请输入你的称呼 / 昵称",
  "contact.contactLabel": "联系方式",
  "contact.optional": "选填",
  "contact.contactPh": "填写邮箱，方便我快速联系你",
  "contact.contentLabel": "留言内容",
  "contact.contentPh": "写下你想咨询、交流的内容，我会在线回复你",
  "contact.syncEmail": "同步发送内容至我的邮箱",
  "contact.submit": "发送留言",
  "contact.submitting": "发送中...",
  "contact.dialogTitle": "对话区",
  "contact.empty": "暂无留言，快来发送第一条消息吧",
  "contact.userLabel": "你的留言",
  "contact.creatorLabel": "我的回复",
  "contact.replyBtn": "回复",
  "contact.replyingTo": "正在回复",
  "contact.cancel": "取消",
  "contact.replyPh": "在此输入回复内容发送",
  "contact.footerNote":
    "所有留言实时展示，支持双向在线对话，表单提交自动推送邮件至我的收件箱，两种渠道均可接收消息。",
  "contact.modalTitle": "提交成功",
  "contact.modalBody":
    "你的留言已发送，我会尽快在线回复你；表单内容已同步推送至我的邮箱，双渠道都能收到你的消息。",
  "contact.modalBodyNoMail":
    "你的留言已发送，我会尽快在线回复你。邮件推送暂未配置或发送失败，留言已存入对话区。",
  "contact.modalOk": "确定",

  // 视频详情
  "video.back": "← 返回视频作品",
  "video.publishDate": "发布日期：{date}",
  "video.related": "相关视频作品 · 推荐",
  "video.notFound": "视频未找到",

  // 作品 / 文章 / 视频作品 列表页
  "works.title": "作品",
  "works.desc": "Brion 的作品集：视频教程与原创文章。",
  "articles.title": "文章",
  "articles.notFound": "文章未找到",
  "workvideos.title": "视频作品",

  // 发布页
  "publish.title": "发布作品",
  "publish.typeVideo": "视频",
  "publish.typeArticle": "文章",
  "publish.titleLabel": "标题",
  "publish.descLabel": "简介",
  "publish.videoUrlLabel": "视频地址",
  "publish.videoUrlPh": "YouTube / B站 / .mp4 或上传本地视频",
  "publish.upload": "本地上传",
  "publish.uploading": "上传中...",
  "publish.videoUploading": "视频上传中，请稍候...",
  "publish.preview": "预览：",
  "publish.captureFrame": "截取当前帧作为封面",
  "publish.coverNote": "当前封面（拖动视频进度后点「截取当前帧作为封面」可更换）",
  "publish.durationLabel": "时长",
  "publish.durationPh": "如：12:30（上传视频后自动识别）",
  "publish.contentLabel": "正文（支持 Markdown）",
  "publish.insertImage": "插入图片",
  "publish.contentPh": "写点什么... 支持 Markdown",
  "publish.livePreview": "实时预览",
  "publish.coverLabel": "封面（点击正文图片即可选为封面）",
  "publish.coverSelected": "已选",
  "publish.coverEmpty": "正文暂未插入图片，可先插入图片或上传封面。",
  "publish.uploadCover": "上传封面",
  "publish.removeCover": "移除封面",
  "publish.currentCover": "当前封面：",
  "publish.dateLabel": "日期",
  "publish.submit": "发布",
  "publish.submitting": "发布中...",
  "publish.fail": "发布失败",
  "publish.networkError": "网络错误",
  "publish.uploadFail": "上传失败",
  "publish.uploadFailNet": "上传失败：网络错误",
  "publish.coverUploadFail": "封面上传失败",
  "publish.coverUploadFailNet": "封面上传失败：网络错误",
  "publish.imageUploadFail": "图片上传失败",
  "publish.imageUploadFailNet": "图片上传失败：网络错误",
  "publish.previewAlt": "封面预览",
  "publish.coverCandidate": "封面候选",

  // 管理页
  "manage.title": "作品管理",
  "manage.desc": "发布时无需上传封面，可在此处为作品设置 / 更换封面，或删除作品。",
  "manage.empty": "暂无作品，请先到「发布作品」发布内容。",
  "manage.typeVideo": "视频",
  "manage.typeArticle": "文章",
  "manage.setCover": "设置/更换封面",
  "manage.delete": "删除",
  "manage.coverTitle": "设置封面",
  "manage.coverPh": "封面图 URL（https://...）",
  "manage.coverUpdated": "封面已更新",
  "manage.updateFail": "更新失败",
  "manage.confirmDelete": "确定删除该作品？",
  "manage.deleteFail": "删除失败",
  "manage.cancel": "取消",
  "manage.save": "保存",
  "manage.coverUploading": "上传中...",
  "manage.messagesTitle": "留言管理",
  "manage.messagesEmpty": "暂无留言",
  "manage.messagesFilterAll": "全部",
  "manage.messagesFilterPending": "待回复",
  "manage.messagesFilterReplied": "已回复",
  "manage.messagesPending": "待回复",
  "manage.messagesReply": "回复",
  "manage.messagesReplyAgain": "继续回复",
  "manage.messagesReplyTitle": "回复留言",
  "manage.messagesReplyingTo": "回复给",
  "manage.messagesSend": "发送",
  "manage.messagesSending": "发送中...",
  "manage.messagesReplyFail": "回复失败，请重试",
  "manage.messagesDelete": "删除",
  "manage.messagesDeleteConfirm": "确定删除这条留言及其回复？",
  "manage.messagesDeleteFail": "删除失败",

  // 作品筛选
  "works.tabs.all": "全部",
  "works.tabs.video": "视频",
  "works.tabs.article": "文章",
  "works.empty": "暂无作品，作者发布后将在此展示。",
  "works.emptyFilter": "该分类下暂无作品",

  // 侧边栏
  "sidebar.title": "作品分类",
  "sidebar.all": "全部",

  // 卡片
  "card.article": "文章",
  "card.video": "视频",

  // 互动
  "like": "点赞 {n}",
  "comments": "评论（{n}）",
  "likeAlert": "请先登录后再点赞",
  "commentPh": "写下你的评论…",
  "commentSubmit": "发表评论",
  "commentLoginPre": "请先",
  "commentLogin": "使用 Gitee 登录",
  "commentLoginPost": "后参与评论。",
  "commentEmpty": "暂无评论，来抢沙发吧～",

  // 复制
  "copy.copied": "已复制",
  "copy.copy": "复制",

  // 预览占位
  "preview.placeholder": "预览将显示在这里...",

  // 登录页
  "login.title": "登录",
  "login.desc": "创作者使用密码登录；访客使用 GitHub / Gitee 一键登录",
  "login.github": "GitHub 登录",
  "login.gitee": "Gitee 登录",
  "login.creator": "创作者",
  "login.passwordLabel": "创作者密码",
  "login.passwordPh": "请输入创作者密码",
  "login.submit": "登录",
  "login.submitting": "登录中...",
  "login.loading": "跳转中...",
  "login.fail": "登录失败",
  "login.networkError": "网络错误",
  "login.close": "关闭",
  "login.or": "或",

  // 语言
  "lang.switch": "EN",
  "lang.label": "语言",
  "lang.zh": "中文",
  "lang.hk": "粤语",
  "lang.en": "EN",

  // 登录错误
  "oauth.github_not_configured": "GitHub 登录未配置（缺失环境变量）。",
  "oauth.gitee_not_configured": "Gitee 登录未配置（缺失环境变量）。",
  "oauth.oauth_state": "登录校验失败，请重试。",
  "oauth.oauth_token": "获取授权失败，请重试。",
  "oauth.oauth_user": "获取用户信息失败，请重试。",
  "oauth.oauth_fail":
    "授权接口访问异常，通常是本地网络无法连接。请检查网络或配置后重试。",
};

const hk: Dict = {
  // 站点
  "site.desc": "個人網誌：展示教學影片同埋作品集，支持喺網站入面直接播放。",

  // 导航
  "nav.home": "首頁",
  "nav.contact": "留言聯絡",
  "nav.about": "關於",
  "nav.resources": "資源工具",
  "nav.works": "作品",
  "nav.worksAll": "全部作品",
  "nav.worksVideo": "影片",
  "nav.worksArticle": "文章",
  "nav.publish": "發佈作品",
  "nav.manage": "管理作品",
  "nav.login": "登入",
  "nav.logout": "登出",

  // 首页
  "home.heroTitle": "你好，我係 Brion",
  "home.heroDesc":
    "專注 PR/AE 同 ComfyUI 開源插件開發、AI、剪片同全棧技術自學分享。呢個網站只記低我嘅個人創作、開源工具同埋剪片學習心得，內容只係供同好交流學習。",
  "home.viewWorks": "睇下作品",
  "home.latestWorks": "最新作品",
  "home.viewAll": "睇晒全部 →",
  "home.empty": "暫時未有作品。",
  "home.avatarAlt": "頭像",

  // 关于
  "about.tagline": "PR/AE 開源插件開發者 · 全棧 · 剪片思維",
  "about.desc":
    "你好，我係 Brion，專注 PR/AE 同 ComfyUI 開源插件開發、AI、剪片同全棧技術自學分享。呢個網站只記低我嘅個人創作、開源工具同埋剪片學習心得，唔提供任何有償服務、唔接單、無商業合作渠道，內容只係供同好交流學習。",
  "about.biz1Title": "🎬 技術流剪片",
  "about.biz1Desc": "剪片自學筆記，分享敘事鏡頭、畫面剪接嘅個人學習思路",
  "about.biz2Title": "🧩 AE / PR 腳本插件",
  "about.biz2Desc": "個人獨立開發嘅開源剪片插件，免費開源分享，只係用嚟技術交流",
  "about.biz3Title": "🤖 AI 全棧開發",
  "about.biz3Desc": "Web、AI 全棧自學記錄，分享自製工具源碼同埋開發實作心得",
  "about.biz4Title": "🎓 剪片學習教程",
  "about.biz4Desc": "免費剪片實作筆記、插件使用教學，記低個人創作學習方法",
  "about.contactTitle": "同好交流渠道",
  "about.contactDesc":
    "以下只係技術學習交流渠道，唔接任何剪片、開發類商業訂單，無付費諮詢服務，歡迎技術愛好者一齊交流學習。",
  "about.email": "📩 電郵：1940905115@qq.com",
  "about.qq": "💬 QQ：1940905115",
  "about.contactMail": "電郵",

  // 页脚
  "footer.github": "GitHub",
  "footer.bilibili": "B站",
  "footer.x": "X",
  "footer.youtube": "YouTube",
  "footer.douyin": "抖音",
  "footer.kuaishou": "快手",
  "footer.runninghub": "RunningHub",

  // 资源工具
  "resources.title": "資源工具",
  "resources.desc": "整理分享海外同國內常用嘅工具、平台同網站，涵蓋 AI、跨境、自媒體、剪片等領域。",

  // 留言联系
  "contact.title": "留言聯絡",
  "contact.desc":
    "你可以喺呢度畀留言我，提交表單之後會彈出提交成功視窗；提交咗嘅留言我後台可以睇到，我可以喺線回覆呢條消息，雙方可以喺線對話交流。表單提交嗰陣會同步發送電郵去我個人電郵，我個電郵可以完整收到用戶填嘅全部內容。",
  "contact.nickLabel": "暱稱",
  "contact.nickPh": "請輸入你嘅稱呼 / 暱稱",
  "contact.contactLabel": "聯絡方式",
  "contact.optional": "選填",
  "contact.contactPh": "填吓電郵，方便我快啲聯絡你",
  "contact.contentLabel": "留言內容",
  "contact.contentPh": "寫下你想諮詢、交流嘅內容，我會喺線回覆你",
  "contact.syncEmail": "同步發送內容去我電郵",
  "contact.submit": "發送留言",
  "contact.submitting": "發送緊...",
  "contact.dialogTitle": "對話區",
  "contact.empty": "暫時未有留言，快啲嚟發送第一條消息啦",
  "contact.userLabel": "你嘅留言",
  "contact.creatorLabel": "我嘅回覆",
  "contact.replyBtn": "回覆",
  "contact.replyingTo": "正在回覆",
  "contact.cancel": "取消",
  "contact.replyPh": "喺呢度輸入回覆內容發送",
  "contact.footerNote":
    "所有留言實時顯示，支持雙向喺線對話，表單提交自動推送電郵去我收件箱，兩個渠道都可以收到消息。",
  "contact.modalTitle": "提交成功",
  "contact.modalBody":
    "你嘅留言已經發送，我會盡快喺線回覆你；表單內容已經同步推送去我電郵，雙渠道都收到你嘅消息。",
  "contact.modalBodyNoMail":
    "你嘅留言已經發送，我會盡快喺線回覆你。電郵推送暫時未設定或者發送失敗，留言已經存入對話區。",
  "contact.modalOk": "確定",

  // 视频详情
  "video.back": "← 返去影片作品",
  "video.publishDate": "發布日期：{date}",
  "video.related": "相關影片作品 · 推薦",
  "video.notFound": "搵唔到影片",

  // 作品 / 文章 / 视频作品 列表页
  "works.title": "作品",
  "works.desc": "Brion 嘅作品集：教學影片同埋原創文章。",
  "articles.title": "文章",
  "articles.notFound": "搵唔到文章",
  "workvideos.title": "影片作品",

  // 发布页
  "publish.title": "發佈作品",
  "publish.typeVideo": "影片",
  "publish.typeArticle": "文章",
  "publish.titleLabel": "標題",
  "publish.descLabel": "簡介",
  "publish.videoUrlLabel": "影片地址",
  "publish.videoUrlPh": "YouTube / B站 / .mp4 或者上傳本地影片",
  "publish.upload": "本地上傳",
  "publish.uploading": "上傳緊...",
  "publish.videoUploading": "影片上傳緊，請稍候...",
  "publish.preview": "預覽：",
  "publish.captureFrame": "截取目前幀做封面",
  "publish.coverNote": "目前封面（拖動影片進度之後撳「截取目前幀做封面」可以換）",
  "publish.durationLabel": "時長",
  "publish.durationPh": "例如：12:30（上傳影片之後自動識別）",
  "publish.contentLabel": "正文（支持 Markdown）",
  "publish.insertImage": "插入圖片",
  "publish.contentPh": "寫啲乜嘢... 支持 Markdown",
  "publish.livePreview": "即時預覽",
  "publish.coverLabel": "封面（撳正文圖片就可以揀做封面）",
  "publish.coverSelected": "已揀",
  "publish.coverEmpty": "正文暫時未插入圖片，可以先插入圖片或者上傳封面。",
  "publish.uploadCover": "上傳封面",
  "publish.removeCover": "移除封面",
  "publish.currentCover": "目前封面：",
  "publish.dateLabel": "日期",
  "publish.submit": "發佈",
  "publish.submitting": "發佈緊...",
  "publish.fail": "發佈失敗",
  "publish.networkError": "網絡錯誤",
  "publish.uploadFail": "上傳失敗",
  "publish.uploadFailNet": "上傳失敗：網絡錯誤",
  "publish.coverUploadFail": "封面上傳失敗",
  "publish.coverUploadFailNet": "封面上傳失敗：網絡錯誤",
  "publish.imageUploadFail": "圖片上傳失敗",
  "publish.imageUploadFailNet": "圖片上傳失敗：網絡錯誤",
  "publish.previewAlt": "封面預覽",
  "publish.coverCandidate": "封面候選",

  // 管理页
  "manage.title": "作品管理",
  "manage.desc": "發佈嗰陣唔使上傳封面，可以喺呢度為作品設定 / 更換封面，或者刪除作品。",
  "manage.empty": "暫時未有作品，請先去「發佈作品」發佈內容。",
  "manage.typeVideo": "影片",
  "manage.typeArticle": "文章",
  "manage.setCover": "設定/更換封面",
  "manage.delete": "刪除",
  "manage.coverTitle": "設定封面",
  "manage.coverPh": "封面圖 URL（https://...）",
  "manage.coverUpdated": "封面已更新",
  "manage.updateFail": "更新失敗",
  "manage.confirmDelete": "確定刪除該作品？",
  "manage.deleteFail": "刪除失敗",
  "manage.cancel": "取消",
  "manage.save": "儲存",
  "manage.coverUploading": "上傳緊...",
  "manage.messagesTitle": "留言管理",
  "manage.messagesEmpty": "暫時未有留言",
  "manage.messagesFilterAll": "全部",
  "manage.messagesFilterPending": "待回覆",
  "manage.messagesFilterReplied": "已回覆",
  "manage.messagesPending": "待回覆",
  "manage.messagesReply": "回覆",
  "manage.messagesReplyAgain": "繼續回覆",
  "manage.messagesReplyTitle": "回覆留言",
  "manage.messagesReplyingTo": "回覆畀",
  "manage.messagesSend": "發送",
  "manage.messagesSending": "發送緊...",
  "manage.messagesReplyFail": "回覆失敗，請重試",
  "manage.messagesDelete": "刪除",
  "manage.messagesDeleteConfirm": "確定刪除呢條留言同埋佢嘅回覆？",
  "manage.messagesDeleteFail": "刪除失敗",

  // 作品筛选
  "works.tabs.all": "全部",
  "works.tabs.video": "影片",
  "works.tabs.article": "文章",
  "works.empty": "暫時未有作品，作者發佈之後會喺呢度顯示。",
  "works.emptyFilter": "呢個分類下暫時未有作品",

  // 侧边栏
  "sidebar.title": "作品分類",
  "sidebar.all": "全部",

  // 卡片
  "card.article": "文章",
  "card.video": "影片",

  // 互动
  "like": "讚好 {n}",
  "comments": "評論（{n}）",
  "likeAlert": "請先登入之後再讚好",
  "commentPh": "寫下你嘅評論…",
  "commentSubmit": "發表評論",
  "commentLoginPre": "請先",
  "commentLogin": "用 Gitee 登入",
  "commentLoginPost": "之後再參與評論。",
  "commentEmpty": "暫時未有評論，快啲嚟搶沙發啦～",

  // 复制
  "copy.copied": "已複製",
  "copy.copy": "複製",

  // 预览占位
  "preview.placeholder": "預覽會顯示喺呢度...",

  // 登录页
  "login.title": "登入",
  "login.desc": "創作者用密碼登入；訪客用 GitHub / Gitee 一鍵登入",
  "login.github": "GitHub 登入",
  "login.gitee": "Gitee 登入",
  "login.creator": "創作者",
  "login.passwordLabel": "創作者密碼",
  "login.passwordPh": "請輸入創作者密碼",
  "login.submit": "登入",
  "login.submitting": "登入緊...",
  "login.loading": "跳轉緊...",
  "login.fail": "登入失敗",
  "login.networkError": "網絡錯誤",
  "login.close": "關閉",
  "login.or": "或者",

  // 语言
  "lang.switch": "EN",
  "lang.label": "語言",
  "lang.zh": "中文",
  "lang.hk": "粵語",
  "lang.en": "EN",

  // 登录错误
  "oauth.github_not_configured": "GitHub 登入未設定（唔見咗環境變數）。",
  "oauth.gitee_not_configured": "Gitee 登入未設定（唔見咗環境變數）。",
  "oauth.oauth_state": "登入校驗失敗，請重試。",
  "oauth.oauth_token": "攞授權失敗，請重試。",
  "oauth.oauth_user": "攞用戶資訊失敗，請重試。",
  "oauth.oauth_fail":
    "授權接口訪問異常，通常係本地網絡連唔到。請檢查網絡或者設定之後再試。",
};

const en: Dict = {
  "site.desc": "Personal blog showcasing video tutorials and works, playable right here.",

  "nav.home": "Home",
  "nav.contact": "Contact",
  "nav.about": "About",
  "nav.resources": "Resources",
  "nav.works": "Works",
  "nav.worksAll": "All Works",
  "nav.worksVideo": "Videos",
  "nav.worksArticle": "Articles",
  "nav.publish": "Publish",
  "nav.manage": "Manage",
  "nav.login": "Login",
  "nav.logout": "Logout",

  "home.heroTitle": "Hi, I'm Brion",
  "home.heroDesc":
    "Focused on PR/AE and ComfyUI open-source plugin development, plus AI, editing and full-stack self-learning sharing. This site only records my personal creations, open-source tools and editing notes — for fellow enthusiasts to learn together.",
  "home.viewWorks": "View Works",
  "home.latestWorks": "Latest Works",
  "home.viewAll": "View All →",
  "home.empty": "No works yet.",
  "home.avatarAlt": "Avatar",

  "about.tagline": "PR/AE open-source plugin developer · Full-stack · Editing mindset",
  "about.desc":
    "Hi, I'm Brion, focused on PR/AE and ComfyUI open-source plugin development, plus AI, editing and full-stack self-learning sharing. This site only records my personal creations, open-source tools and editing learning notes — no paid services, no commissions, no business cooperation. Content is for fellow enthusiasts to learn together.",
  "about.biz1Title": "🎬 Technical Editing",
  "about.biz1Desc": "Self-study notes on editing: sharing personal thoughts on narrative shots and visual editing.",
  "about.biz2Title": "🧩 AE / PR Scripts & Plugins",
  "about.biz2Desc": "Independently developed open-source editing plugins, shared for free, for technical exchange only.",
  "about.biz3Title": "🤖 AI Full-stack Dev",
  "about.biz3Desc": "Web & AI full-stack self-learning logs: sharing source code of self-made tools and hands-on dev notes.",
  "about.biz4Title": "🎓 Editing Learning Tutorials",
  "about.biz4Desc": "Free hands-on editing notes and plugin usage tutorials, recording personal creative learning methods.",
  "about.contactTitle": "Fellow Enthusiast Channels",
  "about.contactDesc":
    "These are only technical learning & exchange channels. No editing or development commercial orders, no paid consulting. Fellow tech lovers welcome to exchange and learn together.",
  "about.email": "📩 Email: 1940905115@qq.com",
  "about.qq": "💬 QQ: 1940905115",
  "about.contactMail": "Email",

  "footer.github": "GitHub",
  "footer.bilibili": "Bilibili",
  "footer.x": "X",
  "footer.youtube": "YouTube",
  "footer.douyin": "Douyin",
  "footer.kuaishou": "Kuaishou",
  "footer.runninghub": "RunningHub",

  // Resources
  "resources.title": "Resources",
  "resources.desc": "Curated collection of overseas and domestic tools, platforms and websites — covering AI, cross-border e-commerce, self-media, editing and more.",

  "contact.title": "Contact",
  "contact.desc":
    "Send me a message here. After submitting the form a success popup appears; I can view and reply to your message from the backend, so we can chat online. Submitting also sends the full content to my email inbox.",
  "contact.nickLabel": "Nickname",
  "contact.nickPh": "Enter your name / nickname",
  "contact.contactLabel": "Contact",
  "contact.optional": "optional",
  "contact.contactPh": "Enter your email so I can reach you quickly",
  "contact.contentLabel": "Message",
  "contact.contentPh": "Write what you'd like to ask or discuss — I'll reply online.",
  "contact.syncEmail": "Also send the content to my email",
  "contact.submit": "Send Message",
  "contact.submitting": "Sending...",
  "contact.dialogTitle": "Conversation",
  "contact.empty": "No messages yet. Be the first to say hi!",
  "contact.userLabel": "Your Message",
  "contact.creatorLabel": "My Reply",
  "contact.replyBtn": "Reply",
  "contact.replyingTo": "Replying to",
  "contact.cancel": "Cancel",
  "contact.replyPh": "Type your reply here and send",
  "contact.footerNote":
    "All messages show in real time and support two-way online conversation. Submitting also pushes an email to my inbox — both channels receive your message.",
  "contact.modalTitle": "Submitted",
  "contact.modalBody":
    "Your message has been sent and I'll reply as soon as possible. The form content was also pushed to my email, so both channels received your message.",
  "contact.modalBodyNoMail":
    "Your message has been sent and I'll reply as soon as possible. Email push is not configured or failed — your message is still saved in the conversation area.",
  "contact.modalOk": "OK",

  "video.back": "← Back to Video Works",
  "video.publishDate": "Published: {date}",
  "video.related": "Related Videos · Recommended",
  "video.notFound": "Video Not Found",

  "works.title": "Works",
  "works.desc": "Brion's portfolio: video tutorials and original articles.",
  "articles.title": "Articles",
  "articles.notFound": "Article Not Found",
  "workvideos.title": "Video Works",

  "publish.title": "Publish",
  "publish.typeVideo": "Video",
  "publish.typeArticle": "Article",
  "publish.titleLabel": "Title",
  "publish.descLabel": "Description",
  "publish.videoUrlLabel": "Video URL",
  "publish.videoUrlPh": "YouTube / Bilibili / .mp4 or upload local video",
  "publish.upload": "Upload",
  "publish.uploading": "Uploading...",
  "publish.videoUploading": "Uploading video, please wait...",
  "publish.preview": "Preview:",
  "publish.captureFrame": "Use current frame as cover",
  "publish.coverNote":
    "Current cover (drag the video, then click \"Use current frame as cover\" to change)",
  "publish.durationLabel": "Duration",
  "publish.durationPh": "e.g. 12:30 (auto-detected after upload)",
  "publish.contentLabel": "Content (Markdown supported)",
  "publish.insertImage": "Insert Image",
  "publish.contentPh": "Write something... Markdown supported",
  "publish.livePreview": "Live Preview",
  "publish.coverLabel": "Cover (click a content image to select)",
  "publish.coverSelected": "Selected",
  "publish.coverEmpty":
    "No images in content yet. Insert an image or upload a cover first.",
  "publish.uploadCover": "Upload Cover",
  "publish.removeCover": "Remove Cover",
  "publish.currentCover": "Current cover:",
  "publish.dateLabel": "Date",
  "publish.submit": "Publish",
  "publish.submitting": "Publishing...",
  "publish.fail": "Failed to publish",
  "publish.networkError": "Network error",
  "publish.uploadFail": "Upload failed",
  "publish.uploadFailNet": "Upload failed: network error",
  "publish.coverUploadFail": "Cover upload failed",
  "publish.coverUploadFailNet": "Cover upload failed: network error",
  "publish.imageUploadFail": "Image upload failed",
  "publish.imageUploadFailNet": "Image upload failed: network error",
  "publish.previewAlt": "Cover preview",
  "publish.coverCandidate": "Cover candidate",

  "manage.title": "Manage Works",
  "manage.desc":
    "No cover needed when publishing. Here you can set / change a work's cover or delete works.",
  "manage.empty": "No works yet. Go to Publish to add content.",
  "manage.typeVideo": "Video",
  "manage.typeArticle": "Article",
  "manage.setCover": "Set / Change Cover",
  "manage.delete": "Delete",
  "manage.coverTitle": "Set Cover",
  "manage.coverPh": "Cover image URL (https://...)",
  "manage.coverUpdated": "Cover updated",
  "manage.updateFail": "Update failed",
  "manage.confirmDelete": "Delete this work?",
  "manage.deleteFail": "Delete failed",
  "manage.cancel": "Cancel",
  "manage.save": "Save",
  "manage.coverUploading": "Uploading...",
  "manage.messagesTitle": "Messages",
  "manage.messagesEmpty": "No messages",
  "manage.messagesFilterAll": "All",
  "manage.messagesFilterPending": "Pending",
  "manage.messagesFilterReplied": "Replied",
  "manage.messagesPending": "Pending",
  "manage.messagesReply": "Reply",
  "manage.messagesReplyAgain": "Reply again",
  "manage.messagesReplyTitle": "Reply to message",
  "manage.messagesReplyingTo": "Replying to",
  "manage.messagesSend": "Send",
  "manage.messagesSending": "Sending...",
  "manage.messagesReplyFail": "Reply failed, please retry",
  "manage.messagesDelete": "Delete",
  "manage.messagesDeleteConfirm":
    "Delete this message and its replies?",
  "manage.messagesDeleteFail": "Delete failed",

  "works.tabs.all": "All",
  "works.tabs.video": "Videos",
  "works.tabs.article": "Articles",
  "works.empty": "No works yet. They will appear here once published.",
  "works.emptyFilter": "No works in this category",

  "sidebar.title": "Categories",
  "sidebar.all": "All",

  "card.article": "Article",
  "card.video": "Video",

  "like": "Like {n}",
  "comments": "Comments ({n})",
  "likeAlert": "Please log in before liking",
  "commentPh": "Write a comment…",
  "commentSubmit": "Post Comment",
  "commentLoginPre": "Please",
  "commentLogin": "log in with Gitee",
  "commentLoginPost": "to comment.",
  "commentEmpty": "No comments yet. Be the first!",

  "copy.copied": "Copied",
  "copy.copy": "Copy",

  "preview.placeholder": "Preview will show here...",

  "login.title": "Sign In",
  "login.desc": "Creators sign in with password; visitors with GitHub / Gitee.",
  "login.github": "Sign in with GitHub",
  "login.gitee": "Sign in with Gitee",
  "login.creator": "Creator",
  "login.passwordLabel": "Creator Password",
  "login.passwordPh": "Enter creator password",
  "login.submit": "Sign In",
  "login.submitting": "Signing in...",
  "login.loading": "Redirecting...",
  "login.fail": "Login failed",
  "login.networkError": "Network error",
  "login.close": "Close",
  "login.or": "or",

  "lang.switch": "中",
  "lang.label": "Language",
  "lang.zh": "中文",
  "lang.hk": "粵語",
  "lang.en": "EN",

  "oauth.github_not_configured": "GitHub login is not configured (missing env vars).",
  "oauth.gitee_not_configured": "Gitee login is not configured (missing env vars).",
  "oauth.oauth_state": "Login verification failed, please retry.",
  "oauth.oauth_token": "Failed to get authorization, please retry.",
  "oauth.oauth_user": "Failed to get user info, please retry.",
  "oauth.oauth_fail":
    "Authorization API error, usually because the local network cannot reach the OAuth provider. Check your network or config and retry.",
};

export const localeDict: Record<Locale, Dict> = { zh, hk, en };

// 纯函数翻译（客户端 / 服务端通用，不依赖 next/headers）
export function translate(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>
): string {
  let s = localeDict[locale][key] ?? localeDict.zh[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

export function createT(locale: Locale) {
  return (key: string, vars?: Record<string, string | number>) =>
    translate(locale, key, vars);
}
