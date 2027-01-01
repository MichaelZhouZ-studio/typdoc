//! v0.1.11 W4：`.docx ↔ .typz/.typ` 互操作最小闭环（P1-1~P1-4）。
//!
//! 方案遵循 `docs/docx-interop-assessment.md` 的结论（主路径 B+C）：
//! - 导入：自写最小 OOXML 子集解析（`word/document.xml` + `word/_rels/document.xml.rels`
//!   + `word/numbering.xml` 的 numFmt + `word/media/*` + `word/footnotes.xml`），
//!   映射到 TipTap 文档模型 JSON（与 `src/editor/typstModel.ts` 节点形态一致）。
//! - 导出：从模型 JSON **直出**最小 OOXML 包（不靠 Typst 渲染反推），Word/WPS/LibreOffice 可打开。
//! - 转换报告：`ConversionReport`（JSON），前端渲染为可读对话框；降级项逐条列出不静默丢。
//! - 安全：zip 条目数 / 单条目与总解压体积上限 + `enclosed_name()` 防路径穿越；损坏文件给明确错误。
//!
//! XML 解析为本模块自写的最小 DOM（受控子集，非通用解析器）：实体解码、CDATA、注释与
//! 处理指令跳过；元素按本地名（去命名空间前缀）匹配。

use serde::{Deserialize, Serialize};
use tauri::Manager;
use std::collections::HashMap;
use std::io::{Cursor, Read};
use std::path::{Path, PathBuf};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

// ---------------------------------------------------------------------------
// 安全限制（P1-1.4：防 zip 炸弹与路径穿越）
// ---------------------------------------------------------------------------

/// 允许打开的 .docx 文件体积上限（压缩后）。
const MAX_FILE_BYTES: u64 = 200 * 1024 * 1024;
/// 允许的 zip 条目数上限。
const MAX_ENTRIES: usize = 4096;
/// 单条目解压体积上限。
const MAX_ENTRY_UNCOMPRESSED: u64 = 128 * 1024 * 1024;
/// 全部条目解压总量上限。
const MAX_TOTAL_UNCOMPRESSED: u64 = 512 * 1024 * 1024;

// ---------------------------------------------------------------------------
// 最小 XML DOM
// ---------------------------------------------------------------------------

#[derive(Debug, Clone)]
enum XmlNode {
    El(XmlEl),
    Text(String),
}

#[derive(Debug, Clone)]
struct XmlEl {
    /// 去掉命名空间前缀的本地名（`w:p` → `p`）。
    name: String,
    attrs: Vec<(String, String)>,
    children: Vec<XmlNode>,
}

impl XmlEl {
    fn attr(&self, name: &str) -> Option<&str> {
        self.attrs.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str())
    }
    /// 带命名空间前缀的属性（w:val / r:embed）。
    fn attr_w(&self, name: &str) -> Option<&str> {
        self.attrs
            .iter()
            .find(|(k, _)| k == name || k.ends_with(&format!(":{name}")))
            .map(|(_, v)| v.as_str())
    }
    fn children(&self, name: &str) -> Vec<&XmlEl> {
        self.children
            .iter()
            .filter_map(|c| match c {
                XmlNode::El(e) if e.name == name => Some(e),
                _ => None,
            })
            .collect()
    }
    fn first(&self, name: &str) -> Option<&XmlEl> {
        self.children.iter().find_map(|c| match c {
            XmlNode::El(e) if e.name == name => Some(e),
            _ => None,
        })
    }
    fn find_deep(&self, name: &str) -> Option<&XmlEl> {
        if self.name == name {
            return Some(self);
        }
        for c in &self.children {
            if let XmlNode::El(e) = c {
                if let Some(found) = e.find_deep(name) {
                    return Some(found);
                }
            }
        }
        None
    }
    /// 根元素自身即是 name（如 document.xml.rels 的根就是 Relationships）时也返回。
    fn root_or_children<'a>(&'a self, name: &'a str) -> Vec<&'a XmlEl> {
        if self.name == name {
            vec![self]
        } else {
            self.children(name)
        }
    }
    #[allow(dead_code)]
    fn own_text(&self) -> String {
        self.children
            .iter()
            .filter_map(|c| match c {
                XmlNode::Text(t) => Some(t.clone()),
                _ => None,
            })
            .collect()
    }
    fn deep_text(&self) -> String {
        let mut out = String::new();
        for c in &self.children {
            match c {
                XmlNode::Text(t) => out.push_str(t),
                XmlNode::El(e) => out.push_str(&e.deep_text()),
            }
        }
        out
    }
}

fn decode_entities(s: &str) -> String {
    if !s.contains('&') {
        return s.to_string();
    }
    let mut out = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(idx) = rest.find('&') {
        out.push_str(&rest[..idx]);
        let tail = &rest[idx..];
        let Some(semi) = tail.find(';') else {
            out.push('&');
            rest = &tail[1..];
            continue;
        };
        let ent = &tail[1..semi];
        let decoded = match ent {
            "amp" => Some("&".to_string()),
            "lt" => Some("<".to_string()),
            "gt" => Some(">".to_string()),
            "quot" => Some("\"".to_string()),
            "apos" => Some("'".to_string()),
            _ => {
                if let Some(hex) = ent.strip_prefix("#x").or_else(|| ent.strip_prefix("#X")) {
                    u32::from_str_radix(hex, 16).ok().and_then(char::from_u32).map(|c| c.to_string())
                } else if let Some(dec) = ent.strip_prefix('#') {
                    dec.parse::<u32>().ok().and_then(char::from_u32).map(|c| c.to_string())
                } else {
                    None
                }
            }
        };
        match decoded {
            Some(d) => {
                out.push_str(&d);
                rest = &tail[semi + 1..];
            }
            None => {
                out.push('&');
                rest = &tail[1..];
            }
        }
    }
    out.push_str(rest);
    out
}

/// 解析 XML 为最小 DOM（根元素）。命名空间声明按普通属性跳过。
fn parse_xml(src: &str) -> Result<XmlEl, String> {
    let bytes = src.as_bytes();
    let mut pos = 0usize;
    let mut stack: Vec<XmlEl> = Vec::new();
    let mut root: Option<XmlEl> = None;
    let push_text = |stack: &mut Vec<XmlEl>, text: &str| {
        if !text.trim().is_empty() {
            if let Some(top) = stack.last_mut() {
                top.children.push(XmlNode::Text(text.to_string()));
            }
        }
    };
    while pos < bytes.len() {
        let rest = &src[pos..];
        let Some(lt) = rest.find('<') else {
            push_text(&mut stack, rest.trim());
            break;
        };
        if lt > 0 {
            push_text(&mut stack, &decode_entities(&rest[..lt]));
        }
        let after = &rest[lt..];
        if after.starts_with("<?") || after.starts_with("<!") {
            if after.starts_with("<![CDATA[") {
                let Some(cd_end) = after.find("]]>") else {
                    return Err("CDATA 未闭合".to_string());
                };
                if let Some(top) = stack.last_mut() {
                    top.children.push(XmlNode::Text(after[9..cd_end].to_string()));
                }
                pos += lt + cd_end + 3;
                continue;
            }
            let Some(end_rel) = after.find('>') else { break };
            pos += lt + end_rel + 1;
            continue;
        }
        let tag_end_rel = after.find('>').ok_or_else(|| "XML 标签未闭合".to_string())?;
        let tag = &after[1..tag_end_rel];
        pos += lt + tag_end_rel + 1;
        if let Some(closing) = tag.strip_prefix('/') {
            let popped = stack.pop().ok_or_else(|| format!("XML 结构错误：多余的闭合标签 </{closing}>"))?;
            match stack.last_mut() {
                Some(top) => top.children.push(XmlNode::El(popped)),
                None => root = Some(popped),
            }
            continue;
        }
        let self_closing = tag.ends_with('/');
        let tag_body = tag.trim_end_matches('/');
        let name_end = tag_body
            .char_indices()
            .find(|(_, c)| c.is_whitespace())
            .map(|(i, _)| i)
            .unwrap_or(tag_body.len());
        let raw_name = &tag_body[..name_end];
        let name = raw_name.rsplit(':').next().unwrap_or(raw_name).to_string();
        let mut el = XmlEl { name, attrs: Vec::new(), children: Vec::new() };
        let attr_str = &tag_body[name_end..];
        let mut ap = 0usize;
        while ap < attr_str.len() {
            let segment = &attr_str[ap..];
            let Some(eq) = segment.find('=') else { break };
            let key_raw = segment[..eq].trim();
            if key_raw.is_empty() {
                break;
            }
            let key = key_raw.rsplit(':').next().unwrap_or(key_raw).to_string();
            let rest = &segment[eq + 1..];
            let trimmed = rest.trim_start();
            let quote = match trimmed.chars().next() {
                Some(q) if q == '"' || q == '\'' => q,
                _ => break,
            };
            let lead = rest.len() - trimmed.len();
            let value_rest = &rest[lead + 1..];
            let Some(end) = value_rest.find(quote) else {
                return Err("XML 属性值未闭合".to_string());
            };
            el.attrs.push((key, decode_entities(&value_rest[..end])));
            ap += eq + 1 + lead + 1 + end + 1;
        }
        if self_closing {
            match stack.last_mut() {
                Some(top) => top.children.push(XmlNode::El(el)),
                None => root = Some(el),
            }
        } else {
            stack.push(el);
        }
    }
    if !stack.is_empty() {
        return Err("XML 标签未全部闭合".to_string());
    }
    root.ok_or_else(|| "XML 缺少根元素".to_string())
}

fn escape_xml(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(c),
        }
    }
    out
}

