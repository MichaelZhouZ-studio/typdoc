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
  columns: 3,
  table.header([列一], [列二], [列三]),
  [甲],
  [],
  [丙],
  [丁],
  [戊],
  [己],
)
