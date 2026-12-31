/**
 * v0.1.8 幂等性矩阵样本（verify-core 与 tests/fixtures 生成共用）。
 * 覆盖：空文档、默认空白、中文/混排、多级标题、3 层嵌套列表、表格（空单元格）、
 * 图片题注、行内/块级公式、脚注/链接、特殊字符全集、marks 组合、目录/分页符、空标题/空题注。
 * 文件名与内容均不使用「测试」类关键词，避免与残留扫描断言冲突。
 */

export function createIdempotencySamples() {
  const T = (text, marks) => ({ type: 'text', text, ...(marks ? { marks } : {}) });
  const P = (...content) => ({ type: 'paragraph', content });
  const H = (level, text) => ({ type: 'heading', attrs: { level }, content: [T(text)] });
  const D = (...content) => ({ type: 'doc', content });
  const bullet = (...items) => ({
    type: 'bulletList',
    content: items.map((content) => ({ type: 'listItem', content: Array.isArray(content) ? content : [content] })),
  });
  const ordered = (...items) => ({
    type: 'orderedList',
    content: items.map((content) => ({ type: 'listItem', content: Array.isArray(content) ? content : [content] })),
  });

  return [
    {
      name: '01-empty',
      doc: D(),
    },
    {
      name: '02-default-blank',
      doc: D(H(1, '未命名 2'), P(T('在这里开始输入正文。'))),
    },
    {
      name: '03-plain-cjk',
      doc: D(
        P(T('你好世界，这是中文排版样本。Hello world 2026! 全角：ＡＢＣ１２３，。？！')),
        P(T('第二段包含英文 mixed text 与数字 12345，标点（括号）「引号」《书名号》。')),
      ),
    },
    {
      name: '04-headings-list',
      doc: D(
        H(1, '一级标题'),
        H(2, '二级标题'),
        H(3, '三级标题'),
        H(1, '连续标题'),
        bullet(P(T('标题后列表项')), P(T('第二项'))),
      ),
    },
    {
      name: '05-nested-lists',
      doc: D(
        bullet(
          [
            P(T('第一层甲')),
            bullet([
              P(T('第二层乙')),
              ordered([P(T('第三层丙'))], [P(T('第三层丁'))]),
              P(T('第二层己')),
            ]),
          ],
          [P(T('第一层戊'))],
        ),
      ),
    },
    {
      name: '06-table-empty-cells',
      doc: D({
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [P(T('列一'))] },
              { type: 'tableHeader', content: [P(T('列二'))] },
              { type: 'tableHeader', content: [P(T('列三'))] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [P(T('甲'))] },
              { type: 'tableCell', content: [P()] },
              { type: 'tableCell', content: [P(T('丙'))] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [P(T('丁'))] },
              { type: 'tableCell', content: [P(T('戊'))] },
              { type: 'tableCell', content: [P(T('己'))] },
            ],
          },
        ],
      }),
    },
    {
      name: '07-image-caption',
      doc: D({
        type: 'image',
        attrs: { relPath: 'assets/pic.png', src: 'assets/pic.png', width: '60%', caption: '题注 示意图' },
      }),
    },
    {
      name: '08-math-inline-block',
      doc: D(
        P(T('行内公式 '), { type: 'typstMath', attrs: { formula: 'a^2 + b^2 = c^2' } }, T('，后续文字。')),
        P({ type: 'typstMath', attrs: { formula: 'sum_(i=1)^n i = (n(n+1))/2' } }),
      ),
    },
    {
      name: '09-footnote-link',
      doc: D(
        P(
          T('正文'),
          { type: 'typstFootnote', attrs: { text: '脚注内容 *重点*' } },
          T('与'),
          T('链接文字', [{ type: 'link', attrs: { href: 'https://example.com/a?b=1&c=2' } }, { type: 'bold' }]),
          T('完。'),
        ),
      ),
    },
    {
      name: '10-special-chars',
      doc: D(
        P(T('特殊：# $ [ ] = @ < > \\ 结束')),
        P(T('加粗'), T('词中', [{ type: 'bold' }]), T('加粗后续')),
        P(T('第一行'), { type: 'hardBreak' }, T('第二行，连续   空格，引号“双”‘单’《书名》')),
        P(T('= 不是标题')),
        P(T('- 不是列表')),
        P(T('+ 也不是列表')),
        P(T('1. 不是有序列表')),
        P(T('// 不是注释 /* 也不是 */ -- 不是破折号 ~ 不是波浪号 ` 不是代码')),
        P(
          T('全部字符 *#$[]=_@<>\\ 连写', [
            { type: 'bold' },
            { type: 'italic' },
          ]),
        ),
      ),
    },
    {
      name: '11-marks',
      doc: D(
        P(
          T('普通'),
          T('粗斜', [{ type: 'bold' }, { type: 'italic' }]),
          T('下划线删除线高亮', [{ type: 'underline' }, { type: 'strike' }, { type: 'highlight' }]),
          T('彩色大字', [{ type: 'textStyle', attrs: { color: '#c0392b', fontSize: '14pt', fontFamily: 'SimSun' } }]),
          T('链接加粗', [{ type: 'link', attrs: { href: 'https://example.com/x?y=1' } }, { type: 'bold' }]),
        ),
      ),
    },
    {
      name: '12-toc-pagebreak',
      doc: D(
        H(1, '目录'),
        { type: 'tocBlock', attrs: { title: '目录', depth: 3, indent: 'auto' } },
        { type: 'pageBreak' },
        P(T('分页后正文')),
        { type: 'blockquote', content: [P(T('引用内容 #1'))] },
        { type: 'codeBlock', content: [T('const a = 1;\nconsole.log(a);')] },
      ),
    },
    {
      name: '13-empty-heading-image',
      doc: D(
        { type: 'heading', attrs: { level: 2 }, content: [] },
        P(),
        { type: 'image', attrs: { relPath: 'assets/a.png', caption: '' } },
      ),
    },
    {
      // v0.1.9 表格进阶：表头 repeat + 合并单元格 + 列宽 + 行高 + 垂直对齐 + 表格对齐
      name: '14-table-merged-cells',
      doc: D({
        type: 'table',
        attrs: { tableWidth: { value: 60, unit: '%' }, tableAlign: 'center' },
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [P(T('列一'))] },
              { type: 'tableHeader', content: [P(T('列二'))] },
              { type: 'tableHeader', content: [P(T('列三'))] },
            ],
          },
          {
            type: 'tableRow',
            attrs: { rowHeightPt: 40, rowHeightRule: 'min' },
            content: [
              { type: 'tableCell', attrs: { colspan: 2, colwidth: [96, 120] }, content: [P(T('合并甲乙'))] },
              { type: 'tableCell', attrs: { verticalAlign: 'middle' }, content: [P(T('丙'))] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [P(T('丁'))] },
              { type: 'tableCell', content: [P(T('戊'))] },
              { type: 'tableCell', attrs: { rowspan: 2 }, content: [P(T('己'))] },
            ],
          },
          {
            type: 'tableRow',
            content: [{ type: 'tableCell', content: [P(T('辛'))] }, { type: 'tableCell', content: [P(T('壬'))] }],
          },
        ],
      }),
    },
    {
      // v0.1.9 表格进阶：单元格多段内容 + 嵌套表格 2 层
      name: '15-table-nested',
      doc: D({
        type: 'table',
        content: [
          { type: 'tableRow', content: [{ type: 'tableHeader', content: [P(T('外层'))] }, { type: 'tableHeader', content: [P(T('说明'))] }] },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [P(T('单元甲')), P(T('单元甲第二段'))] },
              {
                type: 'tableCell',
                content: [
                  P(T('内文')),
                  {
                    type: 'table',
                    content: [
                      { type: 'tableRow', content: [{ type: 'tableCell', content: [P(T('内甲'))] }, { type: 'tableCell', content: [P(T('内乙'))] }] },
                      { type: 'tableRow', content: [{ type: 'tableCell', content: [P(T('内丙'))] }, { type: 'tableCell', content: [P(T('内丁'))] }] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    },
    {
      // v0.1.9 表格进阶：表头「不在各页顶端重复」+ 跨行合并 + 替代文字（仅 sidecar，不进 .typ）
      name: '16-table-header-no-repeat',
      doc: D({
        type: 'table',
        content: [
          {
            type: 'tableRow',
            attrs: { headerRepeat: false },
            content: [
              { type: 'tableHeader', attrs: { altTitle: '摘要列' }, content: [P(T('项目'))] },
              { type: 'tableHeader', content: [P(T('数值'))] },
            ],
          },
          { type: 'tableRow', content: [{ type: 'tableCell', content: [P(T('合计'))] }, { type: 'tableCell', content: [P(T('42'))] }] },
        ],
      }),
    },
    {
      // v0.1.9 表格进阶：无表头紧凑表 + 行高固定值 + 左缩进
      name: '17-table-no-header-indent',
      doc: D({
        type: 'table',
        attrs: { indentLeftPt: 12 },
        content: [
          { type: 'tableRow', attrs: { rowHeightPt: 30, rowHeightRule: 'fixed', allowBreakAcrossPages: false }, content: [{ type: 'tableCell', content: [P(T('甲'))] }, { type: 'tableCell', content: [P(T('乙'))] }] },
          { type: 'tableRow', content: [{ type: 'tableCell', content: [P(T('丙'))] }, { type: 'tableCell', content: [P(T('丁'))] }] },
        ],
      }),
    },
  ];
}
