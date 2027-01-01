use serde::{Deserialize, Serialize};

pub const DEFAULT_FONT: &str = "DengXian";
pub const FALLBACK_FONTS: [&str; 2] = ["SimSun", "Noto Serif CJK SC"];

/// 应用配置，持久化到 Tauri app config dir，不写入 .typ/.typz。
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub theme: String,
    pub language: String,
    pub default_font: String,
    /// pointless-size 的 zh() 参数：5.0 = 五号(10.5pt)。
    pub default_font_size_arg: f64,
    pub paper: String,
    pub margin_x: f64,
    pub margin_y: f64,
    pub show_nav_panel: bool,
    pub show_ruler: bool,
    pub show_page_list: bool,
    pub show_status_bar: bool,
    pub canvas_zoom: i32,
    pub auto_save: bool,
    pub auto_save_interval_sec: i32,
    pub recent_files_limit: usize,
    pub typz_temp_dir: String,
    pub open_pdf_after_export: bool,
    /// 每次保存/自动保存是否生成明文本地快照。
    #[serde(default = "default_true")]
    pub auto_snapshot: bool,
    /// 每个文档保留的快照上限（默认 20，防止无限增长）。
    #[serde(default = "default_snapshot_limit")]
    pub snapshot_limit: usize,
    /// v0.1.9：「为新表格记忆此尺寸」——插入表格默认值（存应用设置，不进 .typz）。
    #[serde(default)]
    pub table_insert_remember: bool,
    #[serde(default = "default_table_insert_cols")]
    pub table_insert_cols: i32,
    #[serde(default = "default_table_insert_rows")]
    pub table_insert_rows: i32,
    /// fixed-auto / fixed-value / content / window
    #[serde(default = "default_table_insert_autofit")]
    pub table_insert_autofit: String,
    /// v0.1.12：启动时自动静默检查更新（选项 → 更新）。
    #[serde(default = "default_true")]
    pub auto_update_check: bool,
}

fn default_true() -> bool {
    true
}

fn default_snapshot_limit() -> usize {
    20
}

fn default_table_insert_cols() -> i32 {
    3
}

fn default_table_insert_rows() -> i32 {
    3
}

fn default_table_insert_autofit() -> String {
    "fixed-auto".into()
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: "light".into(),
            language: "zh-CN".into(),
            default_font: DEFAULT_FONT.into(),
            default_font_size_arg: 5.0,
            paper: "a4".into(),
            margin_x: 2.5,
            margin_y: 2.5,
            show_nav_panel: true,
            show_ruler: true,
            show_page_list: true,
            show_status_bar: true,
            canvas_zoom: 100,
            auto_save: true,
            auto_save_interval_sec: 300,
            recent_files_limit: 10,
            typz_temp_dir: String::new(),
            open_pdf_after_export: false,
            auto_snapshot: true,
            snapshot_limit: 20,
            table_insert_remember: false,
            table_insert_cols: 3,
            table_insert_rows: 3,
            table_insert_autofit: "fixed-auto".into(),
            auto_update_check: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentFile {
    pub id: String,
    pub name: String,
    pub path: String,
    pub modified_at: String,
    pub format: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentFile {
    pub name: String,
    pub path: String,
    pub format: String,
    pub content: String,
    pub modified_at: String,
    /// .typz sidecar（state.json）内容；纯 .typ 恒为 None。
    #[serde(default)]
    pub sidecar: Option<serde_json::Value>,
    /// .typz 解压后的工作目录（用于资源引用与编译）；纯 .typ 为 None。
    #[serde(default)]
    pub assets_dir: Option<String>,
    /// 暂存草稿标记：不进最近文件列表，关闭时询问保存/不保存/取消。
    #[serde(default)]
    pub is_draft: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ShortcutItem {
    pub keys: String,
    pub action: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompileResult {
    pub ok: bool,
    pub svg: Option<String>,
    /// 兼容字段：错误 + 警告的全部文本。
    pub diagnostics: Vec<String>,
    /// 导致编译失败的错误（有错误时 ok 一定为 false）。
    pub errors: Vec<String>,
    /// 不阻止生成预览的 Typst 警告（例如可选字体缺失）。
    pub warnings: Vec<String>,
    pub page_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub path: String,
    pub bytes: usize,
}
