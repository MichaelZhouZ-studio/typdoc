use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use chrono::Datelike;
use typst::diag::{FileError, FileResult, SourceResult, Warned};
use typst::foundations::{Bytes, Datetime};
use typst::layout::{Abs, Frame, FrameItem, FrameKind, PagedDocument, Point, Transform};
use typst::syntax::{FileId, Source, VirtualPath};
use typst::text::{Font, FontBook};
use typst::utils::LazyHash;
use typst::World;
use typst_kit::fonts::{FontSlot, FontSearcher};
use typst_pdf::PdfOptions;

use crate::models::{CompileResult, ExportResult};

const POINTLESS_SIZE_SPEC: &str = "@preview/pointless-size:0.1.3";
const VENDORED_LIB: &str = include_str!("../../resources/pointless-size/src/lib.typ");
const VENDORED_ZIHAO: &str = include_str!("../../resources/pointless-size/src/zihao.typ");
const VENDORED_TOML: &str = include_str!("../../resources/pointless-size/typst.toml");

struct CachedFonts {
    book: LazyHash<FontBook>,
    slots: Vec<FontSlot>,
}

static FONTS: OnceLock<CachedFonts> = OnceLock::new();

fn cached_fonts() -> &'static CachedFonts {
    FONTS.get_or_init(|| {
        let fonts = FontSearcher::new().include_system_fonts(true).search();
        CachedFonts {
            book: LazyHash::new(fonts.book),
            slots: fonts.fonts,
        }
    })
}

struct TypstWorld {
    library: LazyHash<typst::Library>,
    book: LazyHash<FontBook>,
    fonts: &'static [FontSlot],
    main: FileId,
    source: Source,
    assets_dir: Option<PathBuf>,
    today: Datetime,
}

impl TypstWorld {
    fn new(source_text: String, assets_dir: Option<PathBuf>) -> Self {
        let fonts = cached_fonts();
        let main = FileId::new(None, VirtualPath::new("/main.typ"));
        let now = chrono::Local::now();
        let today = Datetime::from_ymd(now.year(), now.month() as u8, now.day() as u8)
            .unwrap_or_else(|| Datetime::from_ymd(2026, 1, 1).unwrap());
        Self {
            library: LazyHash::new(typst::Library::default()),
            book: fonts.book.clone(),
            fonts: &cached_fonts().slots,
            main,
            source: Source::new(main, source_text),
            assets_dir,
            today,
        }
    }

    fn vendored_text(id: FileId) -> Option<&'static str> {
        let pkg = id.package()?;
        if pkg.to_string() != POINTLESS_SIZE_SPEC {
            return None;
        }
        // Windows 上 as_rooted_path() 使用反斜杠，统一转成 POSIX 形式再匹配。
        let key = id.vpath().as_rooted_path().to_string_lossy().replace('\\', "/");
        match key.as_str() {
            "/src/lib.typ" => Some(VENDORED_LIB),
            "/src/zihao.typ" => Some(VENDORED_ZIHAO),
            "/typst.toml" => Some(VENDORED_TOML),
            _ => None,
        }
    }

    fn resolve_asset(&self, id: FileId) -> FileResult<PathBuf> {
        let key = id.vpath().as_rooted_path().to_string_lossy().replace('\\', "/");
        let rel = key.trim_start_matches('/');
        let dir = self
            .assets_dir
            .as_deref()
            .ok_or_else(|| FileError::NotFound(PathBuf::from(rel)))?;
        let path = dir.join(rel);
        if path.is_file() {
            Ok(path)
        } else {
            Err(FileError::NotFound(PathBuf::from(rel)))
        }
    }
}

impl World for TypstWorld {
    fn library(&self) -> &LazyHash<typst::Library> {
        &self.library
    }

    fn book(&self) -> &LazyHash<FontBook> {
        &self.book
    }

    fn main(&self) -> FileId {
        self.main
    }

    fn source(&self, id: FileId) -> FileResult<Source> {
        if id == self.main {
            return Ok(self.source.clone());
        }
        if let Some(text) = Self::vendored_text(id) {
            return Ok(Source::new(id, text.to_string()));
        }
        let path = self.resolve_asset(id)?;
        let text = fs::read_to_string(&path).map_err(|e| FileError::from_io(e, &path))?;
        Ok(Source::new(id, text))
    }

