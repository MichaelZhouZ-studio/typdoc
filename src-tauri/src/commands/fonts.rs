use std::collections::BTreeSet;

use crate::models::{DEFAULT_FONT, FALLBACK_FONTS};

/// 中文字体别名：注册表/旧配置中的名字 → 规范族名候选（按优先级）。
fn alias_candidates(name: &str) -> &'static [&'static str] {
    let key = name.trim().to_lowercase();
    match key.as_str() {
        "等线" => &["DengXian"],
        "宋体" => &["SimSun"],
        "微软雅黑" => &["Microsoft YaHei"],
        "黑体" => &["SimHei"],
        "楷体" => &["KaiTi"],
        "noto serif cjk sc" => &["Noto Serif CJK SC", "Noto Serif SC"],
        "noto serif sc" => &["Noto Serif SC", "Noto Serif CJK SC"],
        _ => &[],
    }
}

fn normalize_key(name: &str) -> String {
    name.trim()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

/// 在真实安装的字体族中解析名称；找不到返回 None。
pub fn resolve_font_family(name: &str, installed: &[String]) -> Option<String> {
    let key = normalize_key(name);
    if key.is_empty() {
        return None;
    }
    if let Some(hit) = installed.iter().find(|f| normalize_key(f) == key) {
        return Some(hit.clone());
    }
    for candidate in alias_candidates(name) {
        if let Some(hit) = installed
            .iter()
            .find(|f| normalize_key(f) == normalize_key(candidate))
        {
            return Some(hit.clone());
        }
    }
    None
}

/// 回退链：首选 → DengXian → SimSun → Noto Serif CJK SC，只保留真实安装的字体并去重。
pub fn resolve_font_chain(preferred: &str, installed: &[String]) -> Vec<String> {
    let mut out = Vec::new();
    let mut push = |family: Option<String>| {
        if let Some(f) = family {
            if !out.iter().any(|e: &String| normalize_key(e) == normalize_key(&f)) {
                out.push(f);
            }
        }
    };
    push(resolve_font_family(preferred, installed));
    for fallback in std::iter::once(DEFAULT_FONT).chain(FALLBACK_FONTS.iter().copied()) {
        push(resolve_font_family(fallback, installed));
    }
    out
}

/// 设置中的默认字体：不存在则回退到 DengXian，再不行取回退链首个可用字体。
pub fn sanitize_default_font(preferred: &str, installed: &[String]) -> String {
    // 只接受「选中名本身真实存在」的字体；不存在的旧名（如 Noto Serif CJK SC）一律回退 DengXian。
    let key = normalize_key(preferred);
    if let Some(exact) = installed.iter().find(|f| normalize_key(f) == key) {
        return exact.clone();
    }
    if let Some(deng) = resolve_font_family(DEFAULT_FONT, installed) {
        return deng;
    }
    resolve_font_chain(preferred, installed)
        .into_iter()
        .next()
        .unwrap_or_else(|| DEFAULT_FONT.to_string())
}

/// 枚举真实系统字体族（以 Typst 实际加载到的 FontBook 为准，避免列出不存在的字体）。
#[tauri::command]
pub fn list_system_fonts() -> Result<Vec<String>, String> {
    let mut families: BTreeSet<String> = crate::commands::typst_engine::installed_font_families()
        .into_iter()
        .collect();
    // 仅在真实存在时补入默认字体（不再强行把不存在的回退字体塞给界面）。
    if let Some(deng) = resolve_font_family(DEFAULT_FONT, &families.iter().cloned().collect::<Vec<_>>()) {
        families.insert(deng);
    }
    Ok(families.into_iter().collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn installed() -> Vec<String> {
        vec![
            "DengXian".into(),
            "SimSun".into(),
            "Noto Serif SC".into(),
            "Microsoft YaHei".into(),
        ]
    }

    #[test]
    fn missing_font_falls_back_to_dengxian_and_actual_chain() {
        let list = installed();
        assert_eq!(sanitize_default_font("Noto Serif CJK SC", &list), "DengXian");
        assert_eq!(sanitize_default_font("不存在字体", &list), "DengXian");
        let chain = resolve_font_chain("Noto Serif CJK SC", &list);
        assert_eq!(chain, vec!["Noto Serif SC", "DengXian", "SimSun"]);
    }

    #[test]
    fn valid_font_is_kept_with_fallback_order() {
        let list = installed();
        assert_eq!(sanitize_default_font("SimSun", &list), "SimSun");
        assert_eq!(resolve_font_chain("SimSun", &list), vec!["SimSun", "DengXian", "Noto Serif SC"]);
    }
}
