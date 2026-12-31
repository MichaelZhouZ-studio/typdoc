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

= 目录

#outline(title: [目录], depth: 3, indent: auto)

#pagebreak()

分页后正文

#quote[引用内容 \#1]

```
const a = 1;
console.log(a);
```
