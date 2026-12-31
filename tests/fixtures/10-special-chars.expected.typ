#import "@preview/pointless-size:0.1.3": zh, zihao
#set document(title: "示例文档")
#set page(paper: "a4", margin: (x: 2.5cm, y: 2.5cm))
#set text(
  font: ("DengXian", "SimSun", "Noto Serif SC"),
  lang: "zh",
  region: "CN",
  size: zh(5),
)
#set par(justify: true, first-line-indent: (amount: 2em, all: true))

特殊：\# \$ \[ \] \= \@ \< \> \\ 结束

加粗#strong[词中]加粗后续

第一行\
第二行，连续   空格，引号“双”‘单’《书名》

\= 不是标题

\- 不是列表

\+ 也不是列表

1\. 不是有序列表

\/\/ 不是注释 \/\* 也不是 \*\/ \-\- 不是破折号 \~ 不是波浪号 \` 不是代码

#emph[#strong[全部字符 \*\#\$\[\]\=\_\@\<\>\\ 连写]]
