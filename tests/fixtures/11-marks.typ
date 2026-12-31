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

普通#emph[#strong[粗斜]]#strike[#underline[#highlight[下划线删除线高亮]]]#text(font: "SimSun")[#text(size: 14pt)[#text(fill: rgb("#c0392b"))[彩色大字]]]#link("https://example.com/x?y=1")[#strong[链接加粗]]