// ---------------------------------------------------------------------------
// 转换报告（P1-3）
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversionIssue {
    pub severity: String,
    pub kind: String,
    #[serde(rename = "where")]
    pub location: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ConversionReport {
    pub direction: String,
    pub total_blocks: usize,
    pub converted: usize,
    pub degraded: usize,
    pub dropped: usize,
    pub issues: Vec<ConversionIssue>,
}

impl ConversionReport {
    fn issue(&mut self, severity: &str, kind: &str, location: &str, message: &str) {
        self.issues.push(ConversionIssue {
            severity: severity.into(),
            kind: kind.into(),
            location: location.into(),
            message: message.into(),
        });
        if severity == "warn" {
            self.degraded += 1;
        }
    }
}

// ---------------------------------------------------------------------------
// zip 容器安全读取
// ---------------------------------------------------------------------------

fn read_all_entries(bytes: &[u8]) -> Result<HashMap<String, Vec<u8>>, String> {
    let mut archive = ZipArchive::new(Cursor::new(bytes))
        .map_err(|e| format!("无法解析 .docx（损坏的 ZIP 容器）: {e}"))?;
    if archive.len() > MAX_ENTRIES {
        return Err(format!("zip 条目数超过上限（{} > {}），疑似 zip 炸弹，已拒绝", archive.len(), MAX_ENTRIES));
    }
    let mut total: u64 = 0;
    let mut names: Vec<String> = Vec::new();
    for i in 0..archive.len() {
        let entry = archive.by_index_raw(i).map_err(|e| format!("读取 zip 条目失败: {e}"))?;
        if entry.size() > MAX_ENTRY_UNCOMPRESSED {
            return Err(format!("条目 {} 解压体积超限，已拒绝", entry.name()));
        }
        total += entry.size();
        if total > MAX_TOTAL_UNCOMPRESSED {
            return Err("zip 解压总量超限（疑似 zip 炸弹），已拒绝导入".to_string());
        }
        if entry.enclosed_name().is_none() {
            return Err(format!("检测到非法路径条目（疑似路径穿越）：{}", entry.name()));
        }
        names.push(entry.name().to_string());
    }
    let mut map = HashMap::new();
    for name in names {
        let mut buf = Vec::new();
        if let Ok(mut entry) = archive.by_name(&name) {
            entry.read_to_end(&mut buf).map_err(|e| format!("读取条目 {name} 失败: {e}"))?;
            map.insert(name, buf);
        }
    }
    Ok(map)
}

fn media_ext(target: &str) -> Option<String> {
    let lower = target.to_ascii_lowercase();
    ["png", "jpg", "jpeg", "gif", "bmp", "webp"]
        .iter()
        .find(|ext| lower.ends_with(&format!(".{ext}")))
        .map(|s| s.to_string())
}

// ---------------------------------------------------------------------------
// 导入：.docx → 模型 JSON
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocxImportResult {
    pub doc_name: String,
    pub model: serde_json::Value,
    pub assets_dir: Option<String>,
    pub page_setup: Option<serde_json::Value>,
    pub report: ConversionReport,
}

struct NumberingFmt {
    /// numId → 是否有序（由 abstractNum 首层 numFmt 决定）。
    ordered_by_num: HashMap<i64, bool>,
}

fn empty_paragraph() -> serde_json::Value {
    serde_json::json!({ "type": "paragraph", "content": [] })
}

fn text_node(text: &str, marks: &[serde_json::Value]) -> serde_json::Value {
    let mut node = serde_json::json!({ "type": "text", "text": text });
    if !marks.is_empty() {
        node["marks"] = serde_json::Value::Array(marks.to_vec());
    }
    node
}

fn run_marks(rpr: Option<&XmlEl>) -> Vec<serde_json::Value> {
    let mut marks: Vec<serde_json::Value> = Vec::new();
    if let Some(rpr) = rpr {
        let flag_on = |el: &XmlEl| -> bool {
            match el.attr_w("val") {
                Some(v) => v != "0" && v != "false" && v != "none",
                None => true,
            }
        };
        if rpr.first("b").map(flag_on).unwrap_or(false) {
            marks.push(serde_json::json!({ "type": "bold" }));
        }
        if rpr.first("i").map(flag_on).unwrap_or(false) {
            marks.push(serde_json::json!({ "type": "italic" }));
        }
        if rpr.first("u").map(flag_on).unwrap_or(false) {
            marks.push(serde_json::json!({ "type": "underline" }));
        }
        if rpr.first("strike").map(flag_on).unwrap_or(false) {
            marks.push(serde_json::json!({ "type": "strike" }));
        }
        if rpr.first("highlight").is_some() {
            marks.push(serde_json::json!({ "type": "highlight" }));
        }
        if let Some(color) = rpr.first("color").and_then(|c| c.attr_w("val")) {
            let c = color.trim_start_matches('#');
            if !c.is_empty() && c.ne("auto") {
                marks.push(serde_json::json!({ "type": "color", "attrs": { "color": format!("#{c}") } }));
            }
        }
        if let Some(sz) = rpr.first("sz").and_then(|s| s.attr_w("val")) {
            if let Ok(half) = sz.parse::<f64>() {
                let pt = half / 2.0;
                marks.push(serde_json::json!({ "type": "fontSize", "attrs": { "pt": pt } }));
            }
        }
        if let Some(fonts) = rpr.first("rFonts") {
            let east = fonts.attr_w("eastAsia").or_else(|| fonts.attr_w("ascii")).or_else(|| fonts.attr_w("hAnsi"));
            if let Some(f) = east {
                if !f.is_empty() {
                    marks.push(serde_json::json!({ "type": "fontFamily", "attrs": { "font": f } }));
                }
            }
        }
    }
    marks
}

/// 解析段落的行内内容。返回 (inline 节点, 是否含分页符)。
#[allow(clippy::too_many_arguments)]
fn parse_inline(
    el: &XmlEl,
    media: &HashMap<String, Vec<u8>>,
    rels: &HashMap<String, String>,
    footnotes: &HashMap<String, String>,
    report: &mut ConversionReport,
    location: &str,
    toc_flag: &mut bool,
) -> (Vec<serde_json::Value>, bool) {
    let mut out: Vec<serde_json::Value> = Vec::new();
    let mut has_page_break = false;
    for child in &el.children {
        let XmlNode::El(e) = child else { continue };
        match e.name.as_str() {
            "pPr" => {}
            "r" => {
                let marks = run_marks(e.first("rPr"));
                for rc in &e.children {
                    let XmlNode::El(re) = rc else { continue };
                    match re.name.as_str() {
                        "t" => {
                            let text = re.deep_text();
                            if !text.is_empty() {
                                out.push(text_node(&text, &marks));
                            }
                        }
                        "tab" => out.push(text_node("\t", &marks)),
                        "br" => {
                            if re.attr_w("type") == Some("page") {
                                has_page_break = true;
                            } else {
                                out.push(serde_json::json!({ "type": "hardBreak" }));
                            }
                        }
                        "footnoteReference" => {
                            let id = re.attr_w("id").unwrap_or("").to_string();
                            match footnotes.get(&id) {
                                Some(ftext) => out.push(serde_json::json!({ "type": "typstFootnote", "attrs": { "text": ftext } })),
                                None => report.issue("warn", "footnote", location, "脚注引用无法定位，已降级忽略"),
                            }
                        }
                        "drawing" => {
                            match re.find_deep("blip").and_then(|b| b.attr_w("embed").map(|s| s.to_string())) {
                                Some(rid) => match rels.get(&rid) {
                                    Some(target) => {
                                        out.push(serde_json::json!({ "type": "image", "attrs": { "relPath": format!("assets/{target}"), "caption": "" } }));
                                    }
                                    None => report.issue("warn", "image", location, "图片引用关系缺失，已降级忽略"),
                                },
                                None => report.issue("warn", "image", location, "图片缺少 blip 引用，已降级忽略"),
                            }
                        }
                        "pict" | "object" => {
                            let text = e.deep_text();
                            out.push(serde_json::json!({ "type": "text", "text": format!("[未支持的嵌入对象（文本框/形状/OLE），原位置降级保留] {}", text.trim()) }));
                            report.issue("warn", "embedded-object", location, "文本框/形状/OLE 对象已降级为占位文本");
                        }
                        _ => {}
                    }
                }
            }
            "hyperlink" => {
                let rid = e.attr_w("id").unwrap_or("").to_string();
                let anchor = e.attr_w("anchor").is_some();
                let (inner, pb) = parse_inline(e, media, rels, footnotes, report, location, toc_flag);
                has_page_break |= pb;
                if let Some(target) = rels.get(&rid) {
                    for mut node in inner {
                        if node["type"] == "text" {
                            let mut ms = node["marks"].as_array().cloned().unwrap_or_default();
                            ms.push(serde_json::json!({ "type": "link", "attrs": { "href": target } }));
                            node["marks"] = serde_json::Value::Array(ms);
                        }
                        out.push(node);
                    }
                } else if anchor {
                    out.extend(inner);
                    report.issue("warn", "hyperlink", location, "文内书签链接无法映射为 URL，已保留文本");
                } else {
                    out.extend(inner);
                }
            }
            "instrText" | "fldChar" | "fldSimple" => {
                let instr = e.deep_text() + e.attr_w("instr").unwrap_or("");
                if instr.to_uppercase().contains("TOC") && !*toc_flag {
                    *toc_flag = true;
                    report.issue("warn", "field", location, "TOC 域已导入为普通文本，请在 TypDoc 中用「引用 → 目录」重建");
                }
            }
            _ => {}
        }
    }
    (out, has_page_break)
}

fn heading_level_from_style(style: &str) -> Option<i64> {
    let lower = style.to_ascii_lowercase();
    for lv in 1..=6i64 {
        if lower == format!("heading{lv}") {
            return Some(lv.min(3));
        }
    }
    if lower == "title" {
        return Some(1);
    }
    None
}

/// 段落 → 模型块；含分页符时返回 (文本块, Some(pageBreak))。
#[allow(clippy::too_many_arguments)]
fn parse_paragraph(
    p: &XmlEl,
    media: &HashMap<String, Vec<u8>>,
    rels: &HashMap<String, String>,
    footnotes: &HashMap<String, String>,
    numbering: &NumberingFmt,
    report: &mut ConversionReport,
    toc_flag: &mut bool,
) -> (Option<serde_json::Value>, Option<serde_json::Value>, Option<(i64, bool)>) {
    let mut list: Option<(i64, bool)> = None;
    let mut style = String::new();
    if let Some(ppr) = p.first("pPr") {
        if let Some(pstyle) = ppr.first("pStyle").and_then(|s| s.attr_w("val")) {
            style = pstyle.to_string();
        }
        if let Some(numpr) = ppr.first("numPr") {
            let ilvl = numpr.first("ilvl").and_then(|i| i.attr_w("val")).and_then(|v| v.parse::<i64>().ok()).unwrap_or(0);
            let numid = numpr.first("numId").and_then(|i| i.attr_w("val")).and_then(|v| v.parse::<i64>().ok()).unwrap_or(0);
            if numid > 0 {
                list = Some((ilvl.clamp(0, 5), numbering.ordered_by_num.get(&numid).copied().unwrap_or(false)));
            }
        }
    }
    let (inline, has_page_break) = parse_inline(p, media, rels, footnotes, report, "正文", toc_flag);
    let node = if let Some(level) = heading_level_from_style(&style) {
        serde_json::json!({ "type": "heading", "attrs": { "level": level }, "content": inline })
    } else if let Some((depth, ordered)) = list {
        serde_json::json!({
            "type": "listItemStub",
            "attrs": { "depth": depth, "ordered": ordered },
            "content": [{ "type": "paragraph", "content": inline }],
        })
    } else {
        let mut attrs = serde_json::Map::new();
        if let Some(jc) = p.first("pPr").and_then(|pp| pp.first("jc")).and_then(|j| j.attr_w("val")) {
            let align = match jc {
                "center" => "center",
                "right" | "end" => "right",
                "both" | "justify" => "justify",
                _ => "left",
            };
            if align != "left" {
                attrs.insert("textAlign".into(), serde_json::json!(align));
            }
        }
        serde_json::json!({ "type": "paragraph", "attrs": attrs, "content": inline })
    };
    let page_break = if has_page_break { Some(serde_json::json!({ "type": "pageBreak" })) } else { None };
    // 独图段落提升：段落只含一个 image 行内节点时，提升为块级 image（与 TypDoc 模型约定一致）
    let node = {
        let is_solo_image = node["type"] == "paragraph"
            && node["content"].as_array().map(|c| c.len() == 1 && c[0]["type"] == "image").unwrap_or(false);
        if is_solo_image {
            let mut img = node["content"][0].clone();
            if let Some(obj) = img["attrs"].as_object_mut() {
                // 段落对齐（如居中）对图片无 Typst 直接对应；忽略但保留题注通道
                let _ = obj;
            }
            img
        } else {
            node
        }
    };
    (Some(node), page_break, list)
}

fn twips_to_px(twips: i64) -> i64 {
    ((twips as f64) / 15.0).round() as i64
}

/// 表格解析：支持 gridSpan（colspan）、vMerge（rowspan）、嵌套表格、列宽、垂直对齐、表头行。
///
/// 算法：每行按 raw cursor（gridSpan 累加）给格定位；vMerge continue 格跳过不产出；
/// vMerge restart 格向下数「后续行在起点列无格」的行数得到 rowspan；装配时对既非
/// restart 覆盖、又缺失的列补空格（防御 ragged 行）。
#[allow(clippy::too_many_arguments)]
fn parse_table(
    tbl: &XmlEl,
    media: &HashMap<String, Vec<u8>>,
    rels: &HashMap<String, String>,
    footnotes: &HashMap<String, String>,
    numbering: &NumberingFmt,
    report: &mut ConversionReport,
    depth: usize,
    toc_flag: &mut bool,
) -> Option<serde_json::Value> {
    if depth >= 2 {
        report.issue("warn", "table-nesting", "表格", "嵌套表格超过 2 层，更深层的已降级忽略");
        return None;
    }
    struct Placed {
        start: usize,
        span: usize,
        cell: serde_json::Value,
        restart: bool,
    }
    let mut rows_placed: Vec<Vec<Placed>> = Vec::new();
    let mut header_flags: Vec<bool> = Vec::new();
    let _ = &header_flags;
    for tr in tbl.children("tr") {
        let header = tr.first("trPr").and_then(|p| p.first("tblHeader")).is_some();
        let mut placements: Vec<Placed> = Vec::new();
        let mut cursor = 0usize;
        // v0.1.11 修正：TipTap 模型的表头是「tableRow 内含 tableHeader 单元格」
        let header_row = tr.first("trPr").and_then(|p| p.first("tblHeader")).is_some();
        for tc in tr.children("tc") {
            let tcpr = tc.first("tcPr");
            let grid_span = tcpr
                .and_then(|p| p.first("gridSpan"))
                .and_then(|g| g.attr_w("val"))
                .and_then(|v| v.parse::<i64>().ok())
                .unwrap_or(1)
                .max(1) as usize;
            // vMerge：restart 记标记；continue/缺省 → 本格被上方合并吞掉，跳过
            let vmerge = tcpr.and_then(|p| p.first("vMerge"));
            let vmerge_restart = vmerge.map(|v| v.attr_w("val").map(|s| s == "restart").unwrap_or(false)).unwrap_or(false);
            let vmerge_continue = vmerge.is_some() && !vmerge_restart;
            if vmerge_continue {
                cursor += grid_span;
                continue;
            }
            // 单元格属性
            let mut attrs = serde_json::Map::new();
            if grid_span > 1 {
                attrs.insert("colspan".into(), serde_json::json!(grid_span));
            }
            if let Some(w) = tcpr
                .and_then(|p| p.first("tcW"))
                .and_then(|w| w.attr_w("w"))
                .and_then(|v| v.parse::<i64>().ok())
                .filter(|v| *v > 0)
            {
                let per = (twips_to_px(w) / grid_span as i64).max(24);
                attrs.insert("colwidth".into(), serde_json::json!((0..grid_span).map(|_| per).collect::<Vec<i64>>()));
            }
            if let Some(va) = tcpr.and_then(|p| p.first("vAlign")).and_then(|v| v.attr_w("val")) {
                let a = match va {
                    "center" => "middle",
                    "bottom" => "bottom",
                    _ => "top",
                };
                if a != "top" {
                    attrs.insert("verticalAlign".into(), serde_json::json!(a));
                }
            }
            // 内容：段落 + 嵌套表格
            let mut paras: Vec<serde_json::Value> = Vec::new();
            for child in &tc.children {
                if let XmlNode::El(e) = child {
                    match e.name.as_str() {
                        "p" => {
                            let (node, page_break, _) = parse_paragraph(e, media, rels, footnotes, numbering, report, toc_flag);
                            if let Some(n) = node {
                                paras.push(n);
                            }
                            if let Some(pb) = page_break {
                                paras.push(pb);
                            }
                        }
                        "tbl" => {
                            if let Some(t) = parse_table(e, media, rels, footnotes, numbering, report, depth + 1, toc_flag) {
                                paras.push(t);
                            }
                        }
                        _ => {}
                    }
                }
            }
            if paras.is_empty() {
                paras.push(empty_paragraph());
            }
            let cell_type = if header_row { "tableHeader" } else { "tableCell" };
            placements.push(Placed { start: cursor, span: grid_span, cell: serde_json::json!({ "type": cell_type, "attrs": attrs, "content": paras }), restart: vmerge_restart });
            cursor += grid_span;
        }
        rows_placed.push(placements);
        header_flags.push(header);
    }
    if rows_placed.is_empty() {
        return None;
    }
    // 列数：各行 raw cursor 最大值
    let col_count = rows_placed
        .iter()
        .map(|row| row.last().map(|p| p.start + p.span).unwrap_or(0))
        .max()
        .unwrap_or(1)
        .max(1);
    // rowspan：restart 格向下数「后续行在起点列无格」的行数
    let row_spans: Vec<Vec<i64>> = {
        let mut spans = Vec::with_capacity(rows_placed.len());
        for ri in 0..rows_placed.len() {
            let mut row_sp = Vec::with_capacity(rows_placed[ri].len());
            for p in &rows_placed[ri] {
                if !p.restart {
                    row_sp.push(1);
                    continue;
                }
                let mut span = 1i64;
                for r2 in ri + 1..rows_placed.len() {
                    let covered = rows_placed[r2].iter().any(|q| q.start < p.start + p.span && q.start + q.span > p.start);
                    if covered {
                        break;
                    }
                    span += 1;
                }
                row_sp.push(span);
            }
            spans.push(row_sp);
        }
        spans
    };
    for (ri, row) in rows_placed.iter_mut().enumerate() {
        for (ci, p) in row.iter_mut().enumerate() {
            let span = row_spans[ri][ci];
            if span > 1 {
                p.cell["attrs"]["rowspan"] = serde_json::json!(span);
            }
        }
    }
    // 装配：按起点列排序；对「既未被上方 rowspan 覆盖、又缺失」的列补空格
    let covered_by_rowspan = |ri: usize, col: usize| -> bool {
        for r0 in 0..ri {
            for p in &rows_placed[r0] {
                let rs = p.cell["attrs"]["rowspan"].as_i64().unwrap_or(1);
                if rs > 1 && (r0 + 1..r0 + rs as usize).contains(&ri) && p.start <= col && col < p.start + p.span {
                    return true;
                }
            }
        }
        false
    };
    let mut out_rows: Vec<serde_json::Value> = Vec::new();
    for (ri, row) in rows_placed.iter().enumerate() {
        let mut cells: Vec<serde_json::Value> = Vec::new();
        let mut col = 0usize;
        for p in row {
            while col < p.start {
                if !covered_by_rowspan(ri, col) {
                    cells.push(serde_json::json!({ "type": "tableCell", "attrs": {}, "content": [empty_paragraph()] }));
                }
                col += 1;
            }
            cells.push(p.cell.clone());
            col += p.span;
        }
        while col < col_count {
            if !covered_by_rowspan(ri, col) {
                cells.push(serde_json::json!({ "type": "tableCell", "attrs": {}, "content": [empty_paragraph()] }));
            }
            col += 1;
        }
        out_rows.push(serde_json::json!({ "type": "tableRow", "attrs": {}, "content": cells }));
    }
    // 表级列宽：tblGrid 全列显式时写入无格级 colwidth 的格
    let grid_widths: Vec<i64> = tbl
        .first("tblGrid")
        .map(|g| g.children("gridCol").iter().filter_map(|c| c.attr_w("w").and_then(|v| v.parse::<i64>().ok())).collect())
        .unwrap_or_default();
    if grid_widths.len() == col_count && grid_widths.iter().all(|w| *w > 0) {
        let px: Vec<i64> = grid_widths.iter().map(|w| twips_to_px(*w)).collect();
        for row in &mut out_rows {
            for cell in row["content"].as_array_mut().unwrap() {
                if cell["attrs"]["colwidth"].is_null() {
                    cell["attrs"]["colwidth"] = serde_json::json!(px);
                }
            }
        }
    }
    Some(serde_json::json!({ "type": "table", "attrs": {}, "content": out_rows }))
}

/// listItemStub → bulletList/orderedList 嵌套装配（递归下降；depth<0 为非列表块）。
fn assemble_lists(flow: Vec<(i64, bool, serde_json::Value)>) -> Vec<serde_json::Value> {
    let mut out: Vec<serde_json::Value> = Vec::new();
    let mut idx = 0usize;
    while idx < flow.len() {
        if flow[idx].0 < 0 {
            out.push(flow[idx].2.clone());
            idx += 1;
            continue;
        }
        let start_depth = flow[idx].0;
        let mut progressed = false;
        while idx < flow.len() && flow[idx].0 >= start_depth {
            let before = idx;
            if let Some(list) = build_list_level(&flow, &mut idx, start_depth) {
                out.push(list);
            }
            progressed |= idx > before;
            if !progressed && idx == before {
                // 防御：无法装配时按普通块消费
                out.push(flow[idx].2.clone());
                idx += 1;
                break;
            }
        }
        let _ = progressed;
    }
    out
}

fn build_list_level(flow: &[(i64, bool, serde_json::Value)], idx: &mut usize, depth: i64) -> Option<serde_json::Value> {
    if *idx >= flow.len() || flow[*idx].0 < depth {
        return None;
    }
    let ordered = flow[*idx].1;
    let mut list = serde_json::json!({ "type": if ordered { "orderedList" } else { "bulletList" }, "content": [] });
    while *idx < flow.len() {
        let (d, o, item) = &flow[*idx];
        if *d < depth {
            break;
        }
        if *d > depth {
            // 嵌套层：挂到当前最后一个 listItem
            if let Some(nested) = build_list_level(flow, idx, depth + 1) {
                if let Some(items) = list["content"].as_array_mut() {
                    if let Some(last) = items.last_mut() {
                        last["content"].as_array_mut().unwrap().push(nested);
                        continue;
                    }
                }
                // 无宿主 listItem：把嵌套列表当普通块挂在本层
                list["content"].as_array_mut().unwrap().push(nested);
            } else {
                break;
            }
            continue;
        }
        if *o != ordered {
            // 类型切换：交给上层重开新列表
            break;
        }
        // 展开 listItemStub：listItem 的 content 就是 stub 的 content（段落数组）
        let item_content = item["content"].as_array().cloned().unwrap_or_else(|| vec![empty_paragraph()]);
        list["content"].as_array_mut().unwrap().push(serde_json::json!({ "type": "listItem", "content": item_content }));
        *idx += 1;
    }
    if list["content"].as_array().map(|a| a.is_empty()).unwrap_or(true) {
        None
    } else {
        Some(list)
    }
}

struct ImportOutcome {
    model: serde_json::Value,
    page_setup: Option<serde_json::Value>,
    media_files: Vec<(String, Vec<u8>)>,
    report: ConversionReport,
}

fn build_rels(xml: Option<&str>) -> HashMap<String, String> {
    let mut map = HashMap::new();
    if let Some(src) = xml {
        if let Ok(dom) = parse_xml(src) {
            for rel in dom
                .root_or_children("Relationships")
                .into_iter()
                .chain(dom.root_or_children("relationships"))
                .flat_map(|r| r.children("Relationship").into_iter().chain(r.children("relationship")))
            {
                let id = rel.attr("Id").unwrap_or("").to_string();
                let target = rel.attr("Target").unwrap_or("").to_string();
                let mode = rel.attr("TargetMode").unwrap_or("Internal").to_string();
                if !id.is_empty() && (mode == "External" || media_ext(&target).is_some()) {
                    map.insert(id, target);
                }
            }
        }
    }
    map
}

fn build_numbering(xml: Option<&str>) -> NumberingFmt {
    let mut ordered_by_num = HashMap::new();
    if let Some(src) = xml {
        if let Ok(dom) = parse_xml(src) {
            let mut abstract_ordered: HashMap<String, bool> = HashMap::new();
            for an in dom.root_or_children("numbering").into_iter().flat_map(|n| n.children("abstractNum")) {
                let id = an.attr("abstractNumId").unwrap_or("").to_string();
                let fmt = an
                    .children("lvl")
                    .into_iter()
                    .find(|l| l.attr("ilvl").map(|v| v == "0").unwrap_or(false))
                    .and_then(|l| l.first("numFmt"))
                    .and_then(|f| f.attr_w("val"))
                    .unwrap_or("bullet")
                    .to_string();
                abstract_ordered.insert(id, fmt != "bullet" && fmt != "none");
            }
            for num in dom.root_or_children("numbering").into_iter().flat_map(|n| n.children("num")) {
                if let Ok(numid) = num.attr("numId").unwrap_or("").parse::<i64>() {
                    let abs = num.first("abstractNumId").and_then(|a| a.attr_w("val")).unwrap_or("").to_string();
                    ordered_by_num.insert(numid, *abstract_ordered.get(&abs).unwrap_or(&false));
                }
            }
        }
    }
    NumberingFmt { ordered_by_num }
}

fn build_footnotes(xml: Option<&str>) -> HashMap<String, String> {
    let mut map = HashMap::new();
    if let Some(src) = xml {
        if let Ok(dom) = parse_xml(src) {
            for fn_el in dom.root_or_children("footnotes").into_iter().flat_map(|f| f.children("footnote")) {
                let ty = fn_el.attr("type").unwrap_or("");
                if ty == "separator" || ty == "continuationSeparator" {
                    continue;
                }
                let id = fn_el.attr_w("id").unwrap_or("").to_string();
                let text = fn_el.deep_text();
                if !text.trim().is_empty() {
                    map.insert(id, text.trim().to_string());
                }
            }
        }
    }
    map
}

fn style_default_font(xml: Option<&str>) -> Option<String> {
    let dom = parse_xml(xml?).ok()?;
    let defaults = dom.find_deep("docDefaults")?;
    let fonts = defaults.find_deep("rFonts")?;
    fonts.attr_w("eastAsia").or_else(|| fonts.attr_w("ascii")).map(|s| s.to_string())
}

fn import_docx_bytes(bytes: &[u8]) -> Result<ImportOutcome, String> {
    let entries = read_all_entries(bytes)?;
    let document_xml = entries
        .get("word/document.xml")
        .map(|b| String::from_utf8_lossy(b).into_owned())
        .ok_or_else(|| "不是有效的 .docx：缺少 word/document.xml".to_string())?;
    let rels = build_rels(entries.get("word/_rels/document.xml.rels").map(|b| std::str::from_utf8(b).ok()).flatten());
    let numbering = build_numbering(entries.get("word/numbering.xml").map(|b| std::str::from_utf8(b).ok()).flatten());
    let footnotes = build_footnotes(entries.get("word/footnotes.xml").map(|b| std::str::from_utf8(b).ok()).flatten());
    if let Some(font) = style_default_font(entries.get("word/styles.xml").map(|b| std::str::from_utf8(b).ok()).flatten()) {
        // 记录在报告里（由调用方注入 issue）
        STYLE_DEFAULT_FONT.with(|f| *f.borrow_mut() = Some(font));
    }

    let doc_dom = parse_xml(&document_xml)?;
    let body = doc_dom.first("body").ok_or_else(|| "document.xml 缺少 body".to_string())?;

    let mut report = ConversionReport { direction: "docx->model".into(), ..Default::default() };
    if let Some(font) = STYLE_DEFAULT_FONT.with(|f| f.borrow().clone()) {
        report.issue("info", "default-font", "styles.xml", &format!("文档默认字体为 {font}；导入后使用 TypDoc 当前字体设置"));
    }
    let mut toc_flag = false;
    // 顺序流：(depth<0 表示非列表块)
    let mut flow: Vec<(i64, bool, serde_json::Value)> = Vec::new();
    let mut page_setup: Option<serde_json::Value> = None;
    for child in &body.children {
        let XmlNode::El(el) = child else { continue };
        match el.name.as_str() {
            "p" => {
                report.total_blocks += 1;
                let style = el.first("pPr").and_then(|p| p.first("pStyle")).and_then(|s| s.attr_w("val")).unwrap_or("").to_ascii_lowercase();
                // Caption 题注：前一块是图片则挂 caption
                if style == "caption" {
                    if let Some(last) = flow.last_mut() {
                        if last.2["type"] == "image" {
                            let text = el.find_deep("t").map(|t| t.deep_text()).unwrap_or_default();
                            last.2["attrs"]["caption"] = serde_json::json!(text.trim());
                            report.converted += 1;
                            continue;
                        }
                    }
                }
                let (node, page_break, list) = parse_paragraph(el, &entries, &rels, &footnotes, &numbering, &mut report, &mut toc_flag);
                if let Some(n) = node {
                    let depth = list.as_ref().map(|(d, _)| *d).unwrap_or(-1);
                    let ordered = list.as_ref().map(|(_, o)| *o).unwrap_or(false);
                    flow.push((depth, ordered, n));
                    report.converted += 1;
                }
                if let Some(pb) = page_break {
                    flow.push((-1, false, pb));
                    report.converted += 1;
                }
            }
            "tbl" => {
                report.total_blocks += 1;
                if let Some(t) = parse_table(el, &entries, &rels, &footnotes, &numbering, &mut report, 0, &mut toc_flag) {
                    flow.push((-1, false, t));
                    report.converted += 1;
                } else {
                    report.dropped += 1;
                }
            }
            "sectPr" => {
                if let Some(pgsz) = el.first("pgSz") {
                    let w = pgsz.attr_w("w").and_then(|v| v.parse::<f64>().ok());
                    let h = pgsz.attr_w("h").and_then(|v| v.parse::<f64>().ok());
                    let mut margin = serde_json::Map::new();
                    if let Some(pgmar) = el.first("pgMar") {
                        for key in ["top", "bottom", "left", "right"] {
                            if let Some(v) = pgmar.attr_w(key).and_then(|s| s.parse::<f64>().ok()) {
                                margin.insert(key.into(), serde_json::json!(((v / 566.929) * 100.0).round() / 100.0));
                            }
                        }
                    }
                    if let (Some(w), Some(h)) = (w, h) {
                        page_setup = Some(serde_json::json!({
                            "paperId": "custom",
                            "widthCm": ((w / 566.929) * 100.0).round() / 100.0,
                            "heightCm": ((h / 566.929) * 100.0).round() / 100.0,
                            "margin": margin,
                        }));
                    }
                }
            }
            _ => {}
        }
    }
    let mut content = assemble_lists(flow);
    if content.is_empty() {
        content.push(empty_paragraph());
    }
    // 收集实际被引用的媒体
    let mut media_files: Vec<(String, Vec<u8>)> = Vec::new();
    for c in &content { collect_used_media(c, &rels, &entries, &mut media_files); }
    let model = serde_json::json!({ "type": "doc", "content": content });
    Ok(ImportOutcome { model, page_setup, media_files, report })
}

thread_local! {
    static STYLE_DEFAULT_FONT: std::cell::RefCell<Option<String>> = const { std::cell::RefCell::new(None) };
}

fn collect_used_media(
    node: &serde_json::Value,
    rels: &HashMap<String, String>,
    entries: &HashMap<String, Vec<u8>>,
    out: &mut Vec<(String, Vec<u8>)>,
) {
    if node["type"] == "image" {
        let rel_path = node["attrs"]["relPath"].as_str().unwrap_or("");
        let target = rel_path.strip_prefix("assets/").unwrap_or(rel_path);
        // 关系 Target 相对于 word/；zip 条目实际为 word/<target>
        if let Some(bytes) = entries.get(target).or_else(|| entries.get(&format!("word/{target}"))) {
            out.push((target.to_string(), bytes.clone()));
        }
    }
    if let Some(content) = node["content"].as_array() {
        for c in content {
            collect_used_media(c, rels, entries, out);
        }
    }
}

fn sanitize_name(s: &str) -> String {
    s.chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .take(64)
        .collect()
}

/// 原生打开对话框：仅 .docx；取消返回 None。
#[tauri::command]
pub fn pick_docx_document(app: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let picked = app
        .dialog()
        .file()
        .add_filter("Word 文档（.docx）", &["docx"])
        .blocking_pick_file();
    match picked {
        Some(p) => {
            let path = p.into_path().map_err(|e| format!("解析所选文件路径失败: {e}"))?;
            Ok(Some(path.to_string_lossy().into_owned()))
        }
        None => Ok(None),
    }
}

#[tauri::command]
pub async fn docx_import(app: tauri::AppHandle, docx_path: String) -> Result<DocxImportResult, String> {    let path = PathBuf::from(&docx_path);
    if !path.is_file() {
        return Err(format!("文件不存在：{docx_path}"));
    }
    let meta = std::fs::metadata(&path).map_err(|e| format!("读取文件信息失败: {e}"))?;
    if meta.len() > MAX_FILE_BYTES {
        return Err(format!("文件体积超过上限（{} MB），已拒绝导入", MAX_FILE_BYTES / 1024 / 1024));
    }
    let bytes = std::fs::read(&path).map_err(|e| format!("读取文件失败: {e}"))?;
    let doc_name = path.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "导入文档".into());
    let result = import_docx_bytes(&bytes)?;
    let assets_dir = if result.media_files.is_empty() {
        None
    } else {
        let root = app
            .path()
            .app_data_dir()
            .map_err(|e| format!("无法定位应用数据目录: {e}"))?
            .join("docx-import")
            .join(format!("{}-{}", sanitize_name(&doc_name), chrono::Local::now().format("%Y%m%d%H%M%S%3f")));
        let assets = root.join("assets");
        std::fs::create_dir_all(&assets).map_err(|e| format!("创建导入资源目录失败: {e}"))?;
        for (target, data) in &result.media_files {
            let file_name = target.rsplit(['/', '\\']).next().unwrap_or("image.bin");
            std::fs::write(assets.join(file_name), data).map_err(|e| format!("写入导入图片失败: {e}"))?;
        }
        Some(root.to_string_lossy().into_owned())
    };
    Ok(DocxImportResult { doc_name, model: result.model, assets_dir, page_setup: result.page_setup, report: result.report })
}

