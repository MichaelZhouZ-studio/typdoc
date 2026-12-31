use std::collections::BTreeSet;

use crate::models::{DEFAULT_FONT, FALLBACK_FONTS};

#[cfg(target_os = "windows")]
fn enumerate_windows_registry_fonts() -> BTreeSet<String> {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;

    let mut families = BTreeSet::new();
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    for subkey in [
        "SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts",
        "SOFTWARE\\WOW6432Node\\Microsoft\\Windows NT\\CurrentVersion\\Fonts",
    ] {
        let Ok(key) = hklm.open_subkey(subkey) else {
            continue;
        };
        for entry in key.enum_values() {
            let Ok((name, _)) = entry else { continue };
            // 注册表值名通常形如 "DengXian (TrueType)" 或 "等线 (TrueType)"。
            let family = name
                .split(" (")
                .next()
                .unwrap_or(&name)
                .trim()
                .to_string();
            if !family.is_empty() {
                families.insert(family);
            }
        }
    }
    families
}

/// 枚举 Windows 系统字体，供字体下拉与 Typst 字体加载使用。
#[tauri::command]
pub fn list_system_fonts() -> Result<Vec<String>, String> {
    #[cfg(target_os = "windows")]
    let mut families = enumerate_windows_registry_fonts();
    #[cfg(not(target_os = "windows"))]
    let mut families = BTreeSet::new();

    // 保证默认字体与中文回退链始终出现在下拉列表中。
    families.insert(DEFAULT_FONT.to_string());
    for f in FALLBACK_FONTS {
        families.insert(f.to_string());
    }
    Ok(families.into_iter().collect())
}
