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

#table(
  columns: 2,
  table.header([外层], [说明]),
  [单元甲

单元甲第二段],
  [内文

#table(
  columns: 2,
  [内甲],
  [内乙],
  [内丙],
  [内丁],
)],
)