    fn file(&self, id: FileId) -> FileResult<Bytes> {
        if let Some(text) = Self::vendored_text(id) {
            return Ok(Bytes::new(text.as_bytes().to_vec()));
        }
        let path = self.resolve_asset(id)?;
        let data = fs::read(&path).map_err(|e| FileError::from_io(e, &path))?;
        Ok(Bytes::new(data))
    }

    fn font(&self, index: usize) -> Option<Font> {
        self.fonts.get(index).and_then(|slot| slot.get())
    }

    fn today(&self, _offset: Option<i64>) -> Option<Datetime> {
        Some(self.today)
    }
}

struct CompileOutput {
    doc: Option<PagedDocument>,
    warnings: Vec<String>,
    errors: Vec<String>,
}

fn compile_document(source: String, assets_dir: Option<PathBuf>) -> CompileOutput {
    let world = TypstWorld::new(source, assets_dir);
    let Warned { output, warnings } = typst::compile::<PagedDocument>(&world);
    let warning_messages: Vec<String> = warnings.iter().map(|w| w.message.to_string()).collect();
    match output {
        Ok(doc) => CompileOutput {
            doc: Some(doc),
            warnings: warning_messages,
            errors: Vec::new(),
        },
        Err(errors) => CompileOutput {
            doc: None,
            warnings: warning_messages,
            errors: errors.iter().map(|e| e.message.to_string()).collect(),
        },
    }
}

/// 保存前校验：源码必须能被真实 Typst 编译器接受；否则返回错误列表，调用方不得覆盖原文件。
pub(crate) fn validate_compile(source: &str, assets_dir: Option<PathBuf>) -> Result<(), Vec<String>> {
    let out = compile_document(source.to_string(), assets_dir);
    if out.doc.is_some() && out.errors.is_empty() {
        Ok(())
    } else if out.errors.is_empty() {
        Err(vec!["Typst 未生成页面输出".to_string()])
    } else {
        Err(out.errors)
    }
}

/// 以 Typst 实际能加载到的字体族为准，供字体下拉、设置校验与默认值回退使用。
pub(crate) fn installed_font_families() -> Vec<String> {
    let fonts = cached_fonts();
    let mut set = std::collections::BTreeSet::new();
    for (family, _) in fonts.book.families() {
        set.insert(family.to_string());
    }
    set.into_iter().collect()
}

fn dir_from_option(assets_dir: Option<String>) -> Option<PathBuf> {
    assets_dir
        .filter(|s| !s.trim().is_empty())
        .map(|s| PathBuf::from(s.trim()))
}

/// 真实 Typst 编译：模型序列化后的 .typ -> SVG 合并预览 + 诊断。
#[tauri::command]
pub fn compile_preview(
    source: String,
    assets_dir: Option<String>,
) -> Result<CompileResult, String> {
    let result = compile_document(source, dir_from_option(assets_dir));
    let diagnostics: Vec<String> = result
        .errors
        .iter()
        .chain(result.warnings.iter())
        .cloned()
        .collect();
    match result.doc {
        Some(document) => {
            let page_count = document.pages.len();
            let svg = typst_svg::svg_merged(&document, Abs::pt(12.0));
            Ok(CompileResult {
                ok: true,
                svg: Some(svg),
                diagnostics,
                errors: result.errors,
                warnings: result.warnings,
                page_count,
            })
        }
        None => Ok(CompileResult {
            ok: false,
            svg: None,
            diagnostics,
            errors: result.errors,
            warnings: result.warnings,
            page_count: 0,
        }),
    }
}

/// 阶段 B 原型：单次编译最多渲染的页数（覆盖可见区域，避免大文档一次生成过多 SVG）。
const MAX_RENDER_PAGES: usize = 12;

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PageRender {
    pub index: usize,
    pub svg: String,
    pub width_pt: f64,
    pub height_pt: f64,
}

/// 单行度量（v0.1.8 测量驱动布局；v0.1.9 增加行首 x）：页面坐标系（pt，自页面左上角）中的
/// 文字基线 y、字号与该行最左文字 x（供标题字号层级 / 列表缩进 / 表格口径测量）。
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BaselineMetric {
    pub baseline_pt: f64,
    pub size_pt: f64,
    #[serde(default)]
    pub x_pt: f64,
}

