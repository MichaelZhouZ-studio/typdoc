use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use chrono::Datelike;
use typst::diag::{FileError, FileResult, SourceResult, Warned};
use typst::foundations::{Bytes, Datetime};
use typst::layout::{Abs, PagedDocument};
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