// ---------------------------------------------------------------------------
// 导出：模型 JSON → .docx
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocxExportResult {
    pub path: String,
    pub bytes: usize,
    pub report: ConversionReport,
}

#[derive(Debug, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct PageSetupForExport {
    pub width_cm: Option<f64>,
    pub height_cm: Option<f64>,
    pub margin_top_cm: Option<f64>,
    pub margin_bottom_cm: Option<f64>,
    pub margin_left_cm: Option<f64>,
    pub margin_right_cm: Option<f64>,
    pub has_header_footer: Option<bool>,
}

struct DocxRels {
    items: Vec<(String, String, String)>,
    next: usize,
}

impl DocxRels {
    fn new() -> Self {
        Self { items: Vec::new(), next: 3 } // rId1=styles rId2=numbering 固定
    }
    fn add(&mut self, ty: &str, target: &str) -> String {
        let id = format!("rId{}", self.next);
        self.next += 1;
        self.items.push((id.clone(), ty.to_string(), target.to_string()));
        id
    }
}

fn px_to_dxa(px: i64) -> i64 {
    px * 15
}

fn px_to_emu(px: i64) -> i64 {
    px * 9525
}

fn w_t(text: &str) -> String {
    format!(r#"<w:t xml:space="preserve">{}</w:t>"#, escape_xml(text))
}

fn run_props_from_marks(marks: &[serde_json::Value]) -> String {
    let mut rpr = String::new();
    let mut color: Option<String> = None;
    let mut sz_half: Option<i64> = None;
    let mut font: Option<String> = None;
    for m in marks {
        match m["type"].as_str().unwrap_or("") {
            "bold" => rpr.push_str("<w:b/>"),
            "italic" => rpr.push_str("<w:i/>"),
            "underline" => rpr.push_str(r#"<w:u w:val="single"/>"#),
            "strike" => rpr.push_str("<w:strike/>"),
            "highlight" => rpr.push_str(r#"<w:highlight w:val="yellow"/>"#),
            "color" => {
                let c = m["attrs"]["color"].as_str().unwrap_or("").trim_start_matches('#').to_string();
                if !c.is_empty() {
                    color = Some(c);
                }
            }
            "fontSize" => {
                if let Some(pt) = m["attrs"]["pt"].as_f64() {
                    sz_half = Some((pt * 2.0).round() as i64);
                } else if let Some(zh) = m["attrs"]["zhArg"].as_i64() {
                    const ZH_PT: [f64; 9] = [42.0, 36.0, 26.0, 22.0, 18.0, 15.0, 14.0, 12.0, 10.5];
                    let idx = zh.clamp(1, 9) as usize - 1;
                    sz_half = Some((ZH_PT[idx] * 2.0).round() as i64);
                }
            }
            "fontFamily" => {
                let f = m["attrs"]["font"].as_str().unwrap_or("").to_string();
                if !f.is_empty() {
                    font = Some(f);
                }
            }
            _ => {}
        }
    }
    if let Some(f) = font {
        rpr.push_str(&format!(
            r#"<w:rFonts w:ascii="{}" w:eastAsia="{}" w:hAnsi="{}"/>"#,
            escape_xml(&f),
            escape_xml(&f),
            escape_xml(&f)
        ));
    }
    if let Some(c) = color {
        rpr.push_str(&format!(r#"<w:color w:val="{}"/>"#, escape_xml(&c)));
    }
    if let Some(sz) = sz_half {
        rpr.push_str(&format!(r#"<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>"#));
    }
    rpr
}

fn serialize_inline_to_docx(
    content: &[serde_json::Value],
    rels: &mut DocxRels,
    report: &mut ConversionReport,
    location: &str,
) -> String {
    let mut out = String::new();
    for node in content {
        match node["type"].as_str().unwrap_or("") {
            "text" => {
                let text = node["text"].as_str().unwrap_or("");
                if text.is_empty() {
                    continue;
                }
                let marks = node["marks"].as_array().cloned().unwrap_or_default();
                let link = marks.iter().find(|m| m["type"] == "link");
                let rpr = run_props_from_marks(&marks);
                // OOXML：w:t 必须包在 w:r 里
                let run = if rpr.is_empty() {
                    format!(r#"<w:r>{}</w:r>"#, w_t(text))
                } else {
                    format!(r#"<w:r><w:rPr>{rpr}</w:rPr>{}</w:r>"#, w_t(text))
                };
                if let Some(href) = link.and_then(|m| m["attrs"]["href"].as_str()) {
                    let rid = rels.add("http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", href);
                    out.push_str(&format!(r#"<w:hyperlink r:id="{rid}">{run}</w:hyperlink>"#));
                } else {
                    out.push_str(&run);
                }
            }
            "hardBreak" => out.push_str(r#"<w:r><w:br/></w:r>"#),
            "typstFootnote" => {
                let text = node["attrs"]["text"].as_str().unwrap_or("");
                out.push_str(&format!(
                    r#"<w:r><w:rPr><w:vertAlign w:val="superScript"/></w:rPr>{}</w:r>"#,
                    w_t(&format!("（脚注：{text}）"))
                ));
                report.issue("warn", "footnote", location, "脚注已降级为上标括注文本（真实 Word 脚注留后续波次）");
            }
            "typstMath" => {
                let formula = node["attrs"]["formula"].as_str().unwrap_or("");
                out.push_str(&format!(
                    r#"<w:r><w:rPr><w:rFonts w:ascii="Cambria Math" w:eastAsia="Cambria Math"/></w:rPr>{}</w:r>"#,
                    w_t(formula)
                ));
                report.issue("warn", "math", location, "公式以 Typst 源码文本导出（OMML 公式对象留后续波次）");
            }
            "typstRef" => {
                let target = node["attrs"]["target"].as_str().unwrap_or("");
                let prefix = node["attrs"]["prefix"].as_str().unwrap_or("");
                out.push_str(&w_t(&format!("{prefix}@{target}")));
                report.issue("warn", "cross-ref", location, "交叉引用以源码文本导出（Word 域引用留后续波次）");
            }
            "textStyle" | "verbatimInline" => {
                let text = node["text"].as_str().unwrap_or("");
                if !text.is_empty() {
                    out.push_str(&w_t(text));
                }
            }
            other => {
                let _ = other;
                if let Some(t) = node["text"].as_str() {
                    if !t.is_empty() {
                        out.push_str(&w_t(t));
                    }
                }
            }
        }
    }
    out
}

fn serialize_block_to_docx(
    node: &serde_json::Value,
    list_depth: usize,
    rels: &mut DocxRels,
    media: &mut Vec<(String, PathBuf)>,
    assets_dir: Option<&Path>,
    ps: &PageSetupForExport,
    report: &mut ConversionReport,
) -> String {
    let ty = node["type"].as_str().unwrap_or("");
    let location = format!("块 {}", report.total_blocks + 1);
    report.total_blocks += 1;
    match ty {
        "heading" => {
            let level = node["attrs"]["level"].as_i64().unwrap_or(1).clamp(1, 3);
            let runs = serialize_inline_to_docx(node["content"].as_array().map(|v| v.as_slice()).unwrap_or(&[]), rels, report, &location);
            report.converted += 1;
            format!(r#"<w:p><w:pPr><w:pStyle w:val="Heading{level}"/></w:pPr>{runs}</w:p>"#)
        }
        "paragraph" => {
            let runs = serialize_inline_to_docx(node["content"].as_array().map(|v| v.as_slice()).unwrap_or(&[]), rels, report, &location);
            let jc: String = match node["attrs"]["textAlign"].as_str() {
                Some("center") => r#"<w:jc w:val="center"/>"#.to_string(),
                Some("right") => r#"<w:jc w:val="right"/>"#.to_string(),
                Some("justify") => r#"<w:jc w:val="both"/>"#.to_string(),
                _ => String::new(),
            };
            report.converted += 1;
            format!(r#"<w:p><w:pPr>{jc}</w:pPr>{runs}</w:p>"#)
        }
        "blockquote" => {
            let mut out = String::new();
            if let Some(children) = node["content"].as_array() {
                for b in children {
                    let runs = serialize_inline_to_docx(b["content"].as_array().map(|v| v.as_slice()).unwrap_or(&[]), rels, report, &location);
                    out.push_str(&format!(r#"<w:p><w:pPr><w:pStyle w:val="Quote"/></w:pPr>{runs}</w:p>"#));
                }
            }
            report.converted += 1;
            out
        }
        "bulletList" | "orderedList" => {
            let ordered = ty == "orderedList";
            let num_id = if ordered { 2 } else { 1 };
            let ilvl = list_depth.clamp(0, 5) as i64;
            let mut out = String::new();
            if let Some(items) = node["content"].as_array() {
                for item in items {
                    if let Some(children) = item["content"].as_array() {
                        for child in children {
                            match child["type"].as_str() {
                                Some("bulletList") | Some("orderedList") => {
                                    out.push_str(&serialize_block_to_docx(child, list_depth + 1, rels, media, assets_dir, ps, report));
                                }
                                _ => {
                                    let runs = serialize_inline_to_docx(child["content"].as_array().map(|v| v.as_slice()).unwrap_or(&[]), rels, report, &location);
                                    out.push_str(&format!(
                                        r#"<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="{ilvl}"/><w:numId w:val="{num_id}"/></w:numPr></w:pPr>{runs}</w:p>"#
                                    ));
                                    report.converted += 1;
                                }
                            }
                        }
                    }
                }
            }
            out
        }
        "codeBlock" => {
            let text = node["content"].as_array().map(|arr| arr.iter().filter_map(|c| c["text"].as_str()).collect::<Vec<_>>().join("")).unwrap_or_default();
            let mut out = String::new();
            for line in text.lines() {
                out.push_str(&format!(
                    r#"<w:p><w:pPr><w:pStyle w:val="Code"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:eastAsia="Courier New" w:hAnsi="Courier New"/></w:rPr>{}</w:r></w:p>"#,
                    w_t(line)
                ));
            }
            report.converted += 1;
            out
        }
        "image" => {
            let rel_path = node["attrs"]["relPath"].as_str().unwrap_or("");
            let caption = node["attrs"]["caption"].as_str().unwrap_or("");
            let src = assets_dir.map(|d| d.join(rel_path)).filter(|p| p.is_file());
            match src {
                Some(src) => {
                    let ext = src.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
                    let ct_ext = match ext.as_str() {
                        "jpg" => "jpeg".to_string(),
                        "" => "png".to_string(),
                        other => other.to_string(),
                    };
                    let idx = rels.next;
                    let name = format!("media/docx_img{idx}.{ct_ext}");
                    let rid = rels.add("http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", &name);
                    let sniff_ext = if ct_ext == "jpeg" { "jpg".to_string() } else { ct_ext.clone() };
                    let (w_px, h_px) = std::fs::read(&src).map(|b| sniff_image_size(&b, &sniff_ext)).unwrap_or((450, 300));
                    let (cx, cy) = (px_to_emu(w_px), px_to_emu(h_px));
                    let mut out = format!(
                        r#"<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/><wp:docPr id="{idx}" name="Picture {idx}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{idx}" name="Picture {idx}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>"#
                    );
                    media.push((name, src.clone()));
                    if !caption.trim().is_empty() {
                        out.push_str(&format!(r#"<w:p><w:pPr><w:pStyle w:val="Caption"/></w:pPr><w:r>{}</w:r></w:p>"#, w_t(caption.trim())));
                    }
                    report.converted += 1;
                    out
                }
                None => {
                    report.issue("warn", "image", &location, &format!("图片文件缺失（{rel_path}），已降级为占位文本"));
                    report.dropped += 1;
                    format!(r#"<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:color w:val="999999"/></w:rPr>{}</w:r></w:p>"#, w_t("[图片缺失]"))
                }
            }
        }
        "pageBreak" => {
            report.converted += 1;
            r#"<w:p><w:r><w:br w:type="page"/></w:r></w:p>"#.to_string()
        }
        "tocBlock" => {
            report.issue("warn", "toc", &location, "目录块无法作为 Word TOC 域导出，已降级为占位说明（请在 Word 中通过 引用→目录 重建）");
            report.dropped += 1;
            format!(r#"<w:p><w:r><w:rPr><w:color w:val="999999"/></w:rPr>{}</w:r></w:p>"#, w_t("（目录：请在 Word 中通过 引用→目录 重新生成）"))
        }
        "verbatimBlock" => {
            let source = node["attrs"]["source"].as_str().unwrap_or("");
            let mut out = String::new();
            for line in source.lines() {
                out.push_str(&format!(
                    r#"<w:p><w:pPr><w:pStyle w:val="Code"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:eastAsia="Courier New" w:hAnsi="Courier New"/></w:rPr>{}</w:r></w:p>"#,
                    w_t(line)
                ));
            }
            report.issue("warn", "verbatim", &location, "未建模的 Typst 块以等宽文本原样导出");
            report.dropped += 1;
            out
        }
        "table" => serialize_table_to_docx(node, rels, media, assets_dir, report, 0),
        other => {
            let _ = other;
            report.issue("warn", "unknown-block", &location, "未支持的块类型已跳过");
            report.dropped += 1;
            String::new()
        }
    }
}

fn serialize_table_to_docx(
    node: &serde_json::Value,
    rels: &mut DocxRels,
    media: &mut Vec<(String, PathBuf)>,
    assets_dir: Option<&Path>,
    report: &mut ConversionReport,
    depth: usize,
) -> String {
    if depth == 0 {
        report.issue("info", "table-alt", "表格", "表格替代文字为 .typz sidecar 偏好，不随 .docx 导出");
        if node["content"].as_array().map(|rows| rows.iter().any(|r| r["content"].as_array().map(|cs| cs.iter().any(|c| c["attrs"]["rowspan"].as_i64().unwrap_or(1) > 1)).unwrap_or(false))).unwrap_or(false) {
            report.issue("warn", "table-rowspan", "表格", "跨行合并（rowspan）导出时退化为普通单元格（Word vMerge continuation 完整支持留后续波次）");
        }
    }
    let rows = node["content"].as_array().cloned().unwrap_or_default();
    // 列数与列宽
    let mut col_count = 0usize;
    let mut col_widths: Vec<i64> = Vec::new();
    if let Some(first) = rows.first() {
        for cell in first["content"].as_array().cloned().unwrap_or_default() {
            let span = cell["attrs"]["colspan"].as_i64().unwrap_or(1) as usize;
            let cw = cell["attrs"]["colwidth"].as_array().cloned().unwrap_or_default();
            if cw.is_empty() {
                for _ in 0..span {
                    col_widths.push(120);
                }
            } else {
                for v in cw {
                    col_widths.push(v.as_i64().unwrap_or(120));
                }
            }
            col_count += span;
        }
    }
    if col_count == 0 {
        col_count = 1;
        col_widths = vec![120];
    }
    let mut tbl = String::from(r#"<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/><w:tblBorders>"#);
    for side in ["top", "left", "bottom", "right", "insideH", "insideV"] {
        tbl.push_str(&format!(r#"<w:{side} w:val="single" w:sz="4" w:space="0" w:color="auto"/>"#));
    }
    tbl.push_str("</w:tblBorders></w:tblPr><w:tblGrid>");
    for w in &col_widths {
        tbl.push_str(&format!(r#"<w:gridCol w:w="{}"/>"#, px_to_dxa(*w)));
    }
    tbl.push_str("</w:tblGrid>");
    let _ = col_count;
    for row in &rows {
        let is_header = row["content"].as_array().map(|cs| cs.iter().any(|c| c["type"] == "tableHeader")).unwrap_or(false);
        let trpr = if is_header { r#"<w:trPr><w:tblHeader/></w:trPr>"# } else { "" };
        tbl.push_str(&format!(r#"<w:tr>{trpr}"#));
        if let Some(cells) = row["content"].as_array() {
            for cell in cells {
                let colspan = cell["attrs"]["colspan"].as_i64().unwrap_or(1);
                let va = match cell["attrs"]["verticalAlign"].as_str() {
                    Some("middle") => Some("center"),
                    Some("bottom") => Some("bottom"),
                    _ => None,
                };
                let mut tcpr = String::new();
                let cw = cell["attrs"]["colwidth"].as_array().cloned().unwrap_or_default();
                if !cw.is_empty() {
                    let total: i64 = cw.iter().map(|v| v.as_i64().unwrap_or(120)).sum();
                    tcpr.push_str(&format!(r#"<w:tcW w:w="{}" w:type="dxa"/>"#, px_to_dxa(total)));
                } else {
                    tcpr.push_str(r#"<w:tcW w:w="0" w:type="auto"/>"#);
                }
                if colspan > 1 {
                    tcpr.push_str(&format!(r#"<w:gridSpan w:val="{colspan}"/>"#));
                }
                if let Some(v) = va {
                    tcpr.push_str(&format!(r#"<w:vAlign w:val="{v}"/>"#));
                }
                tbl.push_str(&format!(r#"<w:tc><w:tcPr>{tcpr}</w:tcPr>"#));
                if let Some(content) = cell["content"].as_array() {
                    for child in content {
                        match child["type"].as_str() {
                            Some("table") => {
                                tbl.push_str(&serialize_table_to_docx(child, rels, media, assets_dir, report, depth + 1));
                                // OOXML 要求 tc 以段落结尾
                                tbl.push_str("<w:p/>");
                            }
                            _ => {
                                tbl.push_str(&serialize_block_to_docx(child, 0, rels, media, assets_dir, &PageSetupForExport::default(), report));
                            }
                        }
                    }
                }
                tbl.push_str("</w:tc>");
            }
        }
        tbl.push_str("</w:tr>");
    }
    tbl.push_str("</w:tbl>");
    report.converted += 1;
    tbl
}

fn build_sect_pr(ps: &PageSetupForExport) -> String {
    let cm_tw = |cm: f64| ((cm * 566.929) as i64).max(1);
    let w = cm_tw(ps.width_cm.unwrap_or(21.0));
    let h = cm_tw(ps.height_cm.unwrap_or(29.7));
    let mt = cm_tw(ps.margin_top_cm.unwrap_or(2.54));
    let mb = cm_tw(ps.margin_bottom_cm.unwrap_or(2.54));
    let ml = cm_tw(ps.margin_left_cm.unwrap_or(3.17));
    let mr = cm_tw(ps.margin_right_cm.unwrap_or(3.17));
    format!(r#"<w:sectPr><w:pgSz w:w="{w}" w:h="{h}"/><w:pgMar w:top="{mt}" w:right="{mr}" w:bottom="{mb}" w:left="{ml}" w:header="851" w:footer="992" w:gutter="0"/></w:sectPr>"#)
}

fn export_docx_bytes(model: &serde_json::Value, assets_dir: Option<&Path>, ps: &PageSetupForExport, report: &mut ConversionReport) -> Result<Vec<u8>, String> {
    let mut rels = DocxRels::new();
    let mut media: Vec<(String, PathBuf)> = Vec::new();
    let mut body = String::new();
    if let Some(content) = model["content"].as_array() {
        for block in content {
            body.push_str(&serialize_block_to_docx(block, 0, &mut rels, &mut media, assets_dir, ps, report));
        }
    }
    if !body.contains("<w:p") {
        body.push_str("<w:p/>");
    }
    body.push_str(&build_sect_pr(ps));
    // 关系文件（rId1/rId2 固定 styles/numbering；图片与超链接从 rId3 起）
    let mut rels_xml = String::from(r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">"#);
    rels_xml.push_str(r#"<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>"#);
    rels_xml.push_str(r#"<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>"#);
    for (id, ty, target) in &rels.items {
        rels_xml.push_str(&format!(r#"<Relationship Id="{id}" Type="{ty}" Target="{}"/>"#, escape_xml(target)));
    }
    rels_xml.push_str("</Relationships>");
    let document = format!(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>{body}</w:body></w:document>"#
    );
    let mut out: Vec<u8> = Vec::new();
    {
        let writer = Cursor::new(&mut out);
        let mut zip = ZipWriter::new(writer);
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
        let mut put = |name: &str, data: &[u8]| -> Result<(), String> {
            zip.start_file(name, options.clone()).map_err(|e| format!("写入 {name} 失败: {e}"))?;
            std::io::Write::write_all(&mut zip, data).map_err(|e| format!("写入 {name} 内容失败: {e}"))
        };
        put("[Content_Types].xml", content_types_xml(&media).as_bytes())?;
        put("_rels/.rels", r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>"#.as_bytes())?;
        put("word/document.xml", document.as_bytes())?;
        put("word/styles.xml", styles_xml().as_bytes())?;
        put("word/numbering.xml", numbering_xml().as_bytes())?;
        put("word/_rels/document.xml.rels", rels_xml.as_bytes())?;
        for (name, src) in &media {
            let data = std::fs::read(src).map_err(|e| format!("读取图片 {} 失败: {e}", src.display()))?;
            put(&format!("word/{name}"), &data)?;
        }
        zip.finish().map_err(|e| format!("完成 .docx 打包失败: {e}"))?;
    }
    Ok(out)
}

fn styles_xml() -> String {
    [
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?>"#,
        r#"<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">"#,
        r#"<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="DengXian" w:eastAsia="DengXian" w:hAnsi="DengXian" w:cs="Times New Roman"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>"#,
        r#"<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="420"/></w:pPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="420" w:right="420"/></w:pPr><w:rPr><w:i/><w:color w:val="404040"/></w:rPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:color w:val="595959"/></w:rPr></w:style>"#,
        r#"<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/></w:pPr></w:style>"#,
        r#"</w:styles>"#,
    ]
    .concat()
}

fn numbering_xml() -> String {
    let mut bullet_lvls = String::new();
    for i in 0..3i64 {
        bullet_lvls.push_str(&format!(
            r#"<w:lvl w:ilvl="{i}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="●"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="{}" w:hanging="360"/></w:pPr></w:lvl>"#,
            420 + i * 420
        ));
    }
    let mut dec_lvls = String::new();
    for i in 0..3i64 {
        dec_lvls.push_str(&format!(
            r#"<w:lvl w:ilvl="{i}"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%{}."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="{}" w:hanging="360"/></w:pPr></w:lvl>"#,
            i + 1,
            420 + i * 420
        ));
    }
    format!(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0">{bullet_lvls}</w:abstractNum><w:abstractNum w:abstractNumId="1">{dec_lvls}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>"#
    )
}

fn content_types_xml(media: &[(String, PathBuf)]) -> String {
    let mut defaults = String::new();
    let mut seen: Vec<String> = Vec::new();
    for (name, _) in media {
        let ext = name.rsplit('.').next().unwrap_or("png").to_string();
        if !seen.contains(&ext) {
            seen.push(ext.clone());
            defaults.push_str(&format!(r#"<Default Extension="{ext}" ContentType="image/{ext}"/>"#));
        }
    }
    format!(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Default Extension="bmp" ContentType="image/bmp"/>{defaults}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>"#
    )
}

fn sniff_image_size(bytes: &[u8], ext: &str) -> (i64, i64) {
    let lower = ext.to_ascii_lowercase();
    if lower == "png" && bytes.len() > 24 && bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        let w = i32::from_be_bytes([bytes[16], bytes[17], bytes[18], bytes[19]]) as i64;
        let h = i32::from_be_bytes([bytes[20], bytes[21], bytes[22], bytes[23]]) as i64;
        if w > 0 && h > 0 {
            return (w, h);
        }
    }
    if (lower == "jpg" || lower == "jpeg") && bytes.len() > 8 && bytes[0] == 0xFF && bytes[1] == 0xD8 {
        let mut i = 2usize;
        while i + 9 < bytes.len() {
            if bytes[i] != 0xFF {
                i += 1;
                continue;
            }
            let marker = bytes[i + 1];
            if (0xC0..=0xCF).contains(&marker) && marker != 0xC4 && marker != 0xC8 && marker != 0xCC {
                let h = u16::from_be_bytes([bytes[i + 5], bytes[i + 6]]) as i64;
                let w = u16::from_be_bytes([bytes[i + 7], bytes[i + 8]]) as i64;
                if w > 0 && h > 0 {
                    return (w, h);
                }
            }
            let seg_len = u16::from_be_bytes([bytes[i + 2], bytes[i + 3]]) as usize;
            i += 2 + seg_len;
        }
    }
    (450, 300)
}

#[tauri::command]
pub async fn docx_export(
    target_path: String,
    model: serde_json::Value,
    assets_dir: Option<String>,
    page_setup: Option<PageSetupForExport>,
) -> Result<DocxExportResult, String> {
    let target = PathBuf::from(&target_path);
    if target.extension().map(|e| e.to_ascii_lowercase().to_string_lossy().into_owned()).as_deref() != Some("docx") {
        return Err("导出目标必须为 .docx 文件".to_string());
    }
    if let Some(parent) = target.parent() {
        std::fs::create_dir_all(parent).map_err(|e| format!("创建目标目录失败: {e}"))?;
    }
    let ps = page_setup.unwrap_or_default();
    let mut report = ConversionReport { direction: "model->docx".into(), ..Default::default() };
    if ps.has_header_footer == Some(true) {
        report.issue("warn", "header-footer", "页眉页脚", "页眉页脚未随 .docx 导出（W3-3 顺延波次处理）");
    }
    let bytes = export_docx_bytes(&model, assets_dir.as_deref().map(Path::new), &ps, &mut report)?;
    let tmp = target.with_extension("docx.tmp");
    std::fs::write(&tmp, &bytes).map_err(|e| format!("写入临时文件失败: {e}"))?;
    std::fs::rename(&tmp, &target).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        format!("写入 .docx 失败: {e}")
    })?;
    Ok(DocxExportResult { path: target_path, bytes: bytes.len(), report })
}

// ---------------------------------------------------------------------------
// 测试（离线：内存构造 docx 样例 → 导入 → 断言；导出 → 解包 → 断言）
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    fn zip_bytes(entries: Vec<(&str, Vec<u8>)>) -> Vec<u8> {
        let mut out = Vec::new();
        {
            let writer = Cursor::new(&mut out);
            let mut zip = ZipWriter::new(writer);
            let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
            for (name, data) in entries {
                zip.start_file(name, options.clone()).unwrap();
                std::io::Write::write_all(&mut zip, &data).unwrap();
            }
            zip.finish().unwrap();
        }
        out
    }

    /// 最小 1x1 PNG。
    fn tiny_png() -> Vec<u8> {
        vec![
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
        ]
    }

    const CT: &str = r#"<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>"#;
    const ROOT_RELS: &str = r#"<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>"#;

    fn sample1_docx() -> Vec<u8> {
        let document = r#"<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>年度总结报告</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>加粗文本</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>斜体文本</w:t></w:r><w:r><w:t>普通中文内容，标点（括号）测试。</w:t></w:r></w:p>
<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>居中段落</w:t></w:r></w:p>
</w:body></w:document>"#;
        zip_bytes(vec![
            ("[Content_Types].xml", CT.as_bytes().to_vec()),
            ("_rels/.rels", ROOT_RELS.as_bytes().to_vec()),
            ("word/document.xml", document.as_bytes().to_vec()),
        ])
    }

    fn sample2_docx() -> Vec<u8> {
        let document = r#"<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>第一项</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>嵌套项</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t>有序甲</w:t></w:r></w:p>
<w:tbl><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/></w:tblGrid>
<w:tr><w:trPr><w:tblHeader/></w:trPr><w:tc><w:tcPr><w:tcW w:w="3000" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>列一</w:t></w:r></w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="3000" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>列二</w:t></w:r></w:p></w:tc></w:tr>
<w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/><w:tcW w:w="6000" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:r><w:t>跨列合并格</w:t></w:r></w:p></w:tc></w:tr>
<w:tr><w:tc><w:p><w:r><w:t>外层格</w:t></w:r></w:p><w:tbl><w:tblGrid><w:gridCol w:w="1500"/></w:tblGrid><w:tr><w:tc><w:p><w:r><w:t>嵌套表</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr>
</w:tbl>
<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="952500" cy="952500"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:blipFill><a:blip r:embed="rId101"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>
<w:p><w:pPr><w:pStyle w:val="Caption"/></w:pPr><w:r><w:t>图 1 示例</w:t></w:r></w:p>
</w:body></w:document>"#;
        let rels = r#"<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId101" Target="media/image1.png" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"/></Relationships>"#;
        let numbering = r#"<?xml version="1.0"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>"#;
        zip_bytes(vec![
            ("[Content_Types].xml", CT.as_bytes().to_vec()),
            ("_rels/.rels", ROOT_RELS.as_bytes().to_vec()),
            ("word/document.xml", document.as_bytes().to_vec()),
            ("word/_rels/document.xml.rels", rels.as_bytes().to_vec()),
            ("word/numbering.xml", numbering.as_bytes().to_vec()),
            ("word/media/image1.png", tiny_png()),
        ])
    }

    fn sample3_docx() -> Vec<u8> {
        let document = r#"<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><w:body>
<w:p><w:r><w:object><w:t>OLE 对象</w:t></w:object><w:rPr/></w:r><w:r><w:t>普通文本</w:t></w:r></w:p>
<w:p><w:fldSimple w:instr=" TOC \o &quot;1-3&quot; "><w:r><w:t>目录占位</w:t></w:r></w:fldSimple></w:p>
<w:p><w:r><w:footnoteReference w:id="2"/></w:r><w:r><w:t>带脚注正文</w:t></w:r></w:p>
</w:body></w:document>"#;
        let footnotes = r#"<?xml version="1.0"?><w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:footnote w:type="separator" w:id="-1"/><w:footnote w:id="2"><w:p><w:r><w:t>这是脚注内容</w:t></w:r></w:p></w:footnote></w:footnotes>"#;
        zip_bytes(vec![
            ("[Content_Types].xml", CT.as_bytes().to_vec()),
            ("_rels/.rels", ROOT_RELS.as_bytes().to_vec()),
            ("word/document.xml", document.as_bytes().to_vec()),
            ("word/footnotes.xml", footnotes.as_bytes().to_vec()),
        ])
    }

    fn find_types<'a>(model: &'a serde_json::Value, ty: &str) -> Vec<&'a serde_json::Value> {
        let mut out = Vec::new();
        fn walk<'a>(node: &'a serde_json::Value, ty: &str, out: &mut Vec<&'a serde_json::Value>) {
            if node["type"] == ty {
                out.push(node);
            }
            if let Some(content) = node["content"].as_array() {
                for c in content {
                    walk(c, ty, out);
                }
            }
        }
        walk(model, ty, &mut out);
        out
    }

    #[test]
    fn import_sample1_headings_and_marks() {
        let r = import_docx_bytes(&sample1_docx()).unwrap();
        assert_eq!(r.report.direction, "docx->model");
        let headings = find_types(&r.model, "heading");
        assert_eq!(headings.len(), 1, "应有 1 个标题");
        assert_eq!(headings[0]["attrs"]["level"], 1);
        let paras = find_types(&r.model, "paragraph");
        assert!(paras.len() >= 2, "应有普通段落");
        let bold = find_types(&r.model, "text").iter().any(|t| {
            t["marks"].as_array().map(|ms| ms.iter().any(|m| m["type"] == "bold")).unwrap_or(false)
        });
        assert!(bold, "应保留加粗 mark");
        let italic = find_types(&r.model, "text").iter().any(|t| {
            t["marks"].as_array().map(|ms| ms.iter().any(|m| m["type"] == "italic")).unwrap_or(false)
        });
        assert!(italic, "应保留斜体 mark");
        let centered = paras.iter().any(|p| p["attrs"]["textAlign"] == "center");
        assert!(centered, "应保留居中对齐");
    }

    #[test]
    fn import_sample2_lists_tables_images() {
        let r = import_docx_bytes(&sample2_docx()).unwrap();
        println!("[dbg2] model: {}", serde_json::to_string(&r.model).unwrap());
        println!("[dbg2] issues: {:?}", r.report.issues);
        let top_bullet_lists = r.model["content"].as_array().unwrap().iter().filter(|b| b["type"] == "bulletList").count();
        assert_eq!(top_bullet_lists, 1, "连续 bullet 组应装配为一个顶层 bulletList");
        let bullets = find_types(&r.model, "bulletList");
        assert_eq!(bullets.len(), 2, "顶层 + 嵌套层共 2 个 bulletList 节点");
        let nested_items = bullets[0]["content"].as_array().unwrap();
        assert!(nested_items.iter().any(|i| i["content"].as_array().map(|c| c.iter().any(|n| n["type"] == "bulletList")).unwrap_or(false)), "嵌套层级应还原");
        let ordered = find_types(&r.model, "orderedList");
        assert_eq!(ordered.len(), 1, "有序列表应装配");
        let tables = find_types(&r.model, "table");
        assert!(!tables.is_empty(), "应导入表格");
        let merged = tables[0]["content"][1]["content"].as_array().unwrap();
        assert_eq!(merged[0]["attrs"]["colspan"], 2, "gridSpan → colspan");
        assert_eq!(merged[0]["attrs"]["verticalAlign"], "middle", "vAlign → verticalAlign");
        assert!(find_types(&r.model, "tableHeader").len() > 0 || tables[0]["content"][0]["type"] == "tableHeader", "表头行应还原");
        let images = find_types(&r.model, "image");
        assert_eq!(images.len(), 1, "应导入图片");
        assert_eq!(images[0]["attrs"]["caption"], "图 1 示例", "Caption 段落应挂为题注");
        assert!(!r.media_files.is_empty(), "媒体文件应被收集");
    }

    #[test]
    fn import_sample3_degrades_and_footnotes() {
        let r = import_docx_bytes(&sample3_docx()).unwrap();
        assert!(r.report.degraded >= 1, "嵌入对象应产生降级报告项");
        assert!(r.report.issues.iter().any(|i| i.kind == "embedded-object"), "应记录嵌入对象降级");
        let foot = find_types(&r.model, "typstFootnote");
        assert_eq!(foot.len(), 1);
        assert_eq!(foot[0]["attrs"]["text"], "这是脚注内容");
    }

    #[test]
    fn import_rejects_bomb_traversal_and_corrupt() {
        // 路径穿越
        let evil = zip_bytes(vec![("../evil.txt", b"x".to_vec()), ("word/document.xml", sample1_docx_parts().as_bytes().to_vec())]);
        assert!(import_docx_bytes(&evil).is_err(), "路径穿越应被拒绝");
        // 损坏文件
        assert!(import_docx_bytes(b"not a zip at all").is_err(), "损坏文件应报明确错误");
        // 条目数炸弹
        let many: Vec<(String, Vec<u8>)> = (0..5000).map(|i| (format!("f{i}.txt"), vec![0u8; 10])).collect();
        let bomb = zip_bytes(many.iter().map(|(n, d)| (n.as_str(), d.clone())).collect());
        assert!(import_docx_bytes(&bomb).is_err(), "条目数超限应被拒绝");
    }

    fn sample1_docx_parts() -> String {
        r#"<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>x</w:t></w:r></w:p></w:body></w:document>"#.to_string()
    }

    #[test]
    fn export_minimal_package_and_chinese_roundtrip() {
        // 模型：标题 + 加粗中文段落 + 列表 + 表格
        let model = serde_json::json!({ "type": "doc", "content": [
            { "type": "heading", "attrs": { "level": 1 }, "content": [{ "type": "text", "text": "项目报告" }] },
            { "type": "paragraph", "content": [
                { "type": "text", "text": "中文内容", "marks": [{ "type": "bold" }] },
                { "type": "text", "text": "与英文 mixed。" }
            ]},
            { "type": "bulletList", "content": [
                { "type": "listItem", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "条目一" }] }] },
                { "type": "listItem", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "条目二" }] }] },
            ]},
            { "type": "table", "content": [
                { "type": "tableRow", "attrs": {}, "content": [
                    { "type": "tableHeader", "attrs": { "colwidth": [96, 120] }, "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "列一" }] }] },
                    { "type": "tableHeader", "attrs": { "colwidth": [96, 120] }, "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "列二" }] }] },
                ]},
                { "type": "tableRow", "attrs": {}, "content": [
                    { "type": "tableCell", "attrs": { "colspan": 2, "colwidth": [96, 120] }, "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "合并格" }] }] },
                    { "type": "tableCell", "attrs": {}, "content": [{ "type": "paragraph", "content": [] }] },
                ]},
            ]},
        ]});
        let ps = PageSetupForExport { width_cm: Some(21.0), height_cm: Some(29.7), ..Default::default() };
        let mut report = ConversionReport { direction: "model->docx".into(), ..Default::default() };
        let bytes = export_docx_bytes(&model, None, &ps, &mut report).unwrap();
        assert!(report.converted >= 4, "导出报告应统计已转换块");
        // 解包验证结构
        let entries = read_all_entries(&bytes).unwrap();
        for part in ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/numbering.xml", "word/_rels/document.xml.rels"] {
            assert!(entries.contains_key(part), "缺 OOXML 部件：{part}");
        }
        let doc_xml = String::from_utf8_lossy(&entries["word/document.xml"]).into_owned();
        assert!(doc_xml.contains("项目报告"), "中文标题应原样写入");
        assert!(doc_xml.contains("中文内容"), "中文正文应原样写入（UTF-8 不乱码）");
        assert!(doc_xml.contains("pStyle w:val=\"Heading1\""), "标题应映射 Heading1");
        assert!(doc_xml.contains("<w:b/>"), "加粗应映射 w:b");
        assert!(doc_xml.contains("numId w:val=\"1\""), "列表应带 numbering 引用");
        assert!(doc_xml.contains("gridSpan"), "colspan 应映射 gridSpan");
        assert!(doc_xml.contains("tblHeader"), "表头行应映射 tblHeader");
        // 导出 → 再导入 → 中文不乱码、标题还原
        let re = import_docx_bytes(&bytes).unwrap();
        let headings = find_types(&re.model, "heading");
        assert_eq!(headings.len(), 1);
        assert_eq!(headings[0]["content"][0]["text"], "项目报告", "往返后中文标题一致");
        let bold_text = find_types(&re.model, "text").iter().any(|t| t["text"] == "中文内容" && t["marks"].as_array().map(|ms| ms.iter().any(|m| m["type"] == "bold")).unwrap_or(false));
        assert!(bold_text, "往返后加粗中文一致");
    }

    #[test]
    fn export_image_with_assets_dir() {
        let dir = std::env::temp_dir().join(format!("typdoc-docx-img-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let assets = dir.join("assets");
        std::fs::create_dir_all(&assets).unwrap();
        std::fs::write(assets.join("pic.png"), tiny_png()).unwrap();
        let model = serde_json::json!({ "type": "doc", "content": [
            { "type": "image", "attrs": { "relPath": "assets/pic.png", "caption": "图 1" } },
        ]});
        let mut report = ConversionReport::default();
        let bytes = export_docx_bytes(&model, Some(&dir), &PageSetupForExport::default(), &mut report).unwrap();
        let entries = read_all_entries(&bytes).unwrap();
        assert!(entries.keys().any(|k| k.starts_with("word/media/") && k.ends_with(".png")), "图片应入包");
        assert!(String::from_utf8_lossy(&entries["word/document.xml"]).contains("图 1"), "题注应导出");
        let _ = std::fs::remove_dir_all(&dir);
    }
}