/// 第 1 页的版面度量（v0.1.8）：供前端反向校准编辑态 CSS 变量，不引入任何渲染层。
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PageMetrics {
    pub width_pt: f64,
    pub height_pt: f64,
    pub baselines: Vec<BaselineMetric>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompilePagesResult {
    pub ok: bool,
    pub pages: Vec<PageRender>,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub page_count: usize,
    pub elapsed_ms: u64,
    pub truncated: bool,
    /// v0.1.8：真实基线/字号度量（仅第 1 页；无内容或编译失败时为 None）。
    pub metrics: Option<PageMetrics>,
}

/// 把局部坐标经线性变换映射到页面坐标（与 typst-svg 的 transform 语义一致）。
fn apply_point(t: Transform, p: Point) -> Point {
    Point::new(
        t.sx.of(p.x) + t.kx.of(p.y) + t.tx,
        t.ky.of(p.x) + t.sy.of(p.y) + t.ty,
    )
}

/// 递归收集页面 frame 内的文字基线（pt）、字号（pt）与行首 x（pt）。
/// Typst 的 TextItem 位置即基线原点；嵌套 Group 通过其 transform 换算到页面坐标。
fn collect_baselines(frame: &Frame, transform: Transform, out: &mut Vec<(f64, f64, f64)>) {
    for (pos, item) in frame.items() {
        let item_transform = transform.pre_concat(Transform::translate(pos.x, pos.y));
        match item {
            FrameItem::Text(text) => {
                let content = text.text.trim();
                if !content.is_empty() {
                    let p = apply_point(item_transform, Point::zero());
                    out.push((p.y.to_pt(), text.size.to_pt(), p.x.to_pt()));
                }
            }
            FrameItem::Group(group) => {
                // Soft group 的 transform 参与坐标映射；Hard group 在 typst-svg 中以身份变换绘制
                let child_transform = if group.frame.kind() == FrameKind::Hard {
                    item_transform
                } else {
                    item_transform.pre_concat(group.transform)
                };
                collect_baselines(&group.frame, child_transform, out);
            }
            _ => {}
        }
    }
}

/// 提取第 1 页度量：同一基线上的多个 text run（混排/加粗）合并为一行，字号取该行最大值，x 取最左值。
fn extract_page_metrics(frame: &Frame) -> PageMetrics {
    let mut raw: Vec<(f64, f64, f64)> = Vec::new();
    collect_baselines(frame, Transform::identity(), &mut raw);
    raw.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let mut merged: Vec<BaselineMetric> = Vec::new();
    for (y, size, x) in raw {
        if let Some(last) = merged.last_mut() {
            if (last.baseline_pt - y).abs() <= 1.0 {
                last.size_pt = last.size_pt.max(size);
                last.x_pt = last.x_pt.min(x);
                continue;
            }
        }
        merged.push(BaselineMetric {
            baseline_pt: (y * 1000.0).round() / 1000.0,
            size_pt: (size * 100.0).round() / 100.0,
            x_pt: (x * 1000.0).round() / 1000.0,
        });
    }
    PageMetrics {
        width_pt: (frame.width().to_pt() * 100.0).round() / 100.0,
        height_pt: (frame.height().to_pt() * 100.0).round() / 100.0,
        baselines: merged,
    }
}

/// 真实 Typst 逐页渲染：返回每页 SVG 与真实页面几何（pt），供画布「真实渲染校准底图」与页面缩略图使用。
#[tauri::command]
pub fn compile_pages(
    source: String,
    assets_dir: Option<String>,
) -> Result<CompilePagesResult, String> {
    let started = std::time::Instant::now();
    let result = compile_document(source, dir_from_option(assets_dir));
    let elapsed_ms = started.elapsed().as_millis() as u64;
    match result.doc {
        Some(document) => {
            let page_count = document.pages.len();
            let mut pages = Vec::with_capacity(page_count.min(MAX_RENDER_PAGES));
            for (index, page) in document.pages.iter().take(MAX_RENDER_PAGES).enumerate() {
                pages.push(PageRender {
                    index,
                    svg: typst_svg::svg(page),
                    width_pt: page.frame.width().to_pt(),
                    height_pt: page.frame.height().to_pt(),
                });
            }
            // v0.1.8：从同一份已编译页面提取第 1 页基线/字号度量（不重编译、不影响逐页 SVG）
            let metrics = document.pages.first().map(|page| extract_page_metrics(&page.frame));
            Ok(CompilePagesResult {
                ok: true,
                truncated: page_count > pages.len(),
                pages,
                errors: result.errors,
                warnings: result.warnings,
                page_count,
                elapsed_ms,
                metrics,
            })
        }
        None => Ok(CompilePagesResult {
            ok: false,
            pages: Vec::new(),
            errors: result.errors,
            warnings: result.warnings,
            page_count: 0,
            elapsed_ms,
            truncated: false,
            metrics: None,
        }),
    }
}

fn source_result_bytes(result: SourceResult<Vec<u8>>) -> Result<Vec<u8>, String> {
    match result {
        Ok(bytes) => Ok(bytes),
        Err(errors) => Err(errors
            .iter()
            .map(|e| e.message.to_string())
            .collect::<Vec<_>>()
            .join("\n")),
    }
}

/// 真实 Typst 编译并导出 PDF 到指定路径。
#[tauri::command]
pub fn export_pdf(
    source: String,
    target_path: String,
    assets_dir: Option<String>,
) -> Result<ExportResult, String> {
    let result = compile_document(source, dir_from_option(assets_dir));
    let document = result.doc.ok_or_else(|| {
        format!(
            "Typst 编译失败，无法导出 PDF：{}",
            result.errors.join("；")
        )
    })?;
    let bytes = source_result_bytes(typst_pdf::pdf(&document, &PdfOptions::default()))?;
    let path = Path::new(&target_path);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建导出目录失败: {e}"))?;
    }
    fs::write(path, &bytes).map_err(|e| format!("写入 PDF 失败: {e}"))?;
    Ok(ExportResult {
        path: path.to_string_lossy().into_owned(),
        bytes: bytes.len(),
    })
}

/// 打印预览的「系统打印」入口：基于真实 Typst PDF 导出到应用缓存目录，交给系统 PDF 查看器打印。
#[tauri::command]
pub fn prepare_print_pdf(
    app: tauri::AppHandle,
    source: String,
    assets_dir: Option<String>,
) -> Result<String, String> {
    use tauri::Manager;
    let dir = match app.path().app_cache_dir() {
        Ok(p) => p.join("print"),
        Err(_) => crate::commands::settings::config_dir(&app)?.join("print"),
    };
    fs::create_dir_all(&dir).map_err(|e| format!("创建打印缓存目录失败: {e}"))?;
    let target = dir.join("typdoc-print.pdf");
    export_pdf(source, target.to_string_lossy().into_owned(), assets_dir)?;
    Ok(target.to_string_lossy().into_owned())
}

#[cfg(target_os = "windows")]
#[tauri::command]
pub fn open_in_shell(path: String) -> Result<(), String> {
    std::process::Command::new("cmd")
        .args(["/C", "start", "", &path])
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("打开失败: {e}"))
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub fn open_in_shell(_path: String) -> Result<(), String> {
    Ok(())
}

/// 将当前文档的 Typst SVG 预览导出到用户指定路径（文件页面「导出图片」）。
#[tauri::command]
pub fn export_svg_preview(
    source: String,
    target_path: String,
    assets_dir: Option<String>,
) -> Result<String, String> {
    let result = compile_document(source, dir_from_option(assets_dir));
    let doc = result
        .doc
        .ok_or_else(|| format!("编译失败: {}", result.errors.join("；")))?;
    let svg = typst_svg::svg_merged(&doc, Abs::pt(12.0));
    std::fs::write(&target_path, svg).map_err(|e| format!("写入 SVG 失败: {e}"))?;
    Ok(target_path)
}

/// 保留 v0.0.1 冒烟入口以兼容既有调用。
#[tauri::command]
pub fn typst_compile_smoke(source: String) -> Result<String, String> {
    if source.trim().is_empty() {
        return Err("Typst 源码为空".into());
    }
    let result = serde_json::json!({
        "ok": true,
        "bytes": source.len(),
        "hasChineseDefaults": source.contains("pointless-size") && source.contains("zh("),
        "stage": "v0.0.3-real-typst-compiler",
    });
    Ok(result.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::Settings;

    #[test]
    fn real_typst_compiles_chinese_defaults_offline() {
        let source = crate::commands::settings::default_typst_source("测试文档", &Settings::default());
        let out = compile_document(source, None);
        assert!(out.doc.is_some(), "Typst 编译失败: {:?}", out.errors);
        assert!(
            !out.warnings.iter().any(|w| w.contains("unknown font family")),
            "默认字体链不应产生未知字体警告: {:?}",
            out.warnings
        );
        let svg = typst_svg::svg_merged(&out.doc.unwrap(), Abs::pt(12.0));
        assert!(svg.contains("<svg"), "未生成 SVG 预览");
        assert!(svg.contains("path") || svg.contains("text"), "SVG 内容为空");
    }

    #[test]
    fn real_typst_renders_chinese_table() {
        let mut source = crate::commands::settings::default_typst_source("表格测试", &Settings::default());
        source.push_str("#table(\n  columns: 2,\n  [姓名], [成绩],\n  [张三], [95],\n)\n");
        let out = compile_document(source, None);
        assert!(out.doc.is_some(), "中文表格编译失败: {:?}", out.errors);
        let svg = typst_svg::svg_merged(&out.doc.unwrap(), Abs::pt(12.0));
        assert!(svg.contains("<svg"), "表格未生成 SVG");
    }

    #[test]
    fn real_typst_roundtrip_image_and_3x3_table() {
        use base64::Engine;
        let dir = std::env::temp_dir().join(format!("typdoc-roundtrip-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("assets")).unwrap();
        let png = base64::engine::general_purpose::STANDARD
            .decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPjPAAACAwEAKOj8bQAAAABJRU5ErkJggg==")
            .unwrap();
        std::fs::write(dir.join("assets/pic.png"), png).unwrap();

        let mut source = crate::commands::settings::default_typst_source("往返测试", &Settings::default());
        source.push_str("#image(\"assets/pic.png\")\n\n");
        source.push_str("#table(\n  columns: 3,\n");
        for r in 0..3 {
            for c in 0..3 {
                source.push_str(&format!("  [r{r}c{c}],\n"));
            }
        }
        source.push_str(")\n");

        let out = compile_document(source, Some(dir.clone()));
        assert!(out.doc.is_some(), "图片/表格往返编译失败: {:?}", out.errors);
        assert!(
            out.errors.is_empty(),
            "图片/表格往返出现编译错误: {:?}",
            out.errors
        );
        let svg = typst_svg::svg_merged(&out.doc.unwrap(), Abs::pt(12.0));
        assert!(svg.contains("<svg"), "未生成 SVG");
        assert!(svg.contains("<image"), "图片未在预览中可见");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn v015_feature_nodes_compile_with_real_typst() {
        use base64::Engine;
        // 功能点亮（公式/脚注/引用/目录/分页/题注/参考文献/设计预设/布局）必须能通过真实 Typst 编译
        let dir = std::env::temp_dir().join(format!("typdoc-v015-features-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("assets")).unwrap();
        let png = base64::engine::general_purpose::STANDARD
            .decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPjPAAACAwEAKOj8bQAAAABJRU5ErkJggg==")
            .unwrap();
        std::fs::write(dir.join("assets/a.png"), png).unwrap();

        // 与 typstModel 序列化一致：含公式时把 Cambria Math 追加进正文 font 链（Typst 数学字体取自 text.font）
        let base = crate::commands::settings::default_typst_source("功能点亮", &Settings::default())
            .replace("font: (", "font: (\"Cambria Math\", ");
        let families = installed_font_families();
        // 与 typstModel 序列化一致：含公式时把内嵌数学字体追加进正文 font 链（Typst 数学字体取自 text.font）
        let base = crate::commands::settings::default_typst_source("功能点亮", &Settings::default())
            .replace("font: (", "font: (\"New Computer Modern Math\", ");
        let body = concat!(
            "#set heading(numbering: \"1.\")\n",
            "#show heading: set text(fill: rgb(\"#0f5f52\"))\n",
            "#show link: set text(fill: rgb(\"#0d7a68\"))\n\n",
            "= 第一章 <h-1>\n\n",
            "行内公式：$x^2 + y^2 = r^2$，脚注#footnote[脚注内容 \\*重点\\*]，引用 @h-1，链接#link(\"https://example.com\")[示例]。\n\n",
            "#outline()\n\n",
            "#figure(image(\"assets/a.png\", width: 60%), caption: [图 1 架构 \\*说明\\*])\n\n",
            "#pagebreak()\n\n",
            "= 参考文献\n\n",
            "1. 作者甲. 文献一. 2024.\n\n",
            "2. 作者乙. 文献二. 2025.\n",
        );
        let source = format!("{base}\n{body}");
        assert!(
            validate_compile(&source, Some(dir.clone())).is_ok(),
            "功能节点组合编译失败: {:?}",
            validate_compile(&source, Some(dir.clone())).err()
        );

        // 布局映射：B5 + 横向 + 两栏 + 页边距 + 首行缩进 0 + 段距 0.8em
        let layout = concat!(
            "#import \"@preview/pointless-size:0.1.3\": zh, zihao\n",
            "#set document(title: \"布局\")\n",
            "#set page(paper: \"iso-b5\", flipped: true, columns: 2, margin: (x: 1.8cm, y: 2.2cm))\n",
            "#set text(font: (\"DengXian\", \"SimSun\"), lang: \"zh\", region: \"CN\", size: zh(5),)\n",
            "#set par(justify: true, first-line-indent: (amount: 0em, all: true), spacing: 0.8em)\n\n",
            "= 横版分栏\n\n左栏内容。\n\n右栏内容。\n",
        );
        assert!(
            validate_compile(layout, None).is_ok(),
            "布局映射（B5 横向两栏）编译失败: {:?}",
            validate_compile(layout, None).err()
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn v016_header_footer_textbox_styles_compile() {
        use base64::Engine;
        // v0.1.6 新增 Typst 映射必须能通过真实编译：页眉页脚（含上下文条件）、文本框、目录属性、图表题注标签、四边页边距、样式 marker
        let dir = std::env::temp_dir().join(format!("typdoc-v016-features-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("assets")).unwrap();
        let png = base64::engine::general_purpose::STANDARD
            .decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPjPAAACAwEAKOj8bQAAAABJRU5ErkJggg==")
            .unwrap();
        std::fs::write(dir.join("assets/a.png"), png).unwrap();
        let base = crate::commands::settings::default_typst_source("v016", &Settings::default());

        // 1. 三栏页眉 + 页码页脚 + let 标记
        let three_col = format!(
            "{base}\n\
             #let typdoc-hf = \"{{\\\"preset\\\":\\\"three-col\\\"}}\"\n\
             #set page(header: grid(columns: (1fr, 1fr, 1fr), align(left)[左], align(center)[中], align(right)[右]), footer: context [第 #counter(page).display() 页 / 共 #counter(page).final().first() 页], header-ascent: 1.25cm, footer-descent: 1.25cm)\n\
             #let typdoc-styles = \"[{{\\\"id\\\":\\\"custom-demo\\\"}}]\"\n\n\
             = 页眉页脚\n\n正文。\n"
        );
        assert!(
            validate_compile(&three_col, None).is_ok(),
            "三栏页眉 + 页码页脚编译失败: {:?}",
            validate_compile(&three_col, None).err()
        );

        // 2. 边线型页眉 + 首页不同 + 奇偶页不同（context 条件 + calc.odd；代码分支用 { } 包裹）
        let context_hf = format!(
            "{base}\n\
             #set page(header: context {{ let n = counter(page).get().first(); if n == 1 [首页] else if calc.odd(n) {{ block(width: 100%, stroke: (bottom: 0.5pt + luma(150)), inset: (bottom: 4pt))[标题] }} else [偶] }}, footer: context {{ if counter(page).get().first() == 1 [] else [第 #counter(page).display() 页] }}, header-ascent: 1.25cm, footer-descent: 1.25cm)\n\n\
             = 条件页眉\n\n第一页。\n\n#pagebreak()\n\n第二页。\n\n#pagebreak()\n\n第三页。\n"
        );
        assert!(
            validate_compile(&context_hf, None).is_ok(),
            "首页不同 + 奇偶页不同 context 页眉编译失败: {:?}",
            validate_compile(&context_hf, None).err()
        );

        // 3. 文本框（横排 / 竖排 dir: ttb）
        let textbox = format!(
            "{base}\n\
             #set page(paper: \"iso-b5\", flipped: true, columns: 2, margin: (top: 2cm, bottom: 2.5cm, left: 4cm, right: 2cm))\n\n\
             #block(width: 100%, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[横排 文本]\n\n\
             #block(width: 100%, height: 5em, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[#rotate(90deg, reflow: true)[竖排]]\n\n正文。\n"
        );
        assert!(
            validate_compile(&textbox, None).is_ok(),
            "文本框 + 四边页边距 + 分栏编译失败: {:?}",
            validate_compile(&textbox, None).err()
        );

        // 4. 目录属性 + 图表题注标签 + 引用 + 标题编号
        let toc_fig = format!(
            "{base}\n\
             #set heading(numbering: \"1.\")\n\
             #outline(title: [目录], depth: 3, indent: auto)\n\
             #outline(title: none, depth: 2, indent: 1em)\n\n\
             = 章 <h-1>\n\n见 @fig-1 与 @h-1，图表见下@fig-1。\n\n\
             #figure(image(\"assets/a.png\", width: 50%), caption: [示意图]) <fig-1>\n"
        );
        assert!(
            validate_compile(&toc_fig, Some(dir.clone())).is_ok(),
            "目录属性 + 图表标签引用编译失败: {:?}",
            validate_compile(&toc_fig, Some(dir.clone())).err()
        );

        // 5. 自定义纸张宽高（无 paper）
        let custom_size = format!(
            "{base}\n\
             #set page(width: 18cm, height: 26cm, margin: (top: 2cm, bottom: 2cm, left: 2cm, right: 2cm))\n\n自定义纸张。\n"
        );
        assert!(
            validate_compile(&custom_size, None).is_ok(),
            "自定义纸张宽高编译失败: {:?}",
            validate_compile(&custom_size, None).err()
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn save_validation_rejects_unclosed_delimiter_and_accepts_default() {
        let good = crate::commands::settings::default_typst_source("校验测试", &Settings::default());
        assert!(validate_compile(&good, None).is_ok(), "默认文档应通过保存前编译校验");
        // v0.1.1 保存丢包场景：多行 #set text( 未闭合必须被拒绝，调用方不得覆盖原文件
        let broken = format!("{}\n= 标题\n", good.lines().take(4).collect::<Vec<_>>().join("\n"));
        let errs = validate_compile(&broken, None).expect_err("未闭合的 #set text( 必须校验失败");
        assert!(!errs.is_empty());
        assert!(errs.join(" ").contains("unclosed") || errs.join(" ").contains("expected"), "错误信息应指出未闭合: {:?}", errs);
    }

    #[test]
    fn v013_function_form_marks_and_escaped_text_compile() {
        // v0.1.3：序列化改为 #strong[…]/#emph[…] 函数形式并全量转义危险字符，需能通过真实 Typst 编译校验。
        // 逐项校验，失败时明确指出是哪个转义字符在 Typst 标记模式下不合法。
        let base = crate::commands::settings::default_typst_source("标记测试", &Settings::default());
        let marks = "中#strong[文]加粗与#emph[斜]体，词中标记不应被当字面量。";
        let cases: Vec<(&str, &str)> = vec![
            ("strong/emph", marks),
            ("line-head =", "\\= 开头"),
            ("line-head -", "\\- 列表"),
            ("line-head +", "\\+ 加号"),
            ("slash", "\\/ 斜杠 1\\. 编号"),
            ("double-dash", "\\-\\-"),
            ("line-comment", "\\/\\/ 不是注释"),
            ("block-comment", "\\/\\* 不是块注释"),
            ("dollar", "\\$x\\$"),
            ("backtick", "\\`c\\`"),
            ("angle", "\\<l\\>"),
            ("tilde", "\\~w"),
            ("at", "\\@ref"),
            ("hash", "\\#h"),
            ("brackets", "\\[x\\]"),
            ("star", "\\*b\\*"),
            ("underscore", "\\_i\\_"),
            ("backslash", "a\\\\b"),
            ("quote", "\\\"q\\\""),
            (
                "combined",
                r#"\= 开头 \- 列表 \+ 加号 \/ 斜杠 1\. 编号 \-\- \/\/ \/\* \$x\$ \`c\` \<l\> \~w \@ref \#h \[x\] \*b\* \_i\_ a\\b \"q\""#,
            ),
        ];
        let mut failures: Vec<String> = Vec::new();
        for (name, snippet) in cases {
            let source = format!("{base}\n{snippet}\n");
            if let Err(errs) = validate_compile(&source, None) {
                failures.push(format!("{name} => {errs:?}"));
            }
        }
        assert!(failures.is_empty(), "以下转义在 Typst 中不合法: {failures:#?}");
    }

    #[test]
    fn compile_pages_returns_real_page_geometry() {
        let base = crate::commands::settings::default_typst_source("渲染校准", &Settings::default());
        let single = compile_pages(base.clone(), None).expect("compile_pages 不应返回 Err");
        assert!(single.ok, "默认文档应编译成功: {:?}", single.errors);
        assert_eq!(single.pages.len(), 1, "默认文档应渲染 1 页");
        let page = &single.pages[0];
        assert!((page.width_pt - 595.28).abs() < 1.5, "A4 宽应约 595pt，实际 {}", page.width_pt);
        assert!((page.height_pt - 841.89).abs() < 1.5, "A4 高应约 842pt，实际 {}", page.height_pt);
        assert!(page.svg.contains("<svg"), "每页应输出 SVG");

        // 多页文档：返回多页且每页几何一致；超过上限时截断但页数正确
        let long = format!("{base}\n\n= 多页测试\n\n{}", "这是用于分页的正文段落。\n\n".repeat(120));
        let multi = compile_pages(long, None).expect("多页 compile_pages 不应返回 Err");
        assert!(multi.ok, "多页文档应编译成功: {:?}", multi.errors);
        assert!(multi.page_count >= 2, "长文档应产生多页，实际 {}", multi.page_count);
        assert_eq!(multi.pages.len(), multi.page_count.min(MAX_RENDER_PAGES));
        assert_eq!(multi.truncated, multi.page_count > MAX_RENDER_PAGES);
        assert!(multi.pages.iter().all(|p| p.svg.contains("<svg")), "多页每页都应有 SVG");

        // v0.1.8：度量随同一次编译返回（不重编译、不影响逐页 SVG）
        let metrics = single.metrics.as_ref().expect("成功编译应返回第 1 页度量");
        assert_eq!(metrics.baselines.len(), single.pages[0].svg.matches("typst-text").count().min(metrics.baselines.len()).max(1));
        assert!(metrics.baselines.len() >= 2, "默认模板至少应有标题与正文两条基线");
        assert!(
            metrics.baselines.windows(2).all(|w| w[1].baseline_pt > w[0].baseline_pt),
            "基线应按 y 升序且不重复"
        );
        assert!(
            metrics.baselines.iter().any(|b| (b.size_pt - 10.5).abs() < 0.3),
            "应包含正文五号字号约 10.5pt：{:?}",
            metrics.baselines
        );
        // 未闭合源码：返回 ok=false 且不返回页面（前端保留上次成功渲染）
        let bad = compile_pages("#set text(\n".to_string(), None).expect("失败也应 Ok 结构");
        assert!(!bad.ok);
        assert!(bad.pages.is_empty());
        assert!(!bad.errors.is_empty(), "应返回真实诊断");
        assert!(bad.metrics.is_none(), "编译失败时不应返回度量");
    }

    #[test]
    fn v018_metrics_and_nested_list_hard_break_compile() {
        // 校准脚本（scripts/measure-layout.mjs）可通过环境变量传入任意样本文档；
        // 未设置时运行固定内置样本并断言嵌套列表/硬换行可编译且度量完整。
        let custom = std::env::var("TYPDOC_METRICS_SAMPLE")
            .ok()
            .and_then(|p| std::fs::read_to_string(p).ok());
        let assets = std::env::var("TYPDOC_METRICS_ASSETS").ok();
        let sample = custom.clone().unwrap_or_else(|| {
            let base = crate::commands::settings::default_typst_source("度量样本", &Settings::default());
            format!(
                "{base}\n\n= 一级标题\n\n第一段第一行 \\\n第一段第二行。\n\n第一段第三行继续。\n\n- 第一层\n  - 第二层\n    + 第三层\n"
            )
        });
        let out = compile_pages(sample, assets).expect("compile_pages 不应返回 Err");
        assert!(out.ok, "嵌套列表 + 硬换行应可编译: {:?}", out.errors);
        let metrics = out.metrics.expect("应返回度量");
        println!("METRICS_JSON {}", serde_json::to_string(&metrics).unwrap());
        if custom.is_some() {
            return;
        }
        assert!(metrics.baselines.len() >= 6, "样本应至少 6 条基线，实际 {}", metrics.baselines.len());
        assert!(metrics.height_pt > 800.0 && metrics.width_pt > 500.0);
    }

    #[test]
    fn unknown_preferred_font_is_sanitized_before_typst() {
        let mut settings = Settings::default();
        settings.default_font = "Noto Serif CJK SC".into();
        let source = crate::commands::settings::default_typst_source("字体回退", &settings);
        let out = compile_document(source, None);
        assert!(out.doc.is_some(), "字体回退后应可编译: {:?}", out.errors);
        assert!(
            !out.warnings.iter().any(|w| w.contains("unknown font family")),
            "不存在的首选字体不应传给 Typst: {:?}",
            out.warnings
        );
    }
}
